import { NotificationType } from "../enums/notification-type";

export type NotificationRecord = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
};

export type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
};

export interface NotificationRepository {
  create(input: CreateNotificationInput): Promise<NotificationRecord>;
  listByUser(
    userId: string,
    filters: { unreadOnly?: boolean; type?: NotificationType },
  ): Promise<NotificationRecord[]>;
  countUnread(userId: string): Promise<number>;
  findById(id: string): Promise<NotificationRecord | null>;
  markRead(id: string, readAt: Date): Promise<NotificationRecord>;
}
