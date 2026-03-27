import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsOptional } from 'class-validator';

@InputType()
export class Enable2FAInput {
  @Field()
  @IsString()
  code!: string;
}

@InputType()
export class LoginWith2FAInput {
  @Field()
  @IsString()
  email!: string;

  @Field()
  @IsString()
  password!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  twoFactorCode?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  backupCode?: string;
}
