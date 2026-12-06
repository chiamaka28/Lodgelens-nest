import { Controller, Get } from "@nestjs/common";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/role.decorator";
import { UserRole } from "../users/enums/user.enums";
import { OwnerLodgesService } from "./services/owner-lodges.service";

@Controller("owners")
@Roles(UserRole.LODGE_OWNER)
export class OwnerLodgesController {
  constructor(private readonly ownerLodgesService: OwnerLodgesService) {}

  // GET /owners/overview
  @Get("overview")
  async getOverview(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.ownerLodgesService.getOverview(user.id);

    return { success: true, data };
  }
}