import { notificationQuerySchema } from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { NotificationType } from "../../domain/enums/notification-type";
import { ForbiddenError, NotFoundError, ValidationError } from "../../domain/errors/domain-error";
import { NotificationRepository } from "../../domain/repositories/notification-repository";
import { Clock } from "../ports/clock";

export class ListNotificationsUseCase {
  constructor(private readonly notifications: NotificationRepository) {}

  async execute(actor: User, query: unknown) {
    const parsed = notificationQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new ValidationError("NOTIFICATION_QUERY_INVALID");
    }
    const unreadOnly =
      parsed.data.unreadOnly === true || parsed.data.unreadOnly === "true";
    return this.notifications.listByUser(actor.id, {
      unreadOnly,
      type: parsed.data.type as NotificationType | undefined,
    });
  }
}

export class UnreadCountUseCase {
  constructor(private readonly notifications: NotificationRepository) {}

  execute(actor: User) {
    return this.notifications.countUnread(actor.id);
  }
}

export class MarkNotificationReadUseCase {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(actor: User, notificationId: string) {
    const notification = await this.notifications.findById(notificationId);
    if (!notification) {
      throw new NotFoundError("NOTIFICATION_NOT_FOUND");
    }
    if (notification.userId !== actor.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    return this.notifications.markRead(notification.id, this.clock.now());
  }
}
