import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception';

export class InvalidCredentialsException extends AppException {
  constructor() { super('INVALID_CREDENTIALS', HttpStatus.UNAUTHORIZED); }
}

export class AccountSuspendedException extends AppException {
  constructor() { super('ACCOUNT_SUSPENDED', HttpStatus.UNAUTHORIZED); }
}

export class AccountInactiveException extends AppException {
  constructor() { super('ACCOUNT_INACTIVE', HttpStatus.UNAUTHORIZED); }
}

export class InvalidTokenException extends AppException {
  constructor() { super('INVALID_TOKEN', HttpStatus.UNAUTHORIZED); }
}

export class TokenExpiredException extends AppException {
  constructor() { super('TOKEN_EXPIRED', HttpStatus.UNAUTHORIZED); }
}

export class Invalid2FACodeException extends AppException {
  constructor() { super('INVALID_2FA_CODE', HttpStatus.BAD_REQUEST); }
}

export class TwoFARequiredException extends AppException {
  constructor() { super('TWO_FA_REQUIRED', HttpStatus.UNAUTHORIZED); }
}

export class TwoFASetupExpiredException extends AppException {
  constructor() { super('TWO_FA_SETUP_EXPIRED', HttpStatus.BAD_REQUEST); }
}

export class CurrentPasswordIncorrectException extends AppException {
  constructor() { super('CURRENT_PASSWORD_INCORRECT', HttpStatus.BAD_REQUEST); }
}
