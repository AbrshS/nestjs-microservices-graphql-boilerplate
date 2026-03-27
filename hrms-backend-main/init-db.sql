-- Create databases if they don't exist
SELECT 'CREATE DATABASE enterprise_app_auth' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'enterprise_app_auth')\gexec
SELECT 'CREATE DATABASE enterprise_app_core_hr' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'enterprise_app_core_hr')\gexec
SELECT 'CREATE DATABASE enterprise_app_document' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'enterprise_app_document')\gexec
