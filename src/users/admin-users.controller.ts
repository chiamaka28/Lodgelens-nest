import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from "@nestjs/common";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/role.decorator";
import { AdminUsersService } from "./admin-users.service";
import { ListOwnersDto, UpdateOwnerStatusDto } from "./dto/admin-users.dto";
import { UserRole, UserStatus } from "./enums/user.enums";

const STATUS_MESSAGES: Partial<Record<UserStatus, string>> = {
  [UserStatus.APPROVED]: "Owner activated successfully",
  [UserStatus.SUSPENDED]: "Owner suspended successfully",
};

@Controller("admin")
@Roles(UserRole.ADMIN)
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  // GET /admin/owners?page=1&limit=10&search=ada&status=APPROVED
  @Get("owners")
  async getOwners(@Query() query: ListOwnersDto) {
    const result = await this.adminUsersService.getRegisteredOwners(query);

    return { success: true, ...result };
  }

  // PATCH /admin/owners/:id/status
  @Patch("owners/:id/status")
  async updateOwnerStatus(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
    @Body() { status }: UpdateOwnerStatusDto,
  ) {
    const data = await this.adminUsersService.updateOwnerStatus(
      id,
      status,
      user.id,
    );

    return {
      success: true,
      message: STATUS_MESSAGES[status] ?? "Owner status updated successfully",
      data,
    };
  }

  // GET /admin/profile
  @Get("profile")
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.adminUsersService.getAdminProfile(user.id);

    return { success: true, data };
  }
}