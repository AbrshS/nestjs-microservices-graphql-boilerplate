import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception';

export class DocumentNotFoundException extends AppException {
  constructor() { super('DOCUMENT_NOT_FOUND', HttpStatus.NOT_FOUND); }
}

export class DocumentAccessDeniedException extends AppException {
  constructor() { super('DOCUMENT_ACCESS_DENIED', HttpStatus.FORBIDDEN); }
}

export class NoFileUploadedException extends AppException {
  constructor() { super('NO_FILE_UPLOADED', HttpStatus.BAD_REQUEST); }
}

export class StorageConfigException extends AppException {
  constructor() { super('STORAGE_CONFIG_ERROR', HttpStatus.INTERNAL_SERVER_ERROR); }
}

export class StorageAccessDeniedException extends AppException {
  constructor() { super('STORAGE_ACCESS_DENIED', HttpStatus.INTERNAL_SERVER_ERROR); }
}

export class StorageUnavailableException extends AppException {
  constructor() { super('STORAGE_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE); }
}
