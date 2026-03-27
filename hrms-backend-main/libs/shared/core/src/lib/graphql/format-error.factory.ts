import { GraphQLFormattedError } from 'graphql';

/**
 * Shared GraphQL formatError factory.
 * Normalizes error shape across all services that use GraphQL.
 */
export function createFormatError(isDevelopment: boolean) {
  return (error: GraphQLFormattedError): GraphQLFormattedError => {
    const extensions = error.extensions ?? {};
    const originalError = (
      extensions['originalError'] ??
      extensions['exception'] ??
      (error as any).originalError?.response ??
      (error as any).originalError
    ) as Record<string, any> | undefined;

    let message = (extensions['message'] as string) || error.message;
    let code = (extensions['code'] as string) || 'INTERNAL_SERVER_ERROR';
    let errors: any[] | undefined = extensions['errors'] as any[] | undefined;

    if (!errors && originalError?.['errors']) {
      errors = originalError['errors'];
    }

    if (code === 'VALIDATION_ERROR' || errors) {
      code = 'VALIDATION_ERROR';
      if (
        errors?.length &&
        (message === 'Bad Request' ||
          message.includes('Validation failed') ||
          message.includes('I18nValidationException'))
      ) {
        const firstConstraints = errors[0]?.constraints;
        if (firstConstraints) {
          message = Object.values(firstConstraints)[0] as string;
        }
      }
    } else if (originalError && !extensions['message']) {
      const origMessage = originalError['message'];
      if (Array.isArray(origMessage) && origMessage.length > 0) {
        message = origMessage[0] as string;
      } else if (typeof origMessage === 'string') {
        message = origMessage;
      }
      if (originalError['code']) {
        code = originalError['code'] as string;
      }
    }

    return {
      message,
      locations: error.locations,
      path: error.path,
      extensions: {
        code,
        errors,
        timestamp: new Date().toISOString(),
        ...(isDevelopment && {
          stacktrace: extensions['stacktrace'],
          originalError,
        }),
      },
    };
  };
}
