import { Body, Controller, Get, Patch } from "@nestjs/common";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/role.decorator";
import { ChangePasswordDto, UpdateOwnerProfileDto } from "./dto/owner-profile.dto";
import { UserRole } from "./enums/user.enums";
import { OwnerProfileService } from "./owner-profile.service";

@Controller("owners")
@Roles(UserRole.LODGE_OWNER)
export class OwnerProfileController {
  constructor(private readonly ownerProfileService: OwnerProfileService) {}

  // GET /owners/profile
  @Get("profile")
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.ownerProfileService.getOwnerProfile(user.id);

    return { success: true, data };
  }

  // PATCH /owners/profile
  @Patch("profile")
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateOwnerProfileDto,
  ) {
    const data = await this.ownerProfileService.updateOwnerProfile(user.id, dto);

    return { success: true, message: "Profile updated successfully.", data };
  }

  // PATCH /owners/profile/password
  @Patch("profile/password")
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ) {
    await this.ownerProfileService.changeOwnerPassword(user.id, dto);

    return { success: true, message: "Password updated successfully." };
  }
}