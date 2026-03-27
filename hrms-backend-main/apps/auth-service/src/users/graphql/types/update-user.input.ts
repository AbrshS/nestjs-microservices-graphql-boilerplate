import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsOptional, IsEnum, MaxLength } from 'class-validator';
import { UserRole, UserStatus } from '../../../prisma-client';
import { USER } from '../../../common/constants';

@InputType()
export class UpdateUserInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(USER.NAME_MAX_LENGTH)
  firstName?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(USER.NAME_MAX_LENGTH)
  lastName?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(USER.PHONE_MAX_LENGTH)
  phoneNumber?: string;
}

@InputType()
export class UpdateUserRoleInput {
  @Field(() => String)
  @IsEnum(UserRole)
  role!: UserRole;
}

@InputType()
export class UpdateUserStatusInput {
  @Field(() => String)
  @IsEnum(UserStatus)
  status!: UserStatus;
}
