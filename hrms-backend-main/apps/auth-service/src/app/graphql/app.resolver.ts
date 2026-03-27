import { Resolver, Query } from '@nestjs/graphql';
import { Public } from '@app/shared/auth';

@Resolver()
export class AppResolver {
  @Public()
  @Query(() => String, { name: 'health' })
  health(): string {
    return 'OK';
  }
}
