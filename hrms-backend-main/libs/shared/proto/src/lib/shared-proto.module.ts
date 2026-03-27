import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({})
export class SharedProtoModule {
  static registerEmployeeClient(): DynamicModule {
    return {
      module: SharedProtoModule,
      imports: [],
      exports: [],
    };
  }
}
