import { Injectable } from '@nestjs/common';
import { InvalidTokenException, UserNotFoundException, AccountInactiveException } from '@app/shared-exceptions';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma.service';
import { UserStatus } from '../../prisma-client';
import { TokenBlacklistService } from '../services/token-blacklist.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  companyId: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenBlacklistService: TokenBlacklistService,
    configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.secret') || 'default-secret',
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: JwtPayload) {
    const { sub: userId } = payload;

    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);

    if (token && await this.tokenBlacklistService.isTokenBlacklisted(token)) {
      throw new InvalidTokenException();
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roleProfile: {
          include: {
            permissions: true,
          },
        },
      },
    });


    if (!user) {
      throw new UserNotFoundException();
    }

    if (user.status !== UserStatus.active) {
      throw new AccountInactiveException();
    }

    if (await this.tokenBlacklistService.isUserTokensInvalidated(userId)) {
      throw new InvalidTokenException();
    }

    return user;
  }
}