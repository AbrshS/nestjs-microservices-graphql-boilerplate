import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { HRMS_EVENTS } from '@app/shared-events';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) { }

  @EventPattern(HRMS_EVENTS.NOTIFICATION.SEND)
  async handleSendNotification(@Payload() data: any) {
    // Note: data should match SendNotificationInput
    return this.notificationsService.send(data);
  }
}
