import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ConfigService } from '@nestjs/config';
import { bootstrapApp } from '@app/shared-core';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: process.env['NODE_ENV'] === 'development' }),
  );

  const configService = app.get(ConfigService);

  await bootstrapApp(app, {
    serviceName: 'Auth Service',
    port: configService.get<number>('app.port') ?? 8001,
    globalPrefix: configService.get<string>('app.globalPrefix') ?? 'api/v1',
    // Swagger kept: auth-service has real REST endpoints (login, register, 2FA)
    // with @ApiProperty decorators on all DTOs
    swagger: {
      title: 'Authentication Service',
      description: 'Identity and Access Management API',
      tags: [
        { name: 'Authentication', description: 'User authentication and authorization endpoints' },
        { name: 'Users', description: 'User management endpoints' },
        { name: '2FA', description: 'Two-factor authentication endpoints' },
      ],
    },
  });
}

bootstrap();
