import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from "@nestjs/common";
import { Public } from "../auth/decorators/public.decorator";
import { Roles } from "../auth/decorators/role.decorator";
import { UserRole } from "../users/enums/user.enums";
import { CreateAmenityDto, UpdateAmenityDto } from "./dto/amenity.dto";
import { AmenitiesService } from "./services/amenities.service";

@Controller("amenities")
export class AmenitiesController {
  constructor(private readonly amenitiesService: AmenitiesService) {}

  // GET /amenities  (public: the lodge form and search filters need it)
  @Public()
  @Get()
  async getAll() {
    const amenities = await this.amenitiesService.getAllAmenities();

    return { success: true, data: amenities };
  }

  // POST /amenities  (admin only)
  @Post()
  @Roles(UserRole.ADMIN)
  async create(@Body() dto: CreateAmenityDto) {
    const amenity = await this.amenitiesService.createAmenity(dto);

    return {
      success: true,
      message: "Amenity created successfully",
      data: amenity,
    };
  }

  // PATCH /amenities/:amenityId  (admin only)
  @Patch(":amenityId")
  @Roles(UserRole.ADMIN)
  async update(
    @Param("amenityId", ParseIntPipe) amenityId: number,
    @Body() dto: UpdateAmenityDto,
  ) {
    const amenity = await this.amenitiesService.updateAmenity(amenityId, dto);

    return {
      success: true,
      message: "Amenity updated successfully",
      data: amenity,
    };
  }

  // DELETE /amenities/:amenityId  (admin only)
  @Delete(":amenityId")
  @Roles(UserRole.ADMIN)
  async remove(@Param("amenityId", ParseIntPipe) amenityId: number) {
    await this.amenitiesService.deleteAmenity(amenityId);

    return { success: true, message: "Amenity deleted successfully" };
  }
}