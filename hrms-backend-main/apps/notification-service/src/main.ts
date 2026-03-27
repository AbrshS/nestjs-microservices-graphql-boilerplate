import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Transport } from '@nestjs/microservices';
import { bootstrapApp } from '@app/shared-core';
import { RMQ_QUEUES } from '@app/shared-events';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
  );

  await bootstrapApp(app, {
    serviceName: 'Notification Service',
    port: Number(process.env['PORT']) || 8009,
    microserviceOptions: {
      transport: Transport.RMQ,
      options: {
        urls: [process.env['RABBITMQ_URL'] || 'amqp://localhost:5672'],
        queue: RMQ_QUEUES.NOTIFICATIONS,
        queueOptions: {
          durable: true,
        },
      },
    },
  });
}

bootstrap();
