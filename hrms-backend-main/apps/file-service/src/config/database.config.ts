import { registerAs } from '@nestjs/config';

export default registerAs('database', () => {
  const host = process.env.DATABASE_HOST || 'localhost';
  const port = process.env.DATABASE_PORT || '5432';
  const username = process.env.DATABASE_USERNAME || 'postgres';
  const password = process.env.DATABASE_PASSWORD || 'password';
  const database = process.env.DATABASE_NAME || 'enterprise_hrms_document';
  const schema = process.env.DATABASE_SCHEMA || 'public';
  
  const databaseUrl = process.env.DATABASE_URL || 
    `postgresql://${username}:${password}@${host}:${port}/${database}?schema=${schema}`;

  return {
    url: databaseUrl,
    managementUrl: process.env.DATABASE_MANAGEMENT_URL || databaseUrl,
    tenantBaseUrl: process.env.DATABASE_TENANT_BASE_URL,
    host,
    port: parseInt(port, 10),
    username,
    password,
    database,
    schema,
  };
});
