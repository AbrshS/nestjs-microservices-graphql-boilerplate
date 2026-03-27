import { Module, Global } from '@nestjs/common';
import { TenantDatabaseModule } from '@app/shared-database';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  imports: [TenantDatabaseModule],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule { }
