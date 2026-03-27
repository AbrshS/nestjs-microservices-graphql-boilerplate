import { Logger } from '@nestjs/common';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { I18nValidationPipe, i18nValidationErrorFactory } from 'nestjs-i18n';

export interface SwaggerConfig {
  title: string;
  description: string;
  version?: string;
  tags?: { name: string; description?: string }[];
  /** Path to mount swagger UI, relative to globalPrefix. Defaults to 'docs' */
  path?: string;
}

export interface BootstrapOptions {
  /** Service display name for startup logs */
  serviceName: string;
  port: number;
  globalPrefix?: string;
  corsOrigin?: string | string[];
  swagger?: SwaggerConfig;
  /** Register @fastify/multipart for file uploads */
  enableMultipart?: boolean;
  /** Max file size in bytes when multipart is enabled. Defaults to 10MB */
  maxFileSize?: number;
  /** Optional microservice options (e.g. RabbitMQ, gRPC) */
  microserviceOptions?: any;
}

/**
 * Shared bootstrap helper — call this in every service's main.ts.
 * Registers:
 *  - I18nValidationPipe globally (works with ExceptionsModule + SharedI18nModule)
 *  - CORS via @fastify/cors
 *  - Swagger (optional)
 *  - Multipart (optional)
 */
export async function bootstrapApp(
  app: NestFastifyApplication,
  options: BootstrapOptions,
): Promise<void> {
  const {
    serviceName,
    port,
    globalPrefix = 'api',
    corsOrigin = process.env['CORS_ORIGIN'] || 'http://localhost:3500',
    swagger,
    enableMultipart = false,
    maxFileSize = 10 * 1024 * 1024,
  } = options;

  // ── Global prefix ──────────────────────────────────────────────────────────
  app.setGlobalPrefix(globalPrefix);

  // ── Validation pipe (i18n-aware) ───────────────────────────────────────────
  app.useGlobalPipes(
    new I18nValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      exceptionFactory: i18nValidationErrorFactory,
    } as any),
  );

  // ── CORS ───────────────────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  await app.register(require('@fastify/cors'), {
    origin: corsOrigin,
    credentials: true,
  });

  // ── Multipart (file uploads) ───────────────────────────────────────────────
  if (enableMultipart) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    await app.register(require('@fastify/multipart'), {
      limits: { fileSize: maxFileSize },
    });
  }

  // ── Swagger ────────────────────────────────────────────────────────────────
  if (swagger) {
    const { title, description, version = '1.0.0', tags = [], path: docsPath = 'docs' } = swagger;

    const builder = new DocumentBuilder()
      .setTitle(title)
      .setDescription(description)
      .setVersion(version)
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', name: 'JWT', in: 'header' },
        'JWT-auth',
      )
      .addServer(`http://localhost:${port}`, 'Development server');

    for (const tag of tags) {
      builder.addTag(tag.name, tag.description);
    }

    const document = SwaggerModule.createDocument(app, builder.build());
    SwaggerModule.setup(`${globalPrefix}/${docsPath}`, app, document, {
      swaggerOptions: { persistAuthorization: true },
    });

    Logger.log(
      `📚 Swagger docs: http://localhost:${port}/${globalPrefix}/${docsPath}`,
      serviceName,
    );
  }

  // ── Microservice (Hybrid App) ─────────────────────────────────────────────
  if (options.microserviceOptions) {
    app.connectMicroservice(options.microserviceOptions);
    await app.startAllMicroservices();
    Logger.log(`☁️  Microservice transport active`, serviceName);
  }

  // ── Start listening ────────────────────────────────────────────────────────
  await app.listen(port, '0.0.0.0');

  Logger.log(`🚀 ${serviceName} running on: http://localhost:${port}/${globalPrefix}`, serviceName);
  Logger.log(`📝 NODE_ENV: ${process.env['NODE_ENV'] ?? 'development'}`, serviceName);
}
