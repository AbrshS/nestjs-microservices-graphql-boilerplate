import { ObjectType, Field } from '@nestjs/graphql';
import { UserRole, UserStatus } from '../../../prisma-client';

@ObjectType()
export class UserResponse {
  @Field()
  id!: string;

  @Field()
  email!: string;

  @Field()
  firstName!: string;

  @Field()
  lastName!: string;

  @Field(() => String)
  role!: UserRole;

  @Field(() => String)
  status!: UserStatus;

  @Field()
  companyId!: string;

  @Field({ nullable: true })
  phoneNumber?: string;

  @Field()
  isEmailVerified!: boolean;

  @Field({ nullable: true })
  lastLoginAt?: Date;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;

  @Field()
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}
