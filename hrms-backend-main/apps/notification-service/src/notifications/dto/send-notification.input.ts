import { InputType, Field } from '@nestjs/graphql';
import { NotificationType } from '../../../../../node_modules/.prisma/client-notification-service';

@InputType()
export class SendNotificationInput {
  @Field()
  companyId!: string;

  @Field({ nullable: true })
  recipientId?: string;

  @Field()
  recipient!: string;

  @Field(() => NotificationType)
  type!: NotificationType;

  @Field({ nullable: true })
  subject?: string;

  @Field()
  content!: string;

  @Field({ nullable: true })
  metadata?: string; // JSON string
}
