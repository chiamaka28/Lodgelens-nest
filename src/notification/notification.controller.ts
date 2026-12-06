import { Controller, Get, Param, ParseIntPipe, Patch } from "@nestjs/common";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../auth/decorators/current-user.decorator";
import { NotificationService } from "./notification.service";

@Controller("notifications")
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  // GET /notification
  @Get()
  async getAll(@CurrentUser() user: AuthenticatedUser) {
    const { notifications, unreadCount } =
      await this.notificationService.getUserNotifications(user.id);

    return {
      success: true,
      data: notifications,
      unreadCount,
    };
  }

  // PATCH /notification/read-all
  @Patch("read-all")
  async markAllRead(@CurrentUser() user: AuthenticatedUser) {
    await this.notificationService.markAllNotificationsRead(user.id);

    return { success: true, message: "All notifications marked as read" };
  }

  // PATCH /notification/:id/read
  @Patch(":id/read")
  async markRead(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.notificationService.markNotificationRead(user.id, id);

    return { success: true, message: "Notification marked as read" };
  }
}