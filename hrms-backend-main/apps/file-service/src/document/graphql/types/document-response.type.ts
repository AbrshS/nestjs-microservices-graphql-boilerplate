import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class DocumentResponse {
  @Field()
  id!: string;

  @Field()
  fileName!: string;

  @Field()
  mimeType!: string;

  @Field()
  size!: number;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => Date, { nullable: true })
  expiryDate?: Date | null;

  @Field()
  status!: string;

  @Field()
  ownerId!: string;

  @Field()
  storageKey!: string;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
