import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsResolver } from './notifications.resolver';
import { NotificationsController } from './notifications.controller';
import { PrismaModule } from '../prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [NotificationsService, NotificationsResolver],
  controllers: [NotificationsController],
  exports: [NotificationsService],
})
export class NotificationsModule {}
