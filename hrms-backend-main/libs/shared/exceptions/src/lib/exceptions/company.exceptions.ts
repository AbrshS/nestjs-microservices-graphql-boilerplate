import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception';

export class CompanyNotFoundException extends AppException {
  constructor() { super('COMPANY_NOT_FOUND', HttpStatus.NOT_FOUND); }
}

export class CompanyAlreadyExistsException extends AppException {
  constructor() { super('COMPANY_ALREADY_EXISTS', HttpStatus.CONFLICT); }
}

export class CompanySuspendedException extends AppException {
  constructor() { super('COMPANY_SUSPENDED', HttpStatus.FORBIDDEN); }
}

export class CompanyInactiveException extends AppException {
  constructor() { super('COMPANY_INACTIVE', HttpStatus.FORBIDDEN); }
}

export class CompanySubscriptionExpiredException extends AppException {
  constructor() { super('COMPANY_SUBSCRIPTION_EXPIRED', HttpStatus.PAYMENT_REQUIRED); }
}

export class CompanyEmployeeLimitReachedException extends AppException {
  constructor() { super('COMPANY_EMPLOYEE_LIMIT_REACHED', HttpStatus.UNPROCESSABLE_ENTITY); }
}

export class NoCompanyContextException extends AppException {
  constructor() { super('NO_COMPANY_CONTEXT', HttpStatus.FORBIDDEN); }
}

export class CompanyAccessDeniedException extends AppException {
  constructor() { super('COMPANY_ACCESS_DENIED', HttpStatus.FORBIDDEN); }
}

export class CrossCompanyAccessDeniedException extends AppException {
  constructor() { super('CROSS_COMPANY_ACCESS_DENIED', HttpStatus.FORBIDDEN); }
}
