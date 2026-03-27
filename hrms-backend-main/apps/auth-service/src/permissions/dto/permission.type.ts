import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class Permission {
  @Field(() => ID)
  id!: string;

  @Field()
  action!: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  roleId!: string;

  @Field()
  createdAt!: Date;
}
