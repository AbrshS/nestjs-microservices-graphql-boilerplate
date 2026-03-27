# Microservice Starter Boilerplate

This repository is a production-ready NestJS Nx monorepo designed for building scalable microservices.

### Included services

- **`api-gateway`**: GraphQL gateway / central entrypoint
- **`auth-service`**: Identity and Access Management (JWT, RBAC, Multi-tenancy)
- **`notification-service`**: Background notifications (Email/SMS)
- **`audit-log-service`**: Centralized audit logging
- **`file-service`**: File storage service (S3-compatible)

### Infrastructure

`docker-compose.yml` provides:

- **Postgres**
- **Redis**
- **MinIO** (S3 compatible)

### Quick start

1. Copy `.env.example` to `.env` and fill values.
2. Start infrastructure:

```sh
docker compose up -d
```

3. Run a service:

```sh
npx nx serve auth-service
```

Or run the gateway:

```sh
npx nx serve api-gateway
```

### Prisma / migrations

Each service has its own Prisma schema.

- Run migrations per service (example):

```sh
npx nx run auth-service:migrate-tenants
```

### Nx helpers

- See project list:

```sh
npx nx show projects
```

- Inspect targets:

```sh
npx nx show project auth-service
```
