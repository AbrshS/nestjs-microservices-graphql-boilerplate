import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TenantConnectionService } from './tenant-connection.service';

/**
 * Import this module once in each service's AppModule.
 * It provides TenantConnectionService globally so PrismaService
 * and TenantMiddleware can inject it anywhere.
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [TenantConnectionService],
  exports: [TenantConnectionService],
})
export class TenantDatabaseModule {}
