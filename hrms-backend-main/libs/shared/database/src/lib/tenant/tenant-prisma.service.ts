import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { TenantConnectionService } from './tenant-connection.service';
import { requireTenantId } from './tenant-context';

/**
 * Base class for every microservice's PrismaService.
 *
 * Usage in a microservice:
 *
 *   @Injectable()
 *   export class PrismaService extends TenantPrismaService {
 *     constructor(tenantConn: TenantConnectionService) {
 *       super(tenantConn);
 *     }
 *   }
 *
 * Then use it exactly as before:
 *   this.prisma.employee.findMany(...)
 *
 * The `prisma` getter resolves the correct tenant client on every call
 * using the AsyncLocalStorage context set by TenantMiddleware.
 */
@Injectable()
export class TenantPrismaService {
  constructor(protected readonly tenantConn: TenantConnectionService) {}

  /**
   * Returns the PrismaClient for the current request's tenant.
   * Throws if called outside a tenant context (i.e. no TenantMiddleware ran).
   */
  get db(): PrismaClient {
    const tenantId = requireTenantId();
    return this.tenantConn.getClientSync(tenantId);
  }
}
