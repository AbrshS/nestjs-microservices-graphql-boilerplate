import { execSync } from 'child_process';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Multi-tenant migration orchestrator.
 * Fetches all tenant database URLs from the auth-service registry
 * and runs migrations for the specified service(s).
 * 
 * Usage:
 *   npx ts-node scripts/migrate-tenants.ts [service-name]
 */

async function main() {
  const serviceArg = process.argv[2];
  const authUrl = process.env.AUTH_DATABASE_URL || process.env.DATABASE_URL;

  if (!authUrl) {
    console.error('ERROR: AUTH_DATABASE_URL or DATABASE_URL must be set.');
    process.exit(1);
  }

  // 1. Connect to the Auth Service database (the tenant registry)
  const pool = new Pool({ connectionString: authUrl });

  try {
    console.log('--- Fetching tenant registry ---');
    
    // Query directly via pg to avoid Prisma client generation issues in a script
    const { rows: companies } = await pool.query(
      'SELECT id, name, slug, "databaseUrl" FROM companies WHERE "deletedAt" IS NULL AND "databaseUrl" IS NOT NULL'
    );

    if (companies.length === 0) {
      console.log('No tenants with dedicated databases found.');
      return;
    }

    console.log(`Found ${companies.length} tenants to migrate.`);

    const services = serviceArg ? [serviceArg] : [
      'notification-service',
      'audit-log-service',
      'file-service'
    ];

    for (const company of companies) {
      console.log(`\n>>> Migrating tenant: ${company.name} (${company.slug})`);
      
      for (const service of services) {
        try {
          console.log(`Running migrations for ${service}...`);
          // Use --pnpm if relevant, or just npx
          execSync(`npx nx run ${service}:migrate-tenants`, {
            env: { 
              ...process.env, 
              DATABASE_URL: company.databaseUrl 
            },
            stdio: 'inherit',
          });
        } catch (err) {
          console.error(`[ERROR] Migration failed for ${service} on tenant ${company.slug}`);
        }
      }
    }

    console.log('\n--- Multi-tenant migration complete ---');
  } catch (error) {
    console.error('Fatal error during multi-tenant migrations:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
