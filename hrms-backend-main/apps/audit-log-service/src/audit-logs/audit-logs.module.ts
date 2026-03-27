import { Module } from '@nestjs/common';
import { AuditLogsService } from './audit-logs.service';
import { AuditLogsResolver } from './audit-logs.resolver';
import { PrismaModule } from '../prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [AuditLogsService, AuditLogsResolver],
  exports: [AuditLogsService],
})
export class AuditLogsModule {}
