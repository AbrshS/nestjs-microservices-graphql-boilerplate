import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RedisService } from '../../common/services/redis.service';
import { CACHE_KEYS } from '../../common/constants';

@Injectable()
export class TokenBlacklistService {
  constructor(
    private readonly redisService: RedisService,
    private jwtService: JwtService,
  ) {}

  async blacklistToken(token: string): Promise<void> {
    try {
      const decoded = this.jwtService.decode(token) as any;
      
      if (decoded && decoded.exp) {
        const expirationTime = decoded.exp * 1000;
        const currentTime = Date.now();
        const ttl = Math.floor((expirationTime - currentTime) / 1000);

        if (ttl > 0) {
          const tokenKey = `${CACHE_KEYS.BLACKLISTED_TOKEN}${token}`;
          await this.redisService.set(tokenKey, true, ttl);
        }
      }
    } catch (error) {
      const tokenKey = `${CACHE_KEYS.BLACKLISTED_TOKEN}${token}`;
      await this.redisService.set(tokenKey, true, 24 * 60 * 60);
    }
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const tokenKey = `${CACHE_KEYS.BLACKLISTED_TOKEN}${token}`;
    return await this.redisService.exists(tokenKey);
  }

  async blacklistAllUserTokens(userId: string): Promise<void> {
    const userTokenKey = `user_token_invalidated:${userId}`;
    await this.redisService.set(userTokenKey, true, 24 * 60 * 60);
    
    await this.redisService.sadd('invalidated_users', userId);
    await this.redisService.expire('invalidated_users', 24 * 60 * 60);
  }

  async isUserTokensInvalidated(userId: string): Promise<boolean> {
    const userTokenKey = `user_token_invalidated:${userId}`;
    return await this.redisService.exists(userTokenKey);
  }

  async removeUserTokenInvalidation(userId: string): Promise<void> {
    const userTokenKey = `user_token_invalidated:${userId}`;
    await this.redisService.del(userTokenKey);
    await this.redisService.srem('invalidated_users', userId);
  }

  async getBlacklistedTokensCount(): Promise<number> {
    const pattern = `${CACHE_KEYS.BLACKLISTED_TOKEN}*`;
    const keys = await this.redisService.keys(pattern);
    return keys.length;
  }

  async getInvalidatedUsersCount(): Promise<number> {
    const invalidatedUsers = await this.redisService.smembers('invalidated_users');
    return invalidatedUsers.length;
  }

  async getInvalidatedUsers(): Promise<string[]> {
    return await this.redisService.smembers('invalidated_users');
  }

  async cleanupExpiredTokens(): Promise<number> {
    const invalidatedUsers = await this.redisService.smembers('invalidated_users');
    let cleanedCount = 0;

    for (const userId of invalidatedUsers) {
      const userTokenKey = `user_token_invalidated:${userId}`;
      if (!(await this.redisService.exists(userTokenKey))) {
        await this.redisService.srem('invalidated_users', userId);
        cleanedCount++;
      }
    }

    return cleanedCount;
  }

  async blacklistTokensBatch(tokens: string[]): Promise<void> {
    const pipeline = this.redisService.getClient().pipeline();

    for (const token of tokens) {
      try {
        const decoded = this.jwtService.decode(token) as any;
        
        if (decoded && decoded.exp) {
          const expirationTime = decoded.exp * 1000;
          const currentTime = Date.now();
          const ttl = Math.floor((expirationTime - currentTime) / 1000);

          if (ttl > 0) {
            const tokenKey = `${CACHE_KEYS.BLACKLISTED_TOKEN}${token}`;
            pipeline.setex(tokenKey, ttl, 'true');
          }
        }
      } catch (error) {
        const tokenKey = `${CACHE_KEYS.BLACKLISTED_TOKEN}${token}`;
        pipeline.setex(tokenKey, 24 * 60 * 60, 'true');
      }
    }

    await pipeline.exec();
  }

  async areTokensBlacklisted(tokens: string[]): Promise<Record<string, boolean>> {
    const pipeline = this.redisService.getClient().pipeline();
    
    for (const token of tokens) {
      const tokenKey = `${CACHE_KEYS.BLACKLISTED_TOKEN}${token}`;
      pipeline.exists(tokenKey);
    }

    const results = await pipeline.exec();
    const blacklistStatus: Record<string, boolean> = {};

    tokens.forEach((token, index) => {
      blacklistStatus[token] = results?.[index]?.[1] === 1;
    });

    return blacklistStatus;
  }
}