import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

interface TenantConnection {
  client: PrismaClient;
  pool: Pool;
  lastUsed: number;
}

/**
 * Manages one PrismaClient + pg.Pool per tenant.
 *
 * Connection URL resolution order:
 *  1. Explicit URL passed to getClient()
 *  2. Convention: DATABASE_BASE_URL with tenant slug as DB name
 *     e.g. postgresql://user:pass@host:5432/hrms_tenant_{slug}
 *
 * Idle connections are evicted after IDLE_TIMEOUT_MS to prevent pool exhaustion.
 */
@Injectable()
export class TenantConnectionService implements OnModuleDestroy {
  private readonly logger = new Logger(TenantConnectionService.name);
  private readonly connections = new Map<string, TenantConnection>();
  private readonly isDev: boolean;

  /** Evict idle connections after 30 minutes */
  private static readonly IDLE_TIMEOUT_MS = 30 * 60 * 1000;

  constructor(private readonly configService: ConfigService) {
    this.isDev =
      (configService.get<string>('app.nodeEnv') ?? process.env['NODE_ENV'] ?? 'development') ===
      'development';

    // Periodic cleanup of idle connections every 10 minutes
    setInterval(() => this.evictIdleConnections(), 10 * 60 * 1000).unref();
  }

  /**
   * Returns a PrismaClient for the given tenant.
   * Creates and caches a new connection if one doesn't exist.
   *
   * @param tenantId  - The company/tenant UUID (used as cache key)
   * @param databaseUrl - Optional explicit URL; falls back to convention-based URL
   */
  async getClient(tenantId: string, databaseUrl?: string): Promise<PrismaClient> {
    const existing = this.connections.get(tenantId);
    if (existing) {
      existing.lastUsed = Date.now();
      return existing.client;
    }

    const url = databaseUrl ?? this.resolveTenantUrl(tenantId);
    this.logger.log(`Creating new connection for tenant: ${tenantId}`);

    const pool = new Pool({
      connectionString: url,
      max: 5,           // max connections per tenant pool
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });

    const adapter = new PrismaPg(pool as any);
    const client = new PrismaClient({
      adapter: adapter as any,
      log: this.isDev ? ['error', 'warn'] : ['error'],
    });

    await client.$connect();

    this.connections.set(tenantId, { client, pool, lastUsed: Date.now() });
    return client;
  }

  /**
   * Synchronous variant — only works if the connection was already established.
   * Use getClient() on first access (e.g. in middleware), then getClientSync() in services.
   */
  getClientSync(tenantId: string): PrismaClient {
    const conn = this.connections.get(tenantId);
    if (!conn) {
      throw new Error(
        `No active connection for tenant "${tenantId}". ` +
          'Ensure TenantMiddleware called getClient() before this request reached the service layer.',
      );
    }
    conn.lastUsed = Date.now();
    return conn.client;
  }

  /**
   * Explicitly close and remove a tenant connection.
   * Call this when a tenant is suspended or deleted.
   */
  async closeConnection(tenantId: string): Promise<void> {
    const conn = this.connections.get(tenantId);
    if (!conn) return;

    await conn.client.$disconnect();
    await conn.pool.end();
    this.connections.delete(tenantId);
    this.logger.log(`Closed connection for tenant: ${tenantId}`);
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log(`Closing ${this.connections.size} tenant connections...`);
    await Promise.all(
      [...this.connections.keys()].map((id) => this.closeConnection(id)),
    );
  }

  private resolveTenantUrl(tenantId: string): string {
    // Convention-based: replace {tenantId} placeholder in base URL
    const baseUrl =
      this.configService.get<string>('database.tenantBaseUrl') ??
      process.env['DATABASE_TENANT_BASE_URL'];

    if (baseUrl) {
      return baseUrl.replace('{tenantId}', tenantId);
    }

    // Fallback: derive from individual env vars
    const host = process.env['DATABASE_HOST'] ?? 'localhost';
    const port = process.env['DATABASE_PORT'] ?? '5432';
    const user = process.env['DATABASE_USERNAME'] ?? 'postgres';
    const pass = process.env['DATABASE_PASSWORD'] ?? 'password';

    return `postgresql://${user}:${pass}@${host}:${port}/hrms_tenant_${tenantId}`;
  }

  private async evictIdleConnections(): Promise<void> {
    const now = Date.now();
    for (const [tenantId, conn] of this.connections.entries()) {
      if (now - conn.lastUsed > TenantConnectionService.IDLE_TIMEOUT_MS) {
        this.logger.log(`Evicting idle connection for tenant: ${tenantId}`);
        await this.closeConnection(tenantId);
      }
    }
  }
}
