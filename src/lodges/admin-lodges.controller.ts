import { Controller, Get, Query } from "@nestjs/common";
import { Roles } from "../auth/decorators/role.decorator";
import { UserRole } from "../users/enums/user.enums";
import { ListAdminLodgesDto } from "./dto/admin-lodges.dto";
import { AdminLodgesService } from "./services/admin-lodges.service";

@Controller("admin")
@Roles(UserRole.ADMIN)
export class AdminLodgesController {
  constructor(private readonly adminLodgesService: AdminLodgesService) {}

  // GET /admin/lodges?page=1&limit=10&status=PENDING&roomType=FLAT&area=Odenigwe&search=sunrise
  @Get("lodges")
  async getLodges(@Query() query: ListAdminLodgesDto) {
    const result = await this.adminLodgesService.getAdminLodges(query);

    return { success: true, ...result };
  }

  // GET /admin/overview
  @Get("overview")
  async getOverview() {
    const data = await this.adminLodgesService.getOverview();

    return { success: true, data };
  }
}