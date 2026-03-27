import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { join } from 'path';
import type { FastifyRequest } from 'fastify';
import { PrismaModule } from '../prisma.module';

import { AppService } from './app.service';
import { AppResolver } from './graphql/app.resolver';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { GraphQLThrottlerGuard } from '../common/guards/graphql-throttler.guard';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { CompaniesModule } from '../companies/companies.module';
import { RedisService } from '../common/services/redis.service';
import { RATE_LIMIT } from '../common/constants';
import { SharedI18nModule } from '@app/shared-i18n';
import { ExceptionsModule } from '@app/shared-exceptions';
import { LoggingModule } from '@app/shared-logging';
import { createFormatError } from '@app/shared-core';
import { TenancyModule } from '../tenancy/tenancy.module';
import { RolesModule } from '../roles/roles.module';
import { PermissionsModule } from '../permissions/permissions.module';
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
        const nodeEnv = configService.get<string>('app.nodeEnv') || process.env.NODE_ENV || 'development';
        const isDevelopment = nodeEnv === 'development';

        return {
          autoSchemaFile: isDevelopment
            ? join(__dirname, '../../schema.gql')
            : true,
          driver: ApolloDriver,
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
          plugins: [],
          formatError: createFormatError(isDevelopment),
        };
      },
    }),

    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: RATE_LIMIT.AUTH_WINDOW_MS,
        limit: RATE_LIMIT.AUTH_MAX_REQUESTS,
      },
      {
        name: 'medium',
        ttl: RATE_LIMIT.GENERAL_WINDOW_MS,
        limit: RATE_LIMIT.GENERAL_MAX_REQUESTS,
      },
    ]),

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const jwtConfig = configService.get('jwt');
        if (!jwtConfig) {
          throw new Error('JWT configuration not found');
        }
        return jwtConfig;
      },
    }),

    SharedI18nModule,
    ExceptionsModule,
    LoggingModule,
    TenancyModule,
    RolesModule,
    PermissionsModule,
    AuthModule,
    UsersModule,
    CompaniesModule,
  ],
  controllers: [],
  providers: [
    AppService,
    AppResolver,
    JwtStrategy,
    RedisService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: GraphQLThrottlerGuard,
    },
  ],
})
export class AppModule { }