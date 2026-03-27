import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { SendNotificationInput } from './dto/send-notification.input';
import { NotificationStatus } from '../../../../node_modules/.prisma/client-notification-service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(input: SendNotificationInput) {
    const notification = await this.prisma.notification.create({
      data: {
        ...input,
        metadata: input.metadata ? JSON.parse(input.metadata) : null,
      },
    });

    // Asynchronously "send" the notification
    this.processNotification(notification.id).catch(err => 
      this.logger.error(`Error processing notification ${notification.id}: ${err.message}`)
    );

    return notification;
  }

  private async processNotification(id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) return;

    this.logger.log(`Processing ${notification.type} notification to ${notification.recipient}`);

    try {
      // Placeholder for real delivery logic (Nodemailer, Twilio, Firebase, etc.)
      // For now, we simulate a successful send after 1 second.
      await new Promise(resolve => setTimeout(resolve, 1000));

      await this.prisma.notification.update({
        where: { id },
        data: {
          status: NotificationStatus.sent,
          sentAt: new Date(),
        },
      });

      this.logger.log(`Notification ${id} sent successfully.`);
    } catch (error: any) {
      this.logger.error(`Failed to send notification ${id}: ${error.message}`);
      await this.prisma.notification.update({
        where: { id },
        data: {
          status: NotificationStatus.failed,
          errorMessage: error.message,
        },
      });
    }
  }

  async findByRecipient(recipientId: string) {
    return this.prisma.notification.findMany({
      where: { recipientId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByCompany(companyId: string) {
    return this.prisma.notification.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: {
        status: NotificationStatus.read,
        readAt: new Date(),
      },
    });
  }
}
