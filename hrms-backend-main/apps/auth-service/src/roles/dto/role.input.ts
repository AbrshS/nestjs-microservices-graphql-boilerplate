import { InputType, Field, Int } from '@nestjs/graphql';
import { IsString, IsOptional, IsInt, Min, Max, IsUUID } from 'class-validator';

@InputType()
export class CreateRoleInput {
  @Field()
  @IsString()
  name!: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;

  @Field(() => Int, { defaultValue: 1 })
  @IsInt()
  @Min(1)
  @Max(10)
  level!: number;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  companyId?: string;
}

@InputType()
export class UpdateRoleInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  level?: number;
}
