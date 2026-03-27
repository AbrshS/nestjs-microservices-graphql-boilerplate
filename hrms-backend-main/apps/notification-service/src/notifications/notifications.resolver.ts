import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { NotificationsService } from './notifications.service';
import { Notification } from './dto/notification.type';
import { SendNotificationInput } from './dto/send-notification.input';
import { JwtAuthGuard, Roles, UserRole } from '@app/shared/auth';
import { UseGuards } from '@nestjs/common';

@Resolver(() => Notification)
export class NotificationsResolver {
  constructor(private readonly notificationsService: NotificationsService) { }

  @Mutation(() => Notification)
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN, UserRole.HR_MANAGER)
  async sendNotification(@Args('input') input: SendNotificationInput) {
    return this.notificationsService.send(input);
  }

  @Query(() => [Notification])
  @UseGuards(JwtAuthGuard)
  async myNotifications(@Args('userId', { type: () => ID }) userId: string) {
    return this.notificationsService.findByRecipient(userId);
  }

  @Query(() => [Notification])
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN, UserRole.HR_MANAGER)
  async companyNotifications(@Args('companyId', { type: () => ID }) companyId: string) {
    return this.notificationsService.findByCompany(companyId);
  }

  @Mutation(() => Notification)
  @UseGuards(JwtAuthGuard)
  async markNotificationAsRead(@Args('id', { type: () => ID }) id: string) {
    return this.notificationsService.markAsRead(id);
  }
}
