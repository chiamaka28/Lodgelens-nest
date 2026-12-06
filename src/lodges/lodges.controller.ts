import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  type AuthenticatedUser,
  CurrentUser,
} from "../auth/decorators/current-user.decorator";
import { Public } from "../auth/decorators/public.decorator";
import { RequireApproved } from "../auth/decorators/require-approved.decorator";
import { Roles } from "../auth/decorators/role.decorator";
import { CreateLodgeDto, UpdateLodgeStatusDto, UpdateLodgeDto } from "../lodges/dto/lodge.dto";
import { ListLodgesDto } from "../lodges/dto/lodge.dto";
import type { Lodge } from "../lodges/entities/lodge.entity";
import { UserRole } from "../users/enums/user.enums";
import { LodgeService } from "../lodges/services/lodge.service";

function omitEmbedding({ embedding, ...rest }: Lodge) {
  return rest;
}

@Controller("lodges")
export class LodgesController {
  constructor(private readonly lodgeService: LodgeService) {}

 @Post()
  @Roles(UserRole.LODGE_OWNER)
  @RequireApproved()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLodgeDto,
  ) {
    const lodge = await this.lodgeService.createLodge(user.id, dto);

    return {
      success: true,
      message: "Lodge submitted and awaiting admin approval",
      data: omitEmbedding(lodge),
    };
  }

  // GET /lodges  or  GET /lodges?q=...
  @Public()
  @Get()
  async list(@Query() { q }: ListLodgesDto) {
    const { lodges, notice } = await this.lodgeService.getLodges(q);

    return {
      success: true,
      count: lodges.length,
      notice,
      data: lodges,
    };
  }

  // GET /lodges/mine
  @Get("mine")
  @Roles(UserRole.LODGE_OWNER)
  async mine(@CurrentUser() user: AuthenticatedUser) {
    const lodges = await this.lodgeService.getOwnerLodges(user.id);

    return { success: true, count: lodges.length, data: lodges };
  }

  // GET /lodges/pending
  @Get("pending")
  @Roles(UserRole.ADMIN)
  async pending() {
    const lodges = await this.lodgeService.getPendingLodges();

    return { success: true, count: lodges.length, data: lodges };
  }

  // GET /lodges/top?limit=6
  @Public()
  @Get("top")
  async top(
    @Query("limit", new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    const lodges = await this.lodgeService.getTopLodges(limit);

    return { success: true, count: lodges.length, data: lodges };
  }

  // GET /lodges/:id  (keep after the named GET routes above)
  @Public()
  @Get(":id")
  async findOne(@Param("id", ParseIntPipe) id: number) {
    const lodge = await this.lodgeService.getLodge(id);

    return { success: true, data: lodge };
  }

  // PATCH /lodges/:id
  @Patch(":id")
  @Roles(UserRole.LODGE_OWNER)
  @RequireApproved()
  async update(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateLodgeDto,
  ) {
    const lodge = await this.lodgeService.updateLodge(id, user.id, dto);

    return {
      success: true,
      message: "Lodge updated successfully",
      data: omitEmbedding(lodge),
    };
  }

  // PATCH /lodges/:id/status
  @Patch(":id/status")
  @Roles(UserRole.ADMIN)
  async updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() { status }: UpdateLodgeStatusDto,
  ) {
    const lodge = await this.lodgeService.updateLodgeStatus(id, status);

    return {
      success: true,
      message: `Lodge ${status.toLowerCase()}`,
      data: omitEmbedding(lodge),
    };
  }

  // DELETE /lodges/:id
  @Delete(":id")
  @Roles(UserRole.ADMIN)
  async remove(@Param("id", ParseIntPipe) id: number) {
    await this.lodgeService.deleteLodge(id);

    return { success: true, message: "Lodge deleted successfully" };
  }
}