import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private static pool: Pool;

  constructor(
    private readonly configService: ConfigService,
  ) {
    const databaseUrl = PrismaService.getDatabaseUrl(configService);
    const nodeEnv = configService.get('app.nodeEnv') || process.env.NODE_ENV || 'development';
    
    if (!PrismaService.pool) {
      PrismaService.pool = new Pool({ connectionString: databaseUrl });
    }
    const adapter = new PrismaPg(PrismaService.pool as any);

    super({
      adapter,
      log: nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();

  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private static getDatabaseUrl(configService: ConfigService): string {
    const isSaaS = configService.get('app.isSaaS') === 'true' || configService.get('app.isSaaS') === true;
    
    if (!isSaaS) {
      return configService.get('database.url') || process.env.DATABASE_URL || '';
    }

    return configService.get('database.managementUrl') || configService.get('database.url') || process.env.DATABASE_URL || '';
  }

  /**
   * Get tenant-specific PrismaClient instance
   * Use this for SaaS multi-tenant scenarios where each tenant has a separate database
   * 
   * @param databaseUrl - The tenant-specific database URL
   * @returns A new PrismaClient instance connected to the tenant database
   */
  getTenantClient(databaseUrl: string): PrismaClient {
    const nodeEnv = this.configService.get('app.nodeEnv') || process.env.NODE_ENV || 'development';
    const pool = new Pool({ connectionString: databaseUrl });
    const adapter = new PrismaPg(pool as any);
    
    return new PrismaClient({
      adapter: adapter as any,
      log: nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  getDatabaseUrl(): string {
    return this.configService.get('database.url') || process.env.DATABASE_URL || '';
  }
}
