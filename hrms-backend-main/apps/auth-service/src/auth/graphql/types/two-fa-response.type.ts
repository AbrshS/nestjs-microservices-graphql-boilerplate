import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class TwoFASetupResponse {
  @Field()
  secret!: string;

  @Field()
  qrCodeUrl!: string;
}

@ObjectType()
export class BackupCodesResponse {
  @Field(() => [String])
  backupCodes!: string[];
}
