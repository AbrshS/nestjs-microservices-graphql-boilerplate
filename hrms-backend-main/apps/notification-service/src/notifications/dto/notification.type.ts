import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { NotificationType, NotificationStatus } from '../../../../../node_modules/.prisma/client-notification-service';

registerEnumType(NotificationType, { name: 'NotificationType' });
registerEnumType(NotificationStatus, { name: 'NotificationStatus' });

@ObjectType()
export class Notification {
  @Field(() => ID)
  id!: string;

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

  @Field(() => NotificationStatus)
  status!: NotificationStatus;

  @Field({ nullable: true })
  errorMessage?: string;

  @Field({ nullable: true })
  sentAt?: Date;

  @Field({ nullable: true })
  readAt?: Date;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}
