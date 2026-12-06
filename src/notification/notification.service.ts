import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Notification } from "./entities/notification.entity";

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  async getUserNotifications(userId: number) {
    const [notifications, unreadCount] = await Promise.all([
      this.notificationRepository.find({
        where: { userId },
        order: { createdAt: "DESC" },
      }),
      this.notificationRepository.countBy({ userId, isRead: false }),
    ]);

    return { notifications, unreadCount };
  }

  async markNotificationRead(
    userId: number,
    notificationId: number,
  ): Promise<void> {
    const result = await this.notificationRepository.update(
      { id: notificationId, userId },
      { isRead: true },
    );

    if (!result.affected) {
      throw new NotFoundException("Notification not found");
    }
  }

  async markAllNotificationsRead(userId: number): Promise<number> {
    const result = await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true },
    );

    return result.affected ?? 0;
  }
}