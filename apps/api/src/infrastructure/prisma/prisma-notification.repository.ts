import { PrismaClient } from "@prisma/client";
import { NotificationType } from "../../domain/enums/notification-type";
import {
  CreateNotificationInput,
  NotificationRecord,
  NotificationRepository,
} from "../../domain/repositories/notification-repository";

function mapNotification(row: {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
}): NotificationRecord {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type as NotificationType,
    title: row.title,
    body: row.body,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}

export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateNotificationInput): Promise<NotificationRecord> {
    const row = await this.prisma.notification.create({ data: input });
    return mapNotification(row);
  }

  async listByUser(
    userId: string,
    filters: { unreadOnly?: boolean; type?: NotificationType },
  ): Promise<NotificationRecord[]> {
    const rows = await this.prisma.notification.findMany({
      where: {
        userId,
        ...(filters.unreadOnly ? { readAt: null } : {}),
        ...(filters.type ? { type: filters.type } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapNotification);
  }

  async countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }

  async findById(id: string): Promise<NotificationRecord | null> {
    const row = await this.prisma.notification.findUnique({ where: { id } });
    return row ? mapNotification(row) : null;
  }

  async markRead(id: string, readAt: Date): Promise<NotificationRecord> {
    const row = await this.prisma.notification.update({
      where: { id },
      data: { readAt },
    });
    return mapNotification(row);
  }
}
