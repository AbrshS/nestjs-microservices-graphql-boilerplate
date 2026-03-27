import { ObjectType, Field } from '@nestjs/graphql';
import { UserResponse } from './user-response.type';

@ObjectType()
export class AuthResponse {
  @Field(() => UserResponse)
  user!: UserResponse;

  @Field()
  accessToken!: string;

  @Field()
  refreshToken!: string;

  @Field()
  expiresIn!: number;

  @Field({ nullable: true })
  message?: string;

  @Field({ nullable: true })
  requires2FA?: boolean;
}

export { UserResponse };
