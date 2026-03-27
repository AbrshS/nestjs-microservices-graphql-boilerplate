import { InputType, Field } from '@nestjs/graphql';
import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsEnum, IsUUID } from 'class-validator';
import { UserRole } from '../../../prisma-client';
import { USER, PASSWORD } from '../../../common/constants';

@InputType()
export class RegisterInput {
  @Field()
  @IsEmail()
  email!: string;

  @Field()
  @IsString()
  @MinLength(PASSWORD.MIN_LENGTH)
  @MaxLength(PASSWORD.MAX_LENGTH)
  password!: string;

  @Field()
  @IsString()
  @MinLength(USER.NAME_MIN_LENGTH)
  @MaxLength(USER.NAME_MAX_LENGTH)
  firstName!: string;

  @Field()
  @IsString()
  @MinLength(USER.NAME_MIN_LENGTH)
  @MaxLength(USER.NAME_MAX_LENGTH)
  lastName!: string;

  @Field()
  @IsUUID()
  companyId!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(USER.PHONE_MAX_LENGTH)
  phoneNumber?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
