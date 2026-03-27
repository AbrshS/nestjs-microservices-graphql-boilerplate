import axios from 'axios';
import { PrismaClient } from '../../../../node_modules/.prisma/client-auth-service';
import * as speakeasy from 'speakeasy';

const prisma = new PrismaClient();

describe('Auth Service E2E', () => {
  let testCompanyId: string;
  let testUserId: string;
  let accessToken: string;
  let refreshToken: string;
  let verificationCode: string;

  const testUser = {
    email: `test-user-${Date.now()}@example.com`,
    password: 'Password123!',
    firstName: 'Test',
    lastName: 'User',
    companyId: '',
  };

  beforeAll(async () => {
    // Create a test company
    const company = await prisma.company.create({
      data: {
        name: `Test Company ${Date.now()}`,
        slug: `test-company-${Date.now()}`,
        status: 'active',
        tier: 'enterprise',
      },
    });
    testCompanyId = company.id;
    testUser.companyId = testCompanyId;
  });

  afterAll(async () => {
    // Final cleanup
    if (testUserId) {
      await prisma.user.deleteMany({ where: { id: testUserId } }).catch(() => {});
    }
    if (testCompanyId) {
      await prisma.company.delete({ where: { id: testCompanyId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  const graphqlRequest = async (query: string, variables: any = {}, headers: any = {}) => {
    const res = await axios.post('/graphql', {
      query,
      variables,
    }, { 
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      validateStatus: () => true, // Don't throw on error status codes
    });
    
    return res.data;
  };

  describe('Registration & Verification', () => {
    it('should register a new user', async () => {
      const mutation = `
        mutation Register($input: RegisterInput!) {
          register(input: $input) {
            user {
              id
              email
            }
            accessToken
            refreshToken
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: testUser.password,
          companyId: testUser.companyId,
          firstName: testUser.firstName,
          lastName: testUser.lastName,
          role: 'employee',
        }
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.register.user.email).toBe(testUser.email);
      testUserId = response.data.register.user.id;

      // Fetch verification code from DB
      const user = await prisma.user.findUnique({ where: { id: testUserId } });
      verificationCode = user?.emailVerificationToken || '';
    });

    it('should fail to register with same email', async () => {
      const mutation = `
        mutation Register($input: RegisterInput!) {
          register(input: $input) {
            user { id }
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: testUser.password,
          companyId: testUser.companyId,
          firstName: 'Duplicate',
          lastName: 'User',
        }
      });

      expect(response.errors).toBeDefined();
      expect(response.errors[0].message).toMatch(/already exists/i);
    });

    it('should verify email', async () => {
      const mutation = `
        mutation VerifyEmail($code: String!) {
          verifyEmail(code: $code)
        }
      `;

      const response = await graphqlRequest(mutation, { code: verificationCode });

      expect(response.errors).toBeUndefined();
      expect(response.data.verifyEmail).toBe(true);

      const user = await prisma.user.findUnique({ where: { id: testUserId } });
      expect(user?.isEmailVerified).toBe(true);
      expect(user?.status).toBe('active');
    });
  });

  describe('Authentication', () => {
    it('should login successfully', async () => {
      const mutation = `
        mutation Login($input: LoginInput!) {
          login(input: $input) {
            accessToken
            refreshToken
            user {
              id
            }
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: testUser.password,
        }
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.login.accessToken).toBeDefined();
      accessToken = response.data.login.accessToken;
      refreshToken = response.data.login.refreshToken;
    });

    it('should fail login with wrong password', async () => {
      const mutation = `
        mutation Login($input: LoginInput!) {
          login(input: $input) {
            accessToken
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: 'WrongPassword!',
        }
      });

      expect(response.errors).toBeDefined();
      expect(response.errors[0].message).toMatch(/authorized|credentials/i);
    });

    it('should refresh token', async () => {
      const mutation = `
        mutation RefreshToken($input: RefreshTokenInput!) {
          refreshToken(input: $input) {
            accessToken
            refreshToken
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: { refreshToken }
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.refreshToken.accessToken).toBeDefined();
      accessToken = response.data.refreshToken.accessToken;
    });
  });

  describe('Profile & Security', () => {
    it('should fetch user profile', async () => {
      const query = `
        query GetProfile {
          profile {
            id
            email
            firstName
            lastName
          }
        }
      `;

      const response = await graphqlRequest(query, {}, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.profile.email).toBe(testUser.email);
    });

    it('should fail to fetch profile without token', async () => {
      const query = `
        query GetProfile {
          profile { id }
        }
      `;

      const response = await graphqlRequest(query);
      expect(response.errors).toBeDefined();
    });

    it('should change password', async () => {
      const mutation = `
        mutation ChangePassword($input: ChangePasswordInput!) {
          changePassword(input: $input)
        }
      `;

      const newPassword = 'NewPassword123!';
      const response = await graphqlRequest(mutation, {
        input: {
          currentPassword: testUser.password,
          newPassword: newPassword,
        }
      }, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.changePassword).toBe(true);

      testUser.password = newPassword;
    });
  });

  describe('Two-Factor Authentication (2FA)', () => {
    let twoFaSecret: string;
    let backupCodes: string[];

    it('should setup 2FA', async () => {
      const query = `
        query Setup2FA {
          twoFactorSetup {
            secret
            qrCodeUrl
          }
        }
      `;

      const response = await graphqlRequest(query, {}, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.twoFactorSetup.secret).toBeDefined();
      twoFaSecret = response.data.twoFactorSetup.secret;
    });

    it('should enable 2FA', async () => {
      const mutation = `
        mutation Enable2FA($input: Enable2FAInput!) {
          enable2FA(input: $input) {
            backupCodes
          }
        }
      `;

      const token = speakeasy.totp({
        secret: twoFaSecret,
        encoding: 'base32',
      });

      const response = await graphqlRequest(mutation, {
        input: { code: token }
      }, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.enable2FA.backupCodes).toBeDefined();
      backupCodes = response.data.enable2FA.backupCodes;
    });

    it('should require 2FA on login', async () => {
      const mutation = `
        mutation Login($input: LoginInput!) {
          login(input: $input) {
            requires2FA
            accessToken
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: testUser.password,
        }
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.login.requires2FA).toBe(true);
      expect(response.data.login.accessToken).toBe('');
    });

    it('should login with 2FA code', async () => {
      const mutation = `
        mutation LoginWith2FA($input: LoginWith2FAInput!) {
          loginWith2FA(input: $input) {
            accessToken
            refreshToken
          }
        }
      `;

      // Try with a slightly larger window if it fails, but here we just generate
      const token = speakeasy.totp({
        secret: twoFaSecret,
        encoding: 'base32',
      });

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: testUser.password,
          twoFactorCode: token,
        }
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.loginWith2FA.accessToken).toBeDefined();
      accessToken = response.data.loginWith2FA.accessToken;
    });

    it('should login with backup code', async () => {
      const mutation = `
        mutation LoginWith2FA($input: LoginWith2FAInput!) {
          loginWith2FA(input: $input) {
            accessToken
          }
        }
      `;

      const response = await graphqlRequest(mutation, {
        input: {
          email: testUser.email,
          password: testUser.password,
          backupCode: backupCodes[0],
        }
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.loginWith2FA.accessToken).toBeDefined();
    });

    it('should disable 2FA', async () => {
      const mutation = `
        mutation Disable2FA($password: String!) {
          disable2FA(password: $password)
        }
      `;

      const response = await graphqlRequest(mutation, {
        password: testUser.password
      }, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.disable2FA).toBe(true);
    });
  });

  describe('Logout', () => {
    it('should logout', async () => {
      const mutation = `
        mutation Logout {
          logout
        }
      `;

      const response = await graphqlRequest(mutation, {}, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeUndefined();
      expect(response.data.logout).toBe(true);
    });

    it('should fail to use blacklisted token', async () => {
      const query = `
        query GetProfile {
          profile { id }
        }
      `;

      const response = await graphqlRequest(query, {}, {
        Authorization: `Bearer ${accessToken}`
      });

      expect(response.errors).toBeDefined();
    });
  });
});
