import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { I18nService, I18nValidationException } from 'nestjs-i18n';

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

    constructor(private readonly i18n?: I18nService) {}

    async catch(exception: unknown, host: ArgumentsHost) {
        const contextType = host.getType() as string;

        if (contextType === 'graphql') {
            const err = exception as any;
            if (err?.constructor?.name === 'I18nValidationException' || exception instanceof I18nValidationException) {
                const response = err.getResponse() as any;
                let errors = err.errors || response.errors || [];
                
                // Manually translate errors if they aren't translated
                if (this.i18n && errors.length > 0) {
                    let req = host.switchToHttp().getRequest();
                    
                    // GraphQL context handling
                    if (!req && contextType === 'graphql') {
                        const args = host.getArgs();
                        // In many GraphQL setups, the context is the 3rd argument
                        // and it contains the raw request as 'req'
                        req = args[2]?.req || args[2]?.request || args[2];
                    }
                    
                    const headers = req?.headers || {};
                    const lang = headers['accept-language'] || 'en';
                    this.logger.debug(`Detected language: ${lang}`);
                    this.logger.debug(`Headers keys: ${Object.keys(headers).join(', ')}`);
                    
                    errors = await Promise.all(errors.map(async (error: any) => {
                        if (error.constraints) {
                            const translatedConstraints: any = {};
                            for (const [key, value] of Object.entries(error.constraints)) {
                                // Try to translate using the key (e.g. isEmail)
                                try {
                                    const translated = await this.i18n!.translate(`validation.${key}`, {
                                        lang,
                                        args: { property: error.property, ...(error.contexts?.[key] || {}) },
                                        defaultValue: value as string,
                                    });
                                    translatedConstraints[key] = translated;
                                } catch (e) {
                                    translatedConstraints[key] = value;
                                }
                            }
                            return { ...error, constraints: translatedConstraints };
                        }
                        return error;
                    }));
                }

                (exception as any).extensions = {
                    code: 'VALIDATION_ERROR',
                    errors: errors,
                    message: errors.length > 0 && errors[0].constraints 
                        ? Object.values(errors[0].constraints)[0] 
                        : (response.message || 'Validation failed'),
                };
            } else if (this.i18n) {
                // General exception handling for GraphQL
                const status = exception instanceof HttpException
                    ? exception.getStatus()
                    : HttpStatus.INTERNAL_SERVER_ERROR;

                const responseBody = exception instanceof HttpException
                    ? exception.getResponse()
                    : { message: (exception as Error).message, statusCode: status };

                const errorCode = typeof responseBody === 'object' && 'code' in responseBody
                    ? (responseBody as any).code
                    : exception instanceof HttpException
                    ? exception.name.replace(/Exception$/, '').replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase().substring(1)
                    : 'INTERNAL_SERVER_ERROR';

                const messageKey = typeof responseBody === 'object' && 'message' in responseBody
                    ? (responseBody as any).message
                    : typeof responseBody === 'string'
                    ? responseBody
                    : (exception as Error).message;

                let req = host.switchToHttp().getRequest();
                if (!req) {
                    const args = host.getArgs();
                    req = args[2]?.req || args[2]?.request || args[2];
                }
                const lang = req?.headers?.['accept-language'] || 'en';

                this.logger.debug(`GraphQL Exception: errorCode=${errorCode}, messageKey=${messageKey}, lang=${lang}`);

                try {
                    const translatedMessage = await this.i18n.translate(`exceptions.${errorCode}`, {
                        lang,
                        defaultValue: messageKey,
                    });
                    this.logger.debug(`Translated message: ${translatedMessage}`);
                    
                    (exception as any).extensions = {
                        ...(exception as any).extensions,
                        code: errorCode,
                        message: translatedMessage,
                    };
                } catch (e) {
                    // Fallback handled by formatError
                }
            }
            throw exception;
        }

        try {
            const ctx = host.switchToHttp();
            const response = ctx.getResponse<FastifyReply>();
            const request = ctx.getRequest<FastifyRequest>();

            if (!request || !response) {
                this.logger.error(
                    'Exception in non-HTTP context',
                    exception instanceof Error ? exception.stack : undefined,
                );
                throw exception;
            }

            const status =
                exception instanceof HttpException
                    ? exception.getStatus()
                    : HttpStatus.INTERNAL_SERVER_ERROR;

            const responseBody =
                exception instanceof HttpException
                    ? exception.getResponse()
                    : { message: (exception as Error).message, statusCode: status };

            const errorCode =
                typeof responseBody === 'object' && 'code' in responseBody
                    ? (responseBody as any).code
                    : exception instanceof HttpException
                    ? exception.name.replace(/Exception$/, '').replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase().substring(1)
                    : 'INTERNAL_SERVER_ERROR';

            const messageKey =
                typeof responseBody === 'object' && 'message' in responseBody
                    ? (responseBody as any).message
                    : typeof responseBody === 'string'
                    ? responseBody
                    : (exception as Error).message;

            // Log in English (original message)
            this.logger.error(
                `${request?.method || 'UNKNOWN'} ${request?.url || 'unknown'} ${status} error: ${JSON.stringify(
                    { errorCode, originalMessage: messageKey },
                )}`,
                exception instanceof Error ? exception.stack : undefined,
            );

            // Translate for client
            let translatedMessage = messageKey;
            if (this.i18n) {
                try {
                    const lang = request.headers['accept-language'] || 'en';
                    translatedMessage = await this.i18n.translate(`exceptions.${errorCode}`, {
                        lang,
                        defaultValue: messageKey,
                    });
                } catch (e) {
                    // Fallback to original message
                }
            }

            const errorResponse = {
                statusCode: status,
                timestamp: new Date().toISOString(),
                path: request?.url || 'unknown',
                code: errorCode,
                message: translatedMessage,
            };

            response.status(status).send(errorResponse);
        } catch (error) {
            this.logger.error(
                'Failed to handle exception in HTTP context',
                error instanceof Error ? error.stack : undefined,
            );
            throw exception;
        }
    }
}
