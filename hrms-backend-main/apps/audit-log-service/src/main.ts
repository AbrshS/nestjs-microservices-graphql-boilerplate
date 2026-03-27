import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { bootstrapApp } from '@app/shared-core';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
  );

  await bootstrapApp(app, {
    serviceName: 'Audit Log Service',
    port: Number(process.env['PORT']) || 8008,
  });
}

bootstrap();
