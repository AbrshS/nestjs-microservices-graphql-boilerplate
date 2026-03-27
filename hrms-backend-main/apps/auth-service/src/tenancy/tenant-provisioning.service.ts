import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execSync } from 'child_process';
import { Pool } from 'pg';
import { PrismaService } from '../prisma.service';
import { TenantConnectionService } from '@app/shared-database';

@Injectable()
export class TenantProvisioningService {
  private readonly logger = new Logger(TenantProvisioningService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantConn: TenantConnectionService,
    private readonly configService: ConfigService,
  ) { }

  /**
   * Called when a new Company is created.
   * 1. Derives the tenant DB URL
   * 2. Creates the database if it doesn't exist
   * 3. Runs prisma migrate deploy for each service schema
   * 4. Stores the URL on the Company record
   */
  async provisionTenant(companyId: string, slug: string): Promise<string> {
    const dbName = `hrms_tenant_${slug.replace(/-/g, '_')}`;
    const baseUrl = this.buildBaseUrl();
    const tenantUrl = `${baseUrl}/${dbName}`;

    this.logger.log(`Provisioning tenant DB: ${dbName}`);

    await this.createDatabase(dbName);
    this.runMigrations(tenantUrl);

    // Persist the URL on the company record
    await this.prisma.company.update({
      where: { id: companyId },
      data: { databaseUrl: tenantUrl },
    });

    this.logger.log(`Tenant ${slug} provisioned successfully`);
    return tenantUrl;
  }

  /**
   * Called when a company is permanently deleted.
   * Closes active connections then drops the database.
   */
  async deprovisionTenant(companyId: string, slug: string): Promise<void> {
    const dbName = `hrms_tenant_${slug.replace(/-/g, '_')}`;
    this.logger.warn(`Deprovisioning tenant DB: ${dbName}`);

    await this.tenantConn.closeConnection(companyId);
    await this.dropDatabase(dbName);

    await this.prisma.company.update({
      where: { id: companyId },
      data: { databaseUrl: null },
    });
  }

  /**
   * Looks up the tenant's databaseUrl from the Company registry.
   * Falls back to convention-based URL if not set.
   */
  async resolveTenantUrl(companyId: string): Promise<string> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      select: { databaseUrl: true, slug: true },
    });

    if (company?.databaseUrl) return company.databaseUrl;

    // Convention fallback
    const slug = company?.slug ?? companyId;
    const dbName = `hrms_tenant_${slug.replace(/-/g, '_')}`;
    return `${this.buildBaseUrl()}/${dbName}`;
  }

  private buildBaseUrl(): string {
    const host = this.configService.get('database.host') ?? process.env['DATABASE_HOST'] ?? 'localhost';
    const port = this.configService.get('database.port') ?? process.env['DATABASE_PORT'] ?? '5432';
    const user = this.configService.get('database.username') ?? process.env['DATABASE_USERNAME'] ?? 'postgres';
    const pass = this.configService.get('database.password') ?? process.env['DATABASE_PASSWORD'] ?? 'password';
    return `postgresql://${user}:${pass}@${host}:${port}`;
  }

  private async createDatabase(dbName: string): Promise<void> {
    const adminUrl = this.configService.get<string>('database.managementUrl')
      ?? process.env['DATABASE_MANAGEMENT_URL']
      ?? this.buildBaseUrl() + '/postgres';

    const pool = new Pool({ connectionString: adminUrl });
    try {
      const { rows } = await pool.query(
        `SELECT 1 FROM pg_database WHERE datname = $1`,
        [dbName],
      );
      if (rows.length === 0) {
        // Can't use parameterized queries for DDL — sanitize manually
        const safeName = dbName.replace(/[^a-z0-9_]/gi, '');
        await pool.query(`CREATE DATABASE "${safeName}"`);
        this.logger.log(`Created database: ${safeName}`);
      } else {
        this.logger.log(`Database already exists: ${dbName}`);
      }
    } finally {
      await pool.end();
    }
  }

  private async dropDatabase(dbName: string): Promise<void> {
    const adminUrl = this.configService.get<string>('database.managementUrl')
      ?? process.env['DATABASE_MANAGEMENT_URL']
      ?? this.buildBaseUrl() + '/postgres';

    const pool = new Pool({ connectionString: adminUrl });
    try {
      const safeName = dbName.replace(/[^a-z0-9_]/gi, '');
      // Terminate active connections first
      await pool.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1`,
        [safeName],
      );
      await pool.query(`DROP DATABASE IF EXISTS "${safeName}"`);
      this.logger.log(`Dropped database: ${safeName}`);
    } finally {
      await pool.end();
    }
  }

  /**
   * Runs `prisma migrate deploy` for all service schemas against the tenant DB.
   * In production, this should be done via a dedicated migration job/pipeline.
   */
  private runMigrations(tenantUrl: string): void {
    const services = [
      'apps/audit-log-service',
      'apps/notification-service',
      'apps/file-service',
    ];

    for (const service of services) {
      try {
        this.logger.log(`Running migrations for ${service}...`);
        execSync(`npx prisma migrate deploy --schema=${service}/prisma/schema.prisma`, {
          env: { ...process.env, DATABASE_URL: tenantUrl },
          stdio: 'pipe',
        });
      } catch (err: any) {
        this.logger.error(`Migration failed for ${service}: ${err.message}`);
        throw err;
      }
    }
  }
}
