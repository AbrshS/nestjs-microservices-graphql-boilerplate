import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthService } from './auth.service';
import { AuthResolver } from './graphql/auth.resolver';
import { JwtStrategy } from './strategies/jwt.strategy';
import { SessionService } from './services/session.service';
import { TokenBlacklistService } from './services/token-blacklist.service';
import { TwoFAService } from './services/two-fa.service';
import { RedisService } from '../common/services/redis.service';
import { CompaniesService } from '../companies/companies.service';
import { TenancyModule } from '../tenancy/tenancy.module';
import { RATE_LIMIT } from '../common/constants';
import { EmailService } from '../common/services/email.service';

@Module({
  imports: [
    TenancyModule,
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
    ThrottlerModule.forRoot([
      {
        name: 'auth',
        ttl: RATE_LIMIT.AUTH_WINDOW_MS,
        limit: RATE_LIMIT.AUTH_MAX_REQUESTS,
      },
      {
        name: 'general',
        ttl: RATE_LIMIT.GENERAL_WINDOW_MS,
        limit: RATE_LIMIT.GENERAL_MAX_REQUESTS,
      },
    ]),
  ],
  controllers: [],
  providers: [
    AuthService,
    AuthResolver,
    JwtStrategy,
    SessionService,
    TokenBlacklistService,
    TwoFAService,
    RedisService,
    CompaniesService,
    EmailService,
  ],
  exports: [
    AuthService,
    AuthResolver,
    JwtStrategy,
    SessionService,
    TokenBlacklistService,
    TwoFAService,
    RedisService,
    CompaniesService,
    EmailService,
  ],
})
export class AuthModule {}