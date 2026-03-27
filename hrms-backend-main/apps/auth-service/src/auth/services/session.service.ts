import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { RedisService } from '../../common/services/redis.service';
import { CACHE_KEYS, SESSION } from '../../common/constants';

export interface UserSession {
  sessionId: string;
  userId: string;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
  lastActivity: Date;
}

@Injectable()
export class SessionService {
  constructor(private readonly redisService: RedisService) {}

  async createSession(
    userId: string,
    deviceInfo?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<string> {
    const sessionId = uuidv4();
    const session: UserSession = {
      sessionId,
      userId,
      deviceInfo,
      ipAddress,
      userAgent,
      createdAt: new Date(),
      lastActivity: new Date(),
    };

    const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
    await this.redisService.set(sessionKey, session, SESSION.CLEANUP_INTERVAL_MS / 1000);

    const userSessionsKey = `user_sessions:${userId}`;
    await this.redisService.sadd(userSessionsKey, sessionId);
    await this.redisService.expire(userSessionsKey, SESSION.CLEANUP_INTERVAL_MS / 1000);

    await this.manageConcurrentSessions(userId, sessionId);

    return sessionId;
  }

  async getSession(sessionId: string): Promise<UserSession | null> {
    const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
    return await this.redisService.get<UserSession>(sessionKey);
  }

  async updateSessionActivity(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      session.lastActivity = new Date();
      const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
      await this.redisService.set(sessionKey, session, SESSION.CLEANUP_INTERVAL_MS / 1000);
    }
  }

  async invalidateSession(sessionId: string): Promise<void> {
    const session = await this.getSession(sessionId);
    if (session) {
      const userSessionsKey = `user_sessions:${session.userId}`;
      await this.redisService.srem(userSessionsKey, sessionId);
    }

    const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
    await this.redisService.del(sessionKey);
  }

  async invalidateAllUserSessions(userId: string): Promise<void> {
    const userSessionsKey = `user_sessions:${userId}`;
    const sessionIds = await this.redisService.smembers(userSessionsKey);

    for (const sessionId of sessionIds) {
      const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
      await this.redisService.del(sessionKey);
    }

    await this.redisService.del(userSessionsKey);
  }

  async getUserSessions(userId: string): Promise<UserSession[]> {
    const userSessionsKey = `user_sessions:${userId}`;
    const sessionIds = await this.redisService.smembers(userSessionsKey);
    
    const sessions: UserSession[] = [];
    for (const sessionId of sessionIds) {
      const session = await this.getSession(sessionId);
      if (session) {
        sessions.push(session);
      } else {
        await this.redisService.srem(userSessionsKey, sessionId);
      }
    }

    return sessions;
  }

  async getActiveSessionsCount(userId: string): Promise<number> {
    const userSessionsKey = `user_sessions:${userId}`;
    const sessionIds = await this.redisService.smembers(userSessionsKey);
    
    let activeCount = 0;
    for (const sessionId of sessionIds) {
      const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
      if (await this.redisService.exists(sessionKey)) {
        activeCount++;
      } else {
        await this.redisService.srem(userSessionsKey, sessionId);
      }
    }

    return activeCount;
  }

  async getSessionsByDevice(userId: string, deviceInfo: string): Promise<UserSession[]> {
    const sessions = await this.getUserSessions(userId);
    return sessions.filter(session => session.deviceInfo === deviceInfo);
  }

  async invalidateSessionsByDevice(userId: string, deviceInfo: string): Promise<number> {
    const sessions = await this.getSessionsByDevice(userId, deviceInfo);
    
    for (const session of sessions) {
      await this.invalidateSession(session.sessionId);
    }

    return sessions.length;
  }

  private async manageConcurrentSessions(userId: string, newSessionId: string): Promise<void> {
    const sessions = await this.getUserSessions(userId);
    
    if (sessions.length >= SESSION.MAX_CONCURRENT_SESSIONS) {
      const sortedSessions = sessions.sort((a, b) => 
        new Date(a.lastActivity).getTime() - new Date(b.lastActivity).getTime()
      );
      
      const sessionsToRemove = sortedSessions.slice(0, sessions.length - SESSION.MAX_CONCURRENT_SESSIONS + 1);
      
      for (const session of sessionsToRemove) {
        await this.invalidateSession(session.sessionId);
      }
    }
  }

  async getAllActiveSessions(): Promise<{ userId: string; sessionCount: number }[]> {
    const pattern = 'user_sessions:*';
    const keys = await this.redisService.keys(pattern);
    
    const result: { userId: string; sessionCount: number }[] = [];
    
    for (const key of keys) {
      const userId = key.replace('user_sessions:', '');
      const sessionCount = await this.getActiveSessionsCount(userId);
      if (sessionCount > 0) {
        result.push({ userId, sessionCount });
      }
    }

    return result;
  }

  async cleanupExpiredSessions(): Promise<number> {
    let cleanedCount = 0;
    const pattern = 'user_sessions:*';
    const keys = await this.redisService.keys(pattern);
    
    for (const key of keys) {
      const sessionIds = await this.redisService.smembers(key);
      
      for (const sessionId of sessionIds) {
        const sessionKey = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
        if (!(await this.redisService.exists(sessionKey))) {
          await this.redisService.srem(key, sessionId);
          cleanedCount++;
        }
      }
    }

    return cleanedCount;
  }
}