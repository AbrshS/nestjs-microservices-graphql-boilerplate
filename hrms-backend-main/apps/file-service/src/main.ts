import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ConfigService } from '@nestjs/config';
import { bootstrapApp } from '@app/shared-core';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: process.env['NODE_ENV'] === 'development' }),
    { logger: ['log', 'error', 'warn', 'debug', 'verbose'] },
  );

  const configService = app.get(ConfigService);

  await bootstrapApp(app, {
    serviceName: 'File Service',
    port: configService.get<number>('app.port') ?? 8004,
    enableMultipart: true,
    // Swagger kept: file-service has a real REST controller for file upload/download
    swagger: {
      title: 'File Service API',
      description: 'File upload and storage service',
      tags: [{ name: 'Files', description: 'File management endpoints' }],
    },
  });
}

bootstrap();
