import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Global()
@Module({})
export class SharedEventsModule {
  static register(serviceName: string): DynamicModule {
    return {
      module: SharedEventsModule,
      imports: [
        ClientsModule.registerAsync([
          {
            name: 'RMQ_SERVICE',
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
              transport: Transport.RMQ,
              options: {
                urls: [configService.get<string>('RABBITMQ_URL') || 'amqp://localhost:5672'],
                queue: `${serviceName}_queue`,
                queueOptions: {
                  durable: true,
                },
              },
            }),
            inject: [ConfigService],
          },
        ]),
      ],
      exports: [ClientsModule],
    };
  }
}
