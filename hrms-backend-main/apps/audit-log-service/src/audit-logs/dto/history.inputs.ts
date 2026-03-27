import { InputType, Field } from '@nestjs/graphql';
import { GraphQLJSONObject } from 'graphql-scalars';

@InputType()
export class CreateAuditLogInput {
  @Field()
  companyId!: string;

  @Field()
  userId!: string;

  @Field()
  action!: string;

  @Field()
  entityType!: string;

  @Field()
  entityId!: string;

  @Field(() => GraphQLJSONObject, { nullable: true })
  oldValues?: any;

  @Field(() => GraphQLJSONObject, { nullable: true })
  newValues?: any;

  @Field({ nullable: true })
  ipAddress?: string;

  @Field({ nullable: true })
  userAgent?: string;
}

@InputType()
export class RecordTransferInput {
  @Field()
  employeeId!: string;

  @Field()
  companyId!: string;

  @Field()
  fromDepartmentId!: string;

  @Field()
  toDepartmentId!: string;

  @Field({ nullable: true })
  fromManagerId?: string;

  @Field({ nullable: true })
  toManagerId?: string;

  @Field({ nullable: true })
  reason?: string;

  @Field()
  processedBy!: string;
}
