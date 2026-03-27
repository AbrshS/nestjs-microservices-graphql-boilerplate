import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Request');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const now = Date.now();

    if (context.getType<GqlContextType>() === 'graphql') {
      const gqlCtx = GqlExecutionContext.create(context);
      const info = gqlCtx.getInfo();
      const label = `${info.parentType.name}.${info.fieldName}`;

      return next.handle().pipe(
        tap(() =>
          this.logger.log(`[GQL] ${label} +${Date.now() - now}ms`),
        ),
        catchError((err) => {
          this.logger.error(`[GQL] ${label} failed +${Date.now() - now}ms — ${err?.message}`);
          return throwError(() => err);
        }),
      );
    }

    // HTTP context
    const req = context.switchToHttp().getRequest();
    const { method, url } = req;

    return next.handle().pipe(
      tap(() => {
        const res = context.switchToHttp().getResponse();
        this.logger.log(`[HTTP] ${method} ${url} ${res.statusCode} +${Date.now() - now}ms`);
      }),
      catchError((err) => {
        this.logger.error(`[HTTP] ${method} ${url} failed +${Date.now() - now}ms — ${err?.message}`);
        return throwError(() => err);
      }),
    );
  }
}
