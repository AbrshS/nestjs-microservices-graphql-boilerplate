import { Resolver, Mutation, Query, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import type { FastifyRequest } from 'fastify';
import { AuthService } from '../auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { AuthResponseDto, UserResponseDto } from '../dto/auth-response.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { Public } from '@app/shared/auth';
import { RegisterInput } from './types/register.input';
import { LoginInput } from './types/login.input';
import { RefreshTokenInput } from './types/refresh-token.input';
import { ChangePasswordInput } from './types/change-password.input';
import { Enable2FAInput, LoginWith2FAInput } from './types/two-fa.input';
import { AuthResponse, UserResponse } from './types/auth-response.type';
import { TwoFASetupResponse, BackupCodesResponse } from './types/two-fa-response.type';
import { UserNotAuthenticatedException } from '@app/shared-exceptions';

@Resolver(() => AuthResponse)
export class AuthResolver {
  constructor(
    private readonly authService: AuthService,
    private readonly i18n: I18nService,
  ) { }

  @Public()
  @Mutation(() => AuthResponse, { name: 'register' })
  async register(
    @Args('input') input: RegisterInput,
    @Context() context: { req: FastifyRequest },
  ): Promise<AuthResponseDto> {
    const registerDto: RegisterDto = {
      email: input.email,
      password: input.password,
      companyId: input.companyId,
      firstName: input.firstName,
      lastName: input.lastName,
      phoneNumber: input.phoneNumber,
      department: input.department,
      position: input.position,
      role: input.role,
    };
    const lang = context.req.headers['accept-language']?.split(',')[0] || 'en';
    const result = await this.authService.register(registerDto, lang);

    return {
      ...result,
      message: await this.i18n.translate('success.USER_CREATED', { lang }),
    };
  }

  @Public()
  @Mutation(() => AuthResponse, { name: 'login' })
  async login(
    @Args('input') input: LoginInput,
    @Context() context: { req: FastifyRequest },
  ): Promise<AuthResponseDto> {
    const loginDto: LoginDto = {
      email: input.email,
      password: input.password,
    };
    const deviceInfo = context.req.headers['user-agent'];
    const ipAddress = context.req.ip;
    const result = await this.authService.login(loginDto, deviceInfo, ipAddress);
    const lang = context.req.headers['accept-language']?.split(',')[0] || 'en';

    return {
      ...result,
      message: await this.i18n.translate('success.LOGIN_SUCCESSFUL', { lang }),
    };
  }

  @Public()
  @Mutation(() => AuthResponse, { name: 'loginWith2FA' })
  async loginWith2FA(
    @Args('input') input: LoginWith2FAInput,
    @Context() context: { req: FastifyRequest },
  ): Promise<AuthResponseDto> {
    const deviceInfo = context.req.headers['user-agent'];
    const ipAddress = context.req.ip;
    const twoFactorCode = input.twoFactorCode || input.backupCode || '';
    const result = await this.authService.loginWith2FA(
      input.email,
      input.password,
      twoFactorCode,
      deviceInfo,
      ipAddress,
    );
    const lang = context.req.headers['accept-language']?.split(',')[0] || 'en';

    return {
      ...result,
      message: await this.i18n.translate('success.LOGIN_SUCCESSFUL', { lang }),
    };
  }

  @Public()
  @Mutation(() => AuthResponse, { name: 'refreshToken' })
  async refreshToken(
    @Args('input') input: RefreshTokenInput,
    @Context() context: { req: FastifyRequest },
  ): Promise<AuthResponseDto> {
    const result = await this.authService.refreshToken(input.refreshToken);
    const lang = context.req.headers['accept-language']?.split(',')[0] || 'en';

    return {
      ...result,
      message: await this.i18n.translate('success.TOKEN_REFRESHED', { lang }),
    };
  }

  @Public()
  @Mutation(() => Boolean, { name: 'verifyEmail' })
  async verifyEmail(@Args('code') code: string): Promise<boolean> {
    await this.authService.verifyEmail(code);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => UserResponse, { name: 'profile' })
  async getProfile(@Context() context: { req: FastifyRequest & { user?: any } }): Promise<UserResponseDto> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.authService.getProfile(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean, { name: 'changePassword' })
  async changePassword(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('input') input: ChangePasswordInput,
  ): Promise<boolean> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    const changePasswordDto: ChangePasswordDto = {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
    };
    await this.authService.changePassword(user.id, changePasswordDto);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean, { name: 'logout' })
  async logout(@Context() context: { req: FastifyRequest & { user?: any } }): Promise<boolean> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    const authHeader = context.req.headers.authorization;
    const accessToken = authHeader?.replace('Bearer ', '') || '';
    await this.authService.logout(user.id, accessToken);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean, { name: 'logoutAll' })
  async logoutAll(@Context() context: { req: FastifyRequest & { user?: any } }): Promise<boolean> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    await this.authService.logoutAllDevices(user.id);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => TwoFASetupResponse, { name: 'twoFactorSetup' })
  async get2FASetup(@Context() context: { req: FastifyRequest & { user?: any } }) {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.authService.setup2FA(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => BackupCodesResponse, { name: 'enable2FA' })
  async enable2FA(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('input') input: Enable2FAInput,
  ) {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.authService.enable2FA(user.id, input.code);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean, { name: 'disable2FA' })
  async disable2FA(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('password') password: string,
  ): Promise<boolean> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    await this.authService.disable2FA(user.id, password);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => BackupCodesResponse, { name: 'regenerateBackupCodes' })
  async regenerateBackupCodes(@Context() context: { req: FastifyRequest & { user?: any } }) {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.authService.regenerateBackupCodes(user.id);
  }
}
