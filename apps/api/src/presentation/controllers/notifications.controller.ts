import { Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import {
  ListNotificationsUseCase,
  MarkNotificationReadUseCase,
  UnreadCountUseCase,
} from "../../application/use-cases/notification.use-cases";
import { User } from "../../domain/entities/user";
import { CurrentUser } from "../decorators/current-user.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@Controller("notifications")
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private readonly listNotifications: ListNotificationsUseCase,
    private readonly unreadCount: UnreadCountUseCase,
    private readonly markRead: MarkNotificationReadUseCase,
  ) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  list(
    @CurrentUser() user: User,
    @Query() query: { unreadOnly?: string; type?: string },
  ) {
    return this.listNotifications.execute(user, query);
  }

  @Get("unread-count")
  count(@CurrentUser() user: User) {
    return this.unreadCount.execute(user).then((count) => ({ count }));
  }

  @Patch(":id/read")
  read(@CurrentUser() user: User, @Param("id") id: string) {
    return this.markRead.execute(user, id);
  }
}
