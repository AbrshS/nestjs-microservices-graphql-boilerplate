import { Injectable } from '@nestjs/common';
import {
  InvalidCredentialsException,
  AccountSuspendedException,
  AccountInactiveException,
  Invalid2FACodeException,
  InvalidTokenException,
  CurrentPasswordIncorrectException,
  UserNotFoundException,
  EmailAlreadyExistsException,
  BadRequestException,
} from '@app/shared-exceptions';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma.service';
import { UserRole, UserStatus } from '../prisma-client';
import { plainToClass } from 'class-transformer';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthResponseDto, UserResponseDto } from './dto/auth-response.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { SessionService } from './services/session.service';
import { TokenBlacklistService } from './services/token-blacklist.service';
import { TwoFAService } from './services/two-fa.service';
import { CompaniesService } from '../companies/companies.service';
import { SUCCESS } from '../common/constants';
import { hashPassword, validatePassword } from '../common/utils/password.util';
import { EmailService } from '../common/services/email.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly sessionService: SessionService,
    private readonly tokenBlacklistService: TokenBlacklistService,
    private readonly twoFAService: TwoFAService,
    private readonly companiesService: CompaniesService,
    private readonly emailService: EmailService,
  ) { }

  async register(registerDto: RegisterDto, lang = 'en'): Promise<AuthResponseDto> {
    const { email, password, companyId, ...userData } = registerDto;

    await this.companiesService.validateCompanyAccess(companyId);

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new EmailAlreadyExistsException();
    }

    const hashedPassword = await hashPassword(password);
    const verificationCode = this.generateVerificationCode();

    const savedUser = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        companyId,
        firstName: userData.firstName,
        lastName: userData.lastName,
        phoneNumber: userData.phoneNumber,
        role: userData.role || ('user' as any),
        status: UserStatus.pending_verification,
        emailVerificationToken: verificationCode,
      },
    });

    try {
      await this.emailService.sendVerificationEmail(email, verificationCode, lang);
    } catch (error) {
      await this.prisma.user.delete({ where: { id: savedUser.id } }).catch(() => undefined);
      throw error;
    }

    const tokens = await this.generateTokens(savedUser);
    await this.sessionService.createSession(savedUser.id);

    return {
      user: plainToClass(UserResponseDto, savedUser, {
        excludeExtraneousValues: true,
      }),
      ...tokens,
    };
  }

  async login(loginDto: LoginDto, deviceInfo?: string, ipAddress?: string, userAgent?: string): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new InvalidCredentialsException();
    }

    if (user.status === UserStatus.suspended) {
      throw new AccountSuspendedException();
    }

    if (user.status === UserStatus.inactive) {
      throw new AccountInactiveException();
    }

    const isPasswordValid = await validatePassword(password, user.password);
    if (!isPasswordValid) {
      throw new InvalidCredentialsException();
    }

    const is2FAEnabled = await this.twoFAService.is2FAEnabled(user.id);
    if (is2FAEnabled) {
      return {
        user: plainToClass(UserResponseDto, user, {
          excludeExtraneousValues: true,
        }),
        accessToken: '',
        refreshToken: '',
        expiresIn: 0,
        requires2FA: true,
      } as any;
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.generateTokens(updatedUser);
    await this.sessionService.createSession(updatedUser.id, deviceInfo, ipAddress, userAgent);

    return {
      user: plainToClass(UserResponseDto, updatedUser, {
        excludeExtraneousValues: true,
      }),
      ...tokens,
    };
  }

  async loginWith2FA(
    email: string,
    password: string,
    twoFactorCode: string,
    deviceInfo?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await validatePassword(password, user.password))) {
      throw new InvalidCredentialsException();
    }

    const is2FAValid = await this.twoFAService.verify2FAToken(user.id, twoFactorCode);
    if (!is2FAValid) {
      throw new Invalid2FACodeException();
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.generateTokens(updatedUser);
    await this.sessionService.createSession(updatedUser.id, deviceInfo, ipAddress, userAgent);

    return {
      user: plainToClass(UserResponseDto, updatedUser, {
        excludeExtraneousValues: true,
      }),
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string): Promise<AuthResponseDto> {
    try {
      if (await this.tokenBlacklistService.isTokenBlacklisted(refreshToken)) {
        throw new InvalidTokenException();
      }

      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('jwtRefresh.secret'),
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || user.status !== UserStatus.active) {
        throw new InvalidTokenException();
      }

      if (await this.tokenBlacklistService.isUserTokensInvalidated(user.id)) {
        throw new InvalidTokenException();
      }

      const tokens = await this.generateTokens(user);

      return {
        user: plainToClass(UserResponseDto, user, {
          excludeExtraneousValues: true,
        }),
        ...tokens,
      };
    } catch (error) {
      throw new InvalidTokenException();
    }
  }

  async logout(userId: string, accessToken: string, sessionId?: string): Promise<{ message: string }> {
    await this.tokenBlacklistService.blacklistToken(accessToken);
    if (sessionId) {
      await this.sessionService.invalidateSession(sessionId);
    }

    return { message: SUCCESS.LOGGED_OUT };
  }

  async logoutAllDevices(userId: string): Promise<void> {
    await this.sessionService.invalidateAllUserSessions(userId);
    await this.tokenBlacklistService.blacklistAllUserTokens(userId);
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const { currentPassword, newPassword } = changePasswordDto;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UserNotFoundException();
    }

    const isCurrentPasswordValid = await validatePassword(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new CurrentPasswordIncorrectException();
    }

    const hashedPassword = await hashPassword(newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: SUCCESS.PASSWORD_CHANGED };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UserNotFoundException();
    }

    return plainToClass(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  async verifyEmail(code: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findFirst({
      where: { emailVerificationToken: code },
    });

    if (!user) {
      throw new BadRequestException('INVALID_VERIFICATION_TOKEN');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        status: UserStatus.active,
        emailVerificationToken: null,
      },
    });

    return { message: SUCCESS.EMAIL_VERIFIED };
  }

  async setup2FA(userId: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UserNotFoundException();
    }

    return await this.twoFAService.generateSecret(userId, user.email);
  }

  async enable2FA(userId: string, token: string): Promise<{ message: string; backupCodes: string[] }> {
    const result = await this.twoFAService.verifyAndEnable2FA(userId, token);
    return {
      message: SUCCESS.TWO_FA_ENABLED,
      backupCodes: result.backupCodes,
    };
  }

  async disable2FA(userId: string, password: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !(await validatePassword(password, user.password))) {
      throw new InvalidCredentialsException();
    }

    await this.twoFAService.disable2FA(userId);
    return { message: SUCCESS.TWO_FA_DISABLED };
  }

  async regenerateBackupCodes(userId: string): Promise<{ backupCodes: string[] }> {
    const backupCodes = await this.twoFAService.regenerateBackupCodes(userId);
    return { backupCodes };
  }

  private async generateTokens(user: any): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwtRefresh.secret'),
      expiresIn: this.configService.get<string>('jwtRefresh.expiresIn'),
    } as any);

    const expiresIn = this.configService.get<string>('jwt.signOptions.expiresIn');
    const expiresInSeconds = this.parseExpirationTime(expiresIn || '1h');

    return {
      accessToken,
      refreshToken,
      expiresIn: expiresInSeconds,
    };
  }

  private generateVerificationCode(): string {
    // 6-digit numeric OTP
    const min = 100000;
    const max = 999999;
    const code = Math.floor(Math.random() * (max - min + 1)) + min;
    return code.toString();
  }

  private parseExpirationTime(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) return 3600; // Default 1 hour

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 3600;
    }
  }
}