import { Module } from '@nestjs/common';

import { UsersService } from './users.service';
import { UsersResolver } from './graphql/users.resolver';

@Module({
  controllers: [],
  providers: [UsersService, UsersResolver],
  exports: [UsersService],
})
export class UsersModule {}