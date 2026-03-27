import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { tenantStorage } from './tenant-context';
import { TenantConnectionService } from './tenant-connection.service';

/**
 * Extracts the tenant (companyId) from the JWT payload that Passport already
 * decoded and attached to req.user, then:
 *  1. Pre-warms the tenant DB connection (async, cached after first call)
 *  2. Wraps the rest of the request in AsyncLocalStorage so all downstream
 *     services can call requireTenantId() without receiving it as a parameter.
 *
 * Register this middleware in AppModule.configure() for all routes AFTER
 * the JwtAuthGuard has run (i.e. apply it to authenticated routes only).
 *
 * For GraphQL, req.user is set by the JwtStrategy before resolvers execute,
 * so this middleware fires at the right time when applied globally.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  private readonly logger = new Logger(TenantMiddleware.name);

  constructor(private readonly tenantConn: TenantConnectionService) {}

  async use(req: FastifyRequest['raw'], _res: FastifyReply['raw'], next: () => void): Promise<void> {
    const user = (req as any).user as { companyId?: string } | undefined;
    const tenantId = user?.companyId;

    if (!tenantId) {
      // Public route or unauthenticated — skip tenant context
      return next();
    }

    try {
      // Pre-warm the connection so getClientSync() works in service layer
      await this.tenantConn.getClient(tenantId);
    } catch (err: any) {
      this.logger.error(`Failed to establish tenant connection for ${tenantId}: ${err.message}`);
      // Don't block the request — let the service layer throw if it needs the connection
    }

    // Run the rest of the request inside the tenant storage context
    tenantStorage.run({ tenantId }, () => next());
  }
}
