import { ObjectType, Field, ID } from '@nestjs/graphql';
import { GraphQLJSONObject } from 'graphql-scalars';

@ObjectType()
export class AuditLog {
  @Field(() => ID)
  id!: string;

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

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class EmployeeTransferHistory {
  @Field(() => ID)
  id!: string;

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

  @Field()
  transferDate!: Date;

  @Field({ nullable: true })
  reason?: string;

  @Field()
  processedBy!: string;

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class SalaryHistory {
  @Field(() => ID)
  id!: string;

  @Field()
  employeeId!: string;

  @Field()
  companyId!: string;

  @Field()
  oldBasicSalary!: number;

  @Field()
  newBasicSalary!: number;

  @Field({ nullable: true })
  changeReason?: string;

  @Field()
  effectiveDate!: Date;

  @Field()
  processedBy!: string;

  @Field()
  createdAt!: Date;
}
