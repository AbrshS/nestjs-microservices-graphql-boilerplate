import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from './prisma-client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private static pool: Pool;

  constructor(configService: ConfigService) {
    const databaseUrl = configService.get('database.url') || process.env.DATABASE_URL || '';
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
}
