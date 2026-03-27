import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Base exception for all application errors.
 * The `errorCode` maps directly to a key in exceptions.json translation files.
 * The GlobalHttpExceptionFilter reads `code` from the response body and translates it.
 */
export class AppException extends HttpException {
  constructor(
    public readonly errorCode: string,
    status: HttpStatus,
    public readonly args?: Record<string, unknown>,
  ) {
    super({ code: errorCode, message: errorCode, args }, status);
  }
}
