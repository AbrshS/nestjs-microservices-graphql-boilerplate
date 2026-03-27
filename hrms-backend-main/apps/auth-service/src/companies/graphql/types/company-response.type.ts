import { ObjectType, Field } from '@nestjs/graphql';
import { CompanyStatus } from '../../../prisma-client';

@ObjectType()
export class CompanyResponse {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  slug!: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => String, { nullable: true })
  logo?: string | null;

  @Field(() => String, { nullable: true })
  website?: string | null;

  @Field(() => String)
  status!: CompanyStatus;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
