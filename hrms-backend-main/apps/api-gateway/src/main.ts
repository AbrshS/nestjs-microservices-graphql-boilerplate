import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import * as fastifyHttpProxy from '@fastify/http-proxy';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: process.env.NODE_ENV === 'development' }),
  );

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 8000;
  
  // Register CORS
  await app.register(require('@fastify/cors'), {
    origin: configService.get<string>('CORS_ORIGIN') || '*',
    credentials: true,
  });

  // Helper to map a segment to a microservice
  const addProxy = async (prefix: string, upstreamUrl: string) => {
    if (upstreamUrl) {
      const fastifyInstance = app.getHttpAdapter().getInstance();
      await fastifyInstance.register(fastifyHttpProxy as any, {
        upstream: upstreamUrl,
        prefix,
        rewritePrefix: prefix, 
        replyOptions: {
          rewriteHeaders: (headers: any) => {
            return {
              ...headers,
              'X-Proxied-By': 'Enterprise-API-Gateway',
            };
          },
        },
      });
      Logger.log(`Mapped ${prefix} -> ${upstreamUrl}`, 'ApiGateway');
    } else {
      Logger.warn(`Upstream URL not provided for ${prefix}`, 'ApiGateway');
    }
  };

  const authUrl = configService.get<string>('AUTH_SERVICE_URL') || '';
  const docUrl = configService.get<string>('DOCUMENT_SERVICE_URL') || '';
  const notificationUrl = configService.get<string>('NOTIFICATION_SERVICE_URL') || '';
  const auditUrl = configService.get<string>('AUDIT_LOG_SERVICE_URL') || '';

  // REST proxies
  await addProxy('/api/auth', authUrl);
  await addProxy('/api/documents', docUrl);
  await addProxy('/api/notifications', notificationUrl);
  await addProxy('/api/audit', auditUrl);

  // GraphQL proxies
  if (authUrl) await addProxy('/graphql/auth', authUrl + '/graphql');
  if (docUrl) await addProxy('/graphql/documents', docUrl + '/graphql');
  if (notificationUrl) await addProxy('/graphql/notifications', notificationUrl + '/graphql');
  if (auditUrl) await addProxy('/graphql/audit', auditUrl + '/graphql');

  await app.listen(port, '0.0.0.0');

  Logger.log(`🚀 API Gateway is running on: http://localhost:${port}`);
}

bootstrap();
