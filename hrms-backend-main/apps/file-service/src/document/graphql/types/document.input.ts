import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsOptional, IsDateString, IsNumber } from 'class-validator';

@InputType()
export class CreateDocumentInput {
  @Field()
  @IsString()
  fileName!: string;

  @Field()
  @IsString()
  mimeType!: string;

  @Field()
  @IsNumber()
  size!: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}
