import { Module } from '@nestjs/common';
import { TenantProvisioningService } from './tenant-provisioning.service';
import { TenantDatabaseModule } from '@app/shared-database';
import { PrismaModule } from '../prisma.module';

@Module({
  imports: [PrismaModule, TenantDatabaseModule],
  providers: [TenantProvisioningService],
  exports: [TenantProvisioningService],
})
export class TenancyModule { }
