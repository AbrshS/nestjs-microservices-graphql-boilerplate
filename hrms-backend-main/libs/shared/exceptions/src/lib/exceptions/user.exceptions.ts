import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception';

export class UserNotFoundException extends AppException {
  constructor() { super('USER_NOT_FOUND', HttpStatus.NOT_FOUND); }
}

export class EmailAlreadyExistsException extends AppException {
  constructor() { super('EMAIL_ALREADY_EXISTS', HttpStatus.CONFLICT); }
}

export class UserNotAuthenticatedException extends AppException {
  constructor() { super('USER_NOT_AUTHENTICATED', HttpStatus.UNAUTHORIZED); }
}
