import { Module, MiddlewareConsumer, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { APP_GUARD } from '@nestjs/core';
import { join } from 'path';
import type { FastifyRequest } from 'fastify';
import { SharedI18nModule } from '@app/shared-i18n';
import { ExceptionsModule } from '@app/shared-exceptions';
import { LoggingModule } from '@app/shared-logging';
import { createFormatError } from '@app/shared-core';
import { TenantMiddleware } from '@app/shared-database';
import { PrismaModule } from '../prisma.module';
import { JwtAuthGuard } from '@app/shared/auth';
import { DocumentModule } from '../document/document.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AppResolver } from './graphql/app.resolver';
import configs from '../config';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: configs,
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const nodeEnv = configService.get<string>('app.environment') || process.env.NODE_ENV || 'development';
        const isDevelopment = nodeEnv === 'development';

        return {
          autoSchemaFile: isDevelopment
            ? join(process.cwd(), 'src/schema.gql')
            : true,
          playground: !isDevelopment ? false : {
            settings: {
              'request.credentials': 'include',
            },
          },
          introspection: isDevelopment,
          sortSchema: true,
          context: ({ request }: { request: FastifyRequest }) => ({
            req: request,
          }),
          formatError: createFormatError(isDevelopment),
        };
      },
    }),
    SharedI18nModule,
    ExceptionsModule,
    LoggingModule,
    DocumentModule,
    EventEmitterModule.forRoot(),
  ],
  controllers: [],
  providers: [
    AppResolver,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
