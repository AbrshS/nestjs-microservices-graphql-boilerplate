import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma.service';
import { SessionService } from './services/session.service';
import { TokenBlacklistService } from './services/token-blacklist.service';
import { TwoFAService } from './services/two-fa.service';
import { CompaniesService } from '../companies/companies.service';
import { EmailService } from '../common/services/email.service';
import { UserRole, UserStatus } from '../prisma-client';
import * as passwordUtils from '../common/utils/password.util';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SUCCESS } from '../common/constants';

jest.mock('../common/utils/password.util');

describe('AuthService', () => {
  let service: AuthService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  const mockSessionService = {
    createSession: jest.fn(),
    invalidateSession: jest.fn(),
    invalidateAllUserSessions: jest.fn(),
  };

  const mockTokenBlacklistService = {
    isTokenBlacklisted: jest.fn(),
    isUserTokensInvalidated: jest.fn(),
    blacklistToken: jest.fn(),
    blacklistAllUserTokens: jest.fn(),
  };

  const mockTwoFAService = {
    is2FAEnabled: jest.fn(),
    verify2FAToken: jest.fn(),
    generateSecret: jest.fn(),
    verifyAndEnable2FA: jest.fn(),
    disable2FA: jest.fn(),
    regenerateBackupCodes: jest.fn(),
  };

  const mockCompaniesService = {
    validateCompanyAccess: jest.fn(),
  };

  const mockEmailService = {
    sendVerificationEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: SessionService, useValue: mockSessionService },
        { provide: TokenBlacklistService, useValue: mockTokenBlacklistService },
        { provide: TwoFAService, useValue: mockTwoFAService },
        { provide: CompaniesService, useValue: mockCompaniesService },
        { provide: EmailService, useValue: mockEmailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto: RegisterDto = {
      email: 'test@example.com',
      password: 'password123',
      companyId: 'company-1',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should register a new user successfully', async () => {
      mockCompaniesService.validateCompanyAccess.mockResolvedValue(undefined);
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      (passwordUtils.hashPassword as jest.Mock).mockResolvedValue('hashedPassword');
      const savedUser = {
        id: 'user-1',
        email: registerDto.email,
        role: UserRole.user,
        companyId: registerDto.companyId,
      };
      mockPrismaService.user.create.mockResolvedValue(savedUser);
      mockJwtService.sign.mockReturnValue('token');
      mockConfigService.get.mockReturnValue('1h');

      const result = await service.register(registerDto);

      expect(result.user.email).toBe(registerDto.email);
      expect(mockCompaniesService.validateCompanyAccess).toHaveBeenCalledWith(registerDto.companyId);
      expect(mockEmailService.sendVerificationEmail).toHaveBeenCalled();
      expect(mockSessionService.createSession).toHaveBeenCalledWith(savedUser.id);
    });

    it('should throw ConflictException if email exists', async () => {
      mockCompaniesService.validateCompanyAccess.mockResolvedValue(undefined);
      mockPrismaService.user.findUnique.mockResolvedValue({ id: '1' });

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });

    it('should rollback user creation if email sending fails', async () => {
      mockCompaniesService.validateCompanyAccess.mockResolvedValue(undefined);
      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue({ id: 'user-1' });
      mockEmailService.sendVerificationEmail.mockRejectedValue(new Error('Email error'));

      await expect(service.register(registerDto)).rejects.toThrow('Email error');
      expect(mockPrismaService.user.delete).toHaveBeenCalledWith({ where: { id: 'user-1' } });
    });
  });

  describe('login', () => {
    const loginDto: LoginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login successfully without 2FA', async () => {
      const user = {
        id: 'user-1',
        email: loginDto.email,
        password: 'hashedPassword',
        status: UserStatus.active,
      };
      mockPrismaService.user.findUnique.mockResolvedValue(user);
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(true);
      mockTwoFAService.is2FAEnabled.mockResolvedValue(false);
      mockPrismaService.user.update.mockResolvedValue(user);
      mockJwtService.sign.mockReturnValue('token');
      mockConfigService.get.mockReturnValue('1h');

      const result = await service.login(loginDto);

      expect(result.accessToken).toBe('token');
      expect(mockSessionService.createSession).toHaveBeenCalled();
    });

    it('should return requires2FA if enabled', async () => {
      const user = {
        id: 'user-1',
        email: loginDto.email,
        password: 'hashedPassword',
        status: UserStatus.active,
      };
      mockPrismaService.user.findUnique.mockResolvedValue(user);
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(true);
      mockTwoFAService.is2FAEnabled.mockResolvedValue(true);

      const result = await service.login(loginDto);

      expect(result.requires2FA).toBe(true);
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if account is suspended', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ status: UserStatus.suspended });

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('loginWith2FA', () => {
    it('should login successfully with valid 2FA token', async () => {
      const user = { id: 'user-1', email: 'test@example.com', password: 'hashed' };
      mockPrismaService.user.findUnique.mockResolvedValue(user);
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(true);
      mockTwoFAService.verify2FAToken.mockResolvedValue(true);
      mockPrismaService.user.update.mockResolvedValue(user);
      mockJwtService.sign.mockReturnValue('token');
      mockConfigService.get.mockReturnValue('1h');

      const result = await service.loginWith2FA('test@example.com', 'pass', '123456');

      expect(result.accessToken).toBe('token');
    });

    it('should throw UnauthorizedException if 2FA token is invalid', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ id: '1', password: 'hashed' });
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(true);
      mockTwoFAService.verify2FAToken.mockResolvedValue(false);

      await expect(service.loginWith2FA('t@e.com', 'p', '000')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should logout and blacklist token', async () => {
      const result = await service.logout('user-1', 'token', 'session-1');

      expect(mockTokenBlacklistService.blacklistToken).toHaveBeenCalledWith('token');
      expect(mockSessionService.invalidateSession).toHaveBeenCalledWith('session-1');
      expect(result.message).toBe(SUCCESS.LOGGED_OUT);
    });
  });

  describe('logoutAllDevices', () => {
    it('should invalidate all sessions and tokens', async () => {
      await service.logoutAllDevices('user-1');

      expect(mockSessionService.invalidateAllUserSessions).toHaveBeenCalledWith('user-1');
      expect(mockTokenBlacklistService.blacklistAllUserTokens).toHaveBeenCalledWith('user-1');
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const user = { id: 'user-1', password: 'oldHashedPassword' };
      mockPrismaService.user.findUnique.mockResolvedValue(user);
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(true);
      (passwordUtils.hashPassword as jest.Mock).mockResolvedValue('newHashedPassword');

      const result = await service.changePassword('user-1', {
        currentPassword: 'oldPassword',
        newPassword: 'newPassword',
      });

      expect(mockPrismaService.user.update).toHaveBeenCalled();
      expect(result.message).toBe(SUCCESS.PASSWORD_CHANGED);
    });

    it('should throw BadRequestException if current password is wrong', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ password: 'hashed' });
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(false);

      await expect(service.changePassword('user-1', {
        currentPassword: 'wrong',
        newPassword: 'new',
      })).rejects.toThrow(BadRequestException);
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ id: 'user-1', email: 'test@e.com' });

      const result = await service.getProfile('user-1');

      expect(result.email).toBe('test@e.com');
    });

    it('should throw NotFoundException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getProfile('user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('verifyEmail', () => {
    it('should verify email successfully', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'user-1' });

      const result = await service.verifyEmail('code-123');

      expect(mockPrismaService.user.update).toHaveBeenCalled();
      expect(result.message).toBe(SUCCESS.EMAIL_VERIFIED);
    });

    it('should throw BadRequestException for invalid code', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);

      await expect(service.verifyEmail('invalid')).rejects.toThrow(BadRequestException);
    });
  });

  describe('2FA methods', () => {
    it('setup2FA should call twoFAService', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ id: 'user-1', email: 't@e.com' });
      mockTwoFAService.generateSecret.mockResolvedValue({ secret: 'S' });

      const result = await service.setup2FA('user-1');

      expect(result.secret).toBe('S');
    });

    it('enable2FA should call twoFAService', async () => {
      mockTwoFAService.verifyAndEnable2FA.mockResolvedValue({ backupCodes: ['B'] });

      const result = await service.enable2FA('user-1', '123456');

      expect(result.backupCodes).toEqual(['B']);
    });

    it('disable2FA should call twoFAService after validation', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({ id: 'user-1', password: 'h' });
      (passwordUtils.validatePassword as jest.Mock).mockResolvedValue(true);

      const result = await service.disable2FA('user-1', 'password');

      expect(mockTwoFAService.disable2FA).toHaveBeenCalledWith('user-1');
      expect(result.message).toBe(SUCCESS.TWO_FA_DISABLED);
    });

    it('regenerateBackupCodes should call twoFAService', async () => {
      mockTwoFAService.regenerateBackupCodes.mockResolvedValue(['B1']);

      const result = await service.regenerateBackupCodes('user-1');

      expect(result.backupCodes).toEqual(['B1']);
    });
  });
});
