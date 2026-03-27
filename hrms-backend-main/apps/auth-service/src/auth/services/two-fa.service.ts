import { Injectable } from '@nestjs/common';
import { TwoFASetupExpiredException, Invalid2FACodeException } from '@app/shared-exceptions';
import * as speakeasy from 'speakeasy';
import * as qrcode from 'qrcode';
import { RedisService } from '../../common/services/redis.service';
import { TWO_FA, CACHE_KEYS } from '../../common/constants';

export interface TwoFASetup {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

@Injectable()
export class TwoFAService {
  constructor(
    private readonly redisService: RedisService,
  ) { }

  async generateSecret(userId: string, email: string): Promise<TwoFASetup> {
    const secret = speakeasy.generateSecret({
      name: `Enterprise HRMS (${email})`,
      issuer: 'Enterprise HRMS',
      length: TWO_FA.SECRET_LENGTH,
    });

    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url!);
    const backupCodes = this.generateBackupCodes();

    await this.redisService.set(
      `${CACHE_KEYS.TWO_FA_SECRET}temp:${userId}`,
      secret.base32,
      15 * 60,
    );

    await this.redisService.set(
      `${CACHE_KEYS.BACKUP_CODES}temp:${userId}`,
      backupCodes,
      15 * 60,
    );

    return {
      secret: secret.base32!,
      qrCodeUrl,
      backupCodes,
    };
  }

  async verifyAndEnable2FA(userId: string, token: string): Promise<{ backupCodes: string[] }> {
    const tempSecret = await this.redisService.get<string>(`${CACHE_KEYS.TWO_FA_SECRET}temp:${userId}`);
    const tempBackupCodes = await this.redisService.get<string[]>(`${CACHE_KEYS.BACKUP_CODES}temp:${userId}`);

    if (!tempSecret || !tempBackupCodes) {
      throw new TwoFASetupExpiredException();
    }

    const isValid = speakeasy.totp.verify({
      secret: tempSecret,
      encoding: 'base32',
      token,
      window: TWO_FA.TOKEN_WINDOW,
    });

    if (!isValid) {
      throw new Invalid2FACodeException();
    }

    await this.redisService.set(`${CACHE_KEYS.TWO_FA_SECRET}${userId}`, tempSecret);
    await this.redisService.set(`${CACHE_KEYS.BACKUP_CODES}${userId}`, tempBackupCodes);

    await this.redisService.del(`${CACHE_KEYS.TWO_FA_SECRET}temp:${userId}`);
    await this.redisService.del(`${CACHE_KEYS.BACKUP_CODES}temp:${userId}`);

    return { backupCodes: tempBackupCodes };
  }

  async verify2FAToken(userId: string, token: string): Promise<boolean> {
    const secret = await this.redisService.get<string>(`${CACHE_KEYS.TWO_FA_SECRET}${userId}`);

    if (!secret) {
      return false;
    }

    if (await this.verifyBackupCode(userId, token)) {
      return true;
    }

    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: TWO_FA.TOKEN_WINDOW,
    });
  }

  async is2FAEnabled(userId: string): Promise<boolean> {
    const secret = await this.redisService.get<string>(`${CACHE_KEYS.TWO_FA_SECRET}${userId}`);
    return !!secret;
  }

  async disable2FA(userId: string): Promise<void> {
    await this.redisService.del(`${CACHE_KEYS.TWO_FA_SECRET}${userId}`);
    await this.redisService.del(`${CACHE_KEYS.BACKUP_CODES}${userId}`);
  }

  async regenerateBackupCodes(userId: string): Promise<string[]> {
    const newBackupCodes = this.generateBackupCodes();
    await this.redisService.set(`${CACHE_KEYS.BACKUP_CODES}${userId}`, newBackupCodes);
    return newBackupCodes;
  }

  private async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const backupCodes = await this.redisService.get<string[]>(`${CACHE_KEYS.BACKUP_CODES}${userId}`);

    if (!backupCodes || !backupCodes.includes(code)) {
      return false;
    }

    const updatedCodes = backupCodes.filter(c => c !== code);
    await this.redisService.set(`${CACHE_KEYS.BACKUP_CODES}${userId}`, updatedCodes);

    return true;
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < TWO_FA.BACKUP_CODES_COUNT; i++) {
      codes.push(this.generateRandomCode(TWO_FA.BACKUP_CODE_LENGTH));
    }
    return codes;
  }

  private generateRandomCode(length: number): string {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}