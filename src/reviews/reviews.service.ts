import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, EntityManager, Repository } from "typeorm";
import { LodgeStatus } from "../lodges/enums/lodge.enum";
import { Lodge } from "../lodges/entities/lodge.entity";
import { Notification } from "../notification/entities/notification.entity";
import { NotificationType } from "../notification/enums/notification.enums";
import { User } from "../users/entities/user.entity";
import { UserRole } from "../users/enums/user.enums";
import type {
  AdminReviewPage,
  CreateReviewDto,
  GetAdminReviewDto,
} from "./dto/review.dto";
import { Review } from "./entities/review.entity";

const PAGE_SIZE = 20;

@Injectable()
export class ReviewsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
  ) {}


  async createReview(
    lodgeId: number,
    studentId: number,
    dto: CreateReviewDto,
  ): Promise<Review> {
    const lodge = await this.lodgeRepository.findOneBy({
      id: lodgeId,
      status: LodgeStatus.APPROVED,
    });

    if (!lodge) {
      throw new NotFoundException("Lodge not found");
    }

    const student = await this.userRepository.findOneBy({ id: studentId });

    if (!student) {
      throw new NotFoundException("User not found");
    }

    // Read from the database, never from the client.
    const authorName = `${student.firstname} ${student.lastname}`.trim();

    return this.dataSource.transaction(async (manager) => {
      const alreadyReviewed = await manager.existsBy(Review, {
        lodgeId,
        studentId,
      });

      if (alreadyReviewed) {
        throw new ConflictException("You have already reviewed this lodge");
      }

      const review = await manager.save(
        manager.create(Review, {
          rating: dto.rating,
          body: dto.body,
          authorName,
          studentId,
          lodgeId,
        }),
      );

      await this.recalculateLodgeRating(manager, lodgeId);

      const admins = await manager.findBy(User, { role: UserRole.ADMIN });

      if (admins.length > 0) {
        await manager.insert(
          Notification,
          admins.map((admin) => ({
            userId: admin.id,
            lodgeId,
            type: NotificationType.NEW_REVIEW,
            message: `New ${dto.rating}-star review on "${lodge.name}" in ${lodge.area}`,
          })),
        );
      }

      return review;
    });
  }


  async getAllReviews(options: { page?: number }): Promise<AdminReviewPage> {
    const page = options.page ?? 1;

    const rows = await this.reviewRepository.find({
      relations: { lodge: true, student: true },
      select: {
        id: true,
        rating: true,
        body: true,
        createdAt: true,
        lodge: { id: true, name: true, status: true },
        student: { id: true, firstname: true, lastname: true },
      },
      order: { createdAt: "DESC" },
      take: PAGE_SIZE + 1,
      skip: (page - 1) * PAGE_SIZE,
    });

    const reviews: GetAdminReviewDto[] = rows
      .slice(0, PAGE_SIZE)
      .map((review) => ({
        id: review.id,
        rating: review.rating,
        body: review.body ?? null,
        createdAt: review.createdAt.toISOString(),
        lodge: review.lodge
          ? {
              id: review.lodge.id,
              name: review.lodge.name,
              status: review.lodge.status,
            }
          : null,
        student: review.student
          ? {
              id: review.student.id,
              firstname: review.student.firstname,
              lastname: review.student.lastname,
            }
          : null,
      }));

    return { reviews, page, hasMore: rows.length > PAGE_SIZE };
  }


  async deleteReview(lodgeId: number, reviewId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager.delete(Review, { id: reviewId, lodgeId });

      if (!result.affected) {
        throw new NotFoundException("Review not found");
      }

      await this.recalculateLodgeRating(manager, lodgeId);
    });
  }


  private async recalculateLodgeRating(
    manager: EntityManager,
    lodgeId: number,
  ): Promise<void> {
    const stats = await manager
      .createQueryBuilder(Review, "review")
      .select("COUNT(*)", "count")
      .addSelect("COALESCE(AVG(review.rating), 0)", "average")
      .where("review.lodgeId = :lodgeId", { lodgeId })
      .getRawOne<{ count: string; average: string }>();

    await manager.update(
      Lodge,
      { id: lodgeId },
      {
        ratingCount: Number(stats?.count ?? 0),
        ratingAvg: Number(stats?.average ?? 0),
      },
    );
  }
}