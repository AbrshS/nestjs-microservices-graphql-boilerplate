import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception';

// ── Generic HTTP exceptions ────────────────────────────────────────────────

export class BadRequestException extends AppException {
  constructor(errorCode = 'BAD_REQUEST', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.BAD_REQUEST, args);
  }
}

export class UnauthorizedException extends AppException {
  constructor(errorCode = 'UNAUTHORIZED', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.UNAUTHORIZED, args);
  }
}

export class ForbiddenException extends AppException {
  constructor(errorCode = 'FORBIDDEN', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.FORBIDDEN, args);
  }
}

export class NotFoundException extends AppException {
  constructor(errorCode = 'NOT_FOUND', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.NOT_FOUND, args);
  }
}

export class ConflictException extends AppException {
  constructor(errorCode = 'CONFLICT', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.CONFLICT, args);
  }
}

export class InternalServerErrorException extends AppException {
  constructor(errorCode = 'INTERNAL_SERVER_ERROR', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.INTERNAL_SERVER_ERROR, args);
  }
}

export class ServiceUnavailableException extends AppException {
  constructor(errorCode = 'SERVICE_UNAVAILABLE', args?: Record<string, unknown>) {
    super(errorCode, HttpStatus.SERVICE_UNAVAILABLE, args);
  }
}
