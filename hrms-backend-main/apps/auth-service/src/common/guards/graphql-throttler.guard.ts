import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { FastifyRequest } from 'fastify';

@Injectable()
export class GraphQLThrottlerGuard extends ThrottlerGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const contextType = context.getType() as string;
    if (contextType === 'graphql') {
      return true;
    }

    return super.canActivate(context);
  }

  getRequest(context: ExecutionContext): FastifyRequest {
    const gqlContext = GqlExecutionContext.create(context);
    const ctx = gqlContext.getContext();
    
    if (ctx?.req) {
      return ctx.req as FastifyRequest;
    }
    
    return context.switchToHttp().getRequest<FastifyRequest>();
  }

  override getTracker(req: Record<string, any>): Promise<string> {
    if (!req) {
      return Promise.resolve('unknown');
    }

    const fastifyReq = req as FastifyRequest;
    const ip = fastifyReq.ip || 
               (fastifyReq.socket?.remoteAddress) || 
               (fastifyReq.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
               (fastifyReq.headers?.['x-real-ip'] as string) ||
               'unknown';
    
    return Promise.resolve(ip);
  }
}
