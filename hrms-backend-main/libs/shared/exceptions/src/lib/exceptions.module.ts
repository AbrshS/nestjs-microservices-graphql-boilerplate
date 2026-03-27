import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { GlobalHttpExceptionFilter } from './filters/http-exception.filter';

/**
 * Import this module in every app's AppModule.
 * It registers GlobalHttpExceptionFilter via DI so I18nService is injected automatically.
 * Requires SharedI18nModule to also be imported.
 */
@Module({
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalHttpExceptionFilter,
    },
  ],
})
export class ExceptionsModule {}
