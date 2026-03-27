import { Module, MiddlewareConsumer, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import type { FastifyRequest } from 'fastify';
import { SharedI18nModule } from '@app/shared-i18n';
import { ExceptionsModule } from '@app/shared-exceptions';
import { LoggingModule } from '@app/shared-logging';
import { TenantMiddleware } from '@app/shared-database';
import { PrismaModule } from '../prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from '../health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isDevelopment = (process.env.NODE_ENV || 'development') === 'development';
        return {
          autoSchemaFile: true,
          sortSchema: true,
          playground: isDevelopment,
          introspection: isDevelopment,
          context: ({ request }: { request: FastifyRequest }) => ({ req: request }),
        };
      },
    }),
    SharedI18nModule,
    ExceptionsModule,
    LoggingModule,
    NotificationsModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
