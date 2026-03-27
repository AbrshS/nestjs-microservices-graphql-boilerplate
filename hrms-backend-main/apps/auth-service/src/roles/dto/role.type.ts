import { ObjectType, Field, Int, ID } from '@nestjs/graphql';
import { Permission } from '../../permissions/dto/permission.type';

@ObjectType()
export class Role {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Int)
  level!: number;

  @Field({ nullable: true })
  companyId?: string;

  @Field(() => [Permission], { nullable: 'items' })
  permissions?: Permission[];

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
