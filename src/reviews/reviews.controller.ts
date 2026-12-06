import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from "@nestjs/common";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/role.decorator";
import { UserRole } from "../users/enums/user.enums";
import { CreateReviewDto, ListReviewsDto } from "./dto/review.dto";
import { ReviewsService } from "./reviews.service";

@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // POST /lodges/:lodgeId/reviews  
  @Post("lodges/:lodgeId/reviews")
  @Roles(UserRole.STUDENT)
  async create(
    @Param("lodgeId", ParseIntPipe) lodgeId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReviewDto,
  ) {
    const review = await this.reviewsService.createReview(
      lodgeId,
      user.id,
      dto,
    );

    return { success: true, message: "Review submitted", data: review };
  }

  // GET /reviews?page=2  
  @Get("reviews")
  @Roles(UserRole.ADMIN)
  async getAll(@Query() { page }: ListReviewsDto) {
    const result = await this.reviewsService.getAllReviews({ page });

    return { success: true, data: result };
  }

  // DELETE /lodges/:lodgeId/:reviewId  
  @Delete("lodges/:lodgeId/:reviewId")
  @Roles(UserRole.ADMIN)
  async remove(
    @Param("lodgeId", ParseIntPipe) lodgeId: number,
    @Param("reviewId", ParseIntPipe) reviewId: number,
  ) {
    await this.reviewsService.deleteReview(lodgeId, reviewId);

    return { success: true, message: "Review deleted successfully" };
  }
}