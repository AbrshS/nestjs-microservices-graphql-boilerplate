import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsNotEmpty, IsUUID } from 'class-validator';

@InputType()
export class CreatePermissionInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  action!: string;

  @Field({ nullable: true })
  @IsString()
  description?: string;

  @Field()
  @IsUUID()
  roleId!: string;
}
