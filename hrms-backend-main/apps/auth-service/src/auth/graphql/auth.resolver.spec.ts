import { Test, TestingModule } from '@nestjs/testing';
import { I18nService } from 'nestjs-i18n';
import { AuthResolver } from './auth.resolver';
import { AuthService } from '../auth.service';
import { RegisterInput } from './types/register.input';
import { LoginInput } from './types/login.input';
import { UserRole } from '../../prisma-client';

describe('AuthResolver', () => {
  let resolver: AuthResolver;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    loginWith2FA: jest.fn(),
    refreshToken: jest.fn(),
    verifyEmail: jest.fn(),
    getProfile: jest.fn(),
    changePassword: jest.fn(),
    logout: jest.fn(),
    logoutAllDevices: jest.fn(),
    setup2FA: jest.fn(),
    enable2FA: jest.fn(),
    disable2FA: jest.fn(),
    regenerateBackupCodes: jest.fn(),
  };

  const mockI18nService = {
    translate: jest.fn(),
  };

  const mockContext = {
    req: {
      headers: {
        'accept-language': 'en',
        authorization: 'Bearer token',
      },
      ip: '127.0.0.1',
      user: { id: 'user-1' },
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthResolver,
        { provide: AuthService, useValue: mockAuthService },
        { provide: I18nService, useValue: mockI18nService },
      ],
    }).compile();

    resolver = module.get<AuthResolver>(AuthResolver);
    authService = module.get<AuthService>(AuthService);

    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should call authService.register and return success message', async () => {
      const input: RegisterInput = {
        email: 'test@example.com',
        password: 'password123',
        companyId: 'company-1',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.employee,
      };
      const serviceResult = { user: { id: '1' }, accessToken: 'at' };
      mockAuthService.register.mockResolvedValue(serviceResult);
      mockI18nService.translate.mockResolvedValue('User created');

      const result = await resolver.register(input, mockContext as any);

      expect(authService.register).toHaveBeenCalled();
      expect(result.message).toBe('User created');
      expect(result.accessToken).toBe('at');
    });
  });

  describe('login', () => {
    it('should call authService.login and return success message', async () => {
      const input: LoginInput = {
        email: 'test@example.com',
        password: 'password123',
      };
      const serviceResult = { user: { id: '1' }, accessToken: 'at' };
      mockAuthService.login.mockResolvedValue(serviceResult);
      mockI18nService.translate.mockResolvedValue('Login successful');

      const result = await resolver.login(input, mockContext as any);

      expect(authService.login).toHaveBeenCalled();
      expect(result.message).toBe('Login successful');
    });
  });

  describe('profile', () => {
    it('should return user profile from service', async () => {
      const user = { id: 'user-1', email: 'test@e.com' };
      mockAuthService.getProfile.mockResolvedValue(user);

      const result = await resolver.getProfile(mockContext as any);

      expect(authService.getProfile).toHaveBeenCalledWith('user-1');
      expect(result.id).toBe('user-1');
    });

    it('should throw error if user not in context', async () => {
      await expect(resolver.getProfile({ req: {} } as any)).rejects.toThrow('User not authenticated');
    });
  });

  describe('logout', () => {
    it('should call authService.logout and return true', async () => {
      const result = await resolver.logout(mockContext as any);

      expect(authService.logout).toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });

  describe('2FA mutations', () => {
    it('enable2FA should call service and return backup codes', async () => {
      mockAuthService.enable2FA.mockResolvedValue({ backupCodes: ['B'] });

      const result = await resolver.enable2FA(mockContext as any, { code: '123' });

      expect(authService.enable2FA).toHaveBeenCalledWith('user-1', '123');
      expect(result.backupCodes).toEqual(['B']);
    });

    it('disable2FA should call service and return true', async () => {
      const result = await resolver.disable2FA(mockContext as any, 'password');

      expect(authService.disable2FA).toHaveBeenCalledWith('user-1', 'password');
      expect(result).toBe(true);
    });
  });
});
