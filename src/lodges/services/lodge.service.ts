import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, In, Repository } from "typeorm";
import { EmbeddingService } from "../../common/services/embedding.service";
import { CreateLodgeDto, UpdateLodgeDto } from "../dto/lodge.dto";
import { Amenity } from "../entities/amenity.entity";
import { Lodge } from "../entities/lodge.entity";
import { LodgeStatus } from "../enums/lodge.enum";
import { LodgeAmenity } from "../entities/lodge-amentity.entity";
import { LodgeFaculty } from "../entities/lodge-faculty.entity";
import {
  Notification,
} from "../../notification/entities/notification.entity";
import { NotificationType } from "../../notification/enums/notification.enums";
import { Review } from "../../reviews/entities/review.entity";
import { User } from "../../users/entities/user.entity";
import { UserRole } from "../../users/enums/user.enums";
import type { SafeLodge, SearchResponse } from "../types/lodge-search.type";
import {
  ALLOWED_STATUS_TRANSITIONS,
  buildLodgeText,
  ownerNotification,
} from "../utils/lodge.utils";
import { toSafeLodge } from "../utils/lodge.utils";
import { LocationService, LodgeDistances } from "./location.service";
import { LodgeSearchService } from "./lodge-search.service";
import { LodgeTopService } from "./lodge-top.service";

const RECENT_REVIEWS_LIMIT = 3;
const NEAREST_FACULTIES_LIMIT = 3;

export type ListLodgesResponse =
  | SearchResponse
  | { lodges: SafeLodge[]; notice: null };

/** Embedding removed, amenities flattened. Keeps ownerId for owner/admin views. */
function toLodgeWithAmenities(lodge: Lodge) {
  const { embedding, amenities, faculties, ...rest } = lodge;

  return {
    ...rest,
    amenities: amenities.map(({ amenity }) => ({
      id: amenity.id,
      name: amenity.name,
      icon: amenity.icon,
    })),
  };
}

@Injectable()
export class LodgeService {
  private readonly logger = new Logger(LodgeService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
    @InjectRepository(Amenity)
    private readonly amenityRepository: Repository<Amenity>,
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly embeddingService: EmbeddingService,
    private readonly locationService: LocationService,
    private readonly lodgeSearchService: LodgeSearchService,
    private readonly lodgeTopService: LodgeTopService,
  ) {}


  async getLodges(query?: string): Promise<ListLodgesResponse> {
    const trimmed = query?.trim();

    if (trimmed) {
      return this.lodgeSearchService.searchLodges(trimmed);
    }

    const lodges = await this.lodgeRepository.find({
      where: { status: LodgeStatus.APPROVED },
      relations: { amenities: { amenity: true } },
      order: { createdAt: "DESC" },
    });

    return { lodges: lodges.map(toSafeLodge), notice: null };
  }

  getTopLodges(limit?: number) {
    return this.lodgeTopService.getTopLodges(limit);
  }

  async getPendingLodges() {
    const lodges = await this.lodgeRepository.find({
      where: { status: LodgeStatus.PENDING },
      relations: { amenities: { amenity: true } },
      order: { createdAt: "ASC" },
    });

    return lodges.map(toLodgeWithAmenities);
  }

  async getOwnerLodges(ownerId: number) {
    const lodges = await this.lodgeRepository.find({
      where: { ownerId },
      relations: { amenities: { amenity: true } },
      order: { createdAt: "DESC" },
    });

    return lodges.map(toLodgeWithAmenities);
  }

  async getLodge(lodgeId: number) {
    const lodge = await this.lodgeRepository.findOne({
      where: { id: lodgeId },
      relations: {
        amenities: { amenity: true },
        faculties: { faculty: true },
      },
    });

    if (!lodge) {
      throw new NotFoundException("Lodge not found");
    }

    const reviews = await this.reviewRepository.find({
      where: { lodgeId },
      order: { createdAt: "DESC" },
      take: RECENT_REVIEWS_LIMIT,
      select: {
        id: true,
        rating: true,
        body: true,
        authorName: true,
        createdAt: true,
      },
    });

    return {
      id: lodge.id,
      name: lodge.name,
      description: lodge.description,
      roomType: lodge.roomType,
      availableRooms: lodge.availableRooms,
      roomCount: lodge.roomCount,
      images: lodge.images,
      rentPerYear: lodge.rentPerYear,
      status: lodge.status,
      area: lodge.area,
      latitude: lodge.latitude,
      longitude: lodge.longitude,
      distanceToCampusM: lodge.distanceToCampusM,
      walkingDurationToCampusS: lodge.walkingDurationToCampusS,
      contactName: lodge.contactName,
      contactPhone: lodge.contactPhone,
      contactEmail: lodge.contactEmail,
      ratingAvg: lodge.ratingAvg,
      ratingCount: lodge.ratingCount,

      amenities: lodge.amenities.map(({ amenity }) => ({
        id: amenity.id,
        name: amenity.name,
        icon: amenity.icon,
      })),

      faculties: [...lodge.faculties]
        .sort((a, b) => a.distanceM - b.distanceM)
        .slice(0, NEAREST_FACULTIES_LIMIT)
        .map((item) => ({
          id: item.faculty.id,
          name: item.faculty.name,
          distanceM: item.distanceM,
        })),

      recentReviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        body: review.body ?? null,
        authorName: review.authorName,
        createdAt: review.createdAt.toISOString(),
      })),

      createdAt: lodge.createdAt.toISOString(),
      updatedAt: lodge.updatedAt.toISOString(),
    };
  }


  async createLodge(ownerId: number, dto: CreateLodgeDto): Promise<Lodge> {
    if (dto.available_rooms > dto.roomCount) {
      throw new BadRequestException(
        "Available rooms cannot exceed total rooms",
      );
    }

    const amenityIds = [...new Set(dto.amenityIds)];
    const amenities = await this.findAmenities(amenityIds);

    const embedding = await this.embedLodge(
      dto,
      amenities.map((amenity) => amenity.name),
    );
    const distances = await this.calculateDistances(
      dto.latitude,
      dto.longitude,
    );

    const lodge = await this.saveNewLodge(ownerId, dto, {
      amenityIds,
      embedding,
      distances,
    });

    await this.notifyAdmins(lodge);

    return lodge;
  }


  async updateLodge(
    lodgeId: number,
    ownerId: number,
    dto: UpdateLodgeDto,
  ): Promise<Lodge> {
    const lodge = await this.lodgeRepository.findOne({
      where: { id: lodgeId },
      relations: { amenities: { amenity: true } },
    });

    if (!lodge) {
      throw new NotFoundException("Lodge not found");
    }

    if (lodge.ownerId !== ownerId) {
      throw new ForbiddenException("You cannot update another owner's lodge");
    }

    const roomCount = dto.roomCount ?? lodge.roomCount;
    const availableRooms = dto.available_rooms ?? lodge.availableRooms;

    if (availableRooms > roomCount) {
      throw new BadRequestException(
        "Available rooms cannot exceed total rooms",
      );
    }

    const amenityIds =
      dto.amenityIds !== undefined ? [...new Set(dto.amenityIds)] : undefined;

    const embedding = await this.regenerateEmbedding(lodge, dto, amenityIds);
    const distances = await this.recalculateDistances(lodge, dto);

    return this.applyUpdate(lodge.id, ownerId, dto, {
      amenityIds,
      embedding,
      distances,
    });
  }


  async updateLodgeStatus(
    lodgeId: number,
    newStatus: LodgeStatus,
  ): Promise<Lodge> {
    const lodge = await this.lodgeRepository.findOneBy({ id: lodgeId });

    if (!lodge) {
      throw new NotFoundException("Lodge not found");
    }

    if (!ALLOWED_STATUS_TRANSITIONS[lodge.status].includes(newStatus)) {
      throw new ConflictException(
        `A ${lodge.status.toLowerCase()} lodge cannot be changed to ${newStatus.toLowerCase()}`,
      );
    }

    const result = await this.lodgeRepository.update(
      { id: lodgeId, status: lodge.status },
      { status: newStatus },
    );

    if (!result.affected) {
      throw new ConflictException(
        "This lodge was just updated by someone else. Refresh and try again.",
      );
    }

    const notification = ownerNotification(lodge.name, newStatus);

    if (notification) {
      await this.notificationRepository.insert({
        userId: lodge.ownerId,
        lodgeId: lodge.id,
        ...notification,
      });
    }

    return this.lodgeRepository.findOneByOrFail({ id: lodgeId });
  }

  async deleteLodge(lodgeId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const exists = await manager.existsBy(Lodge, { id: lodgeId });

      if (!exists) {
        throw new NotFoundException("Lodge not found");
      }

      await manager.delete(LodgeFaculty, { lodgeId });
      await manager.delete(LodgeAmenity, { lodgeId });
      await manager.delete(Review, { lodgeId });
      await manager.delete(Lodge, { id: lodgeId });
    });
  }


  private async findAmenities(amenityIds: number[]): Promise<Amenity[]> {
    const amenities = await this.amenityRepository.findBy({
      id: In(amenityIds),
    });

    if (amenities.length !== amenityIds.length) {
      throw new BadRequestException("One or more amenities are invalid");
    }

    return amenities;
  }

  private async embedLodge(
    details: Pick<CreateLodgeDto, "name" | "description" | "roomType" | "area">,
    amenityNames: string[],
    failureMessage = "Could not create the lodge right now, please try again",
  ): Promise<number[]> {
    try {
      const text = buildLodgeText(details, amenityNames);
      return await this.embeddingService.embed(text, "document");
    } catch (error) {
      this.logError("Lodge embedding failed", error);
      throw new BadGatewayException(failureMessage);
    }
  }

  private async calculateDistances(
    latitude: number,
    longitude: number,
  ): Promise<LodgeDistances> {
    try {
      return await this.locationService.calculateLodgeDistances({
        latitude,
        longitude,
      });
    } catch (error) {
      this.logError("Lodge distance calculation failed", error);

      throw new BadGatewayException(
        "Could not calculate lodge walking distances. Please try again.",
      );
    }
  }

  private toFacultyRows(lodgeId: number, distances: LodgeDistances) {
    return distances.faculties.map((faculty) => ({
      lodgeId,
      facultyId: faculty.facultyId,
      distanceM: faculty.distanceM,
      walkingDurationS: faculty.durationS,
    }));
  }


  
  private async saveNewLodge(
    ownerId: number,
    dto: CreateLodgeDto,
    data: {
      amenityIds: number[];
      embedding: number[];
      distances: LodgeDistances;
    },
  ): Promise<Lodge> {
    const { amenityIds, embedding, distances } = data;

    try {
      return await this.dataSource.transaction(async (manager) => {
        const lodge = await manager.save(
          manager.create(Lodge, {
            name: dto.name,
            description: dto.description,
            roomType: dto.roomType,
            roomCount: dto.roomCount,
            availableRooms: dto.available_rooms,
            rentPerYear: dto.rentPerYear,
            area: dto.area,
            contactName: dto.contactName,
            contactPhone: dto.contactPhone,
            contactEmail: dto.contactEmail,
            images: dto.images,
            latitude: dto.latitude,
            longitude: dto.longitude,
            distanceToCampusM: distances.distanceToCampusM,
            walkingDurationToCampusS: distances.walkingDurationToCampusS,
            embedding,
            ownerId,
            updatedAt: new Date(),

          }),
        );

        await manager.insert(
          LodgeAmenity,
          amenityIds.map((amenityId) => ({ lodgeId: lodge.id, amenityId })),
        );

        await manager.insert(
          LodgeFaculty,
          this.toFacultyRows(lodge.id, distances),
        );

        return lodge;
      });
    } catch (error) {
      this.logError("Failed to save lodge", error);

      throw new InternalServerErrorException(
        "The lodge could not be saved completely. Please try again.",
      );
    }
  }

  
  private async notifyAdmins(lodge: Lodge): Promise<void> {
    try {
      const admins = await this.userRepository.findBy({
        role: UserRole.ADMIN,
      });

      if (admins.length === 0) return;

      await this.notificationRepository.insert(
        admins.map((admin) => ({
          userId: admin.id,
          lodgeId: lodge.id,
          type: NotificationType.LODGE_SUBMITTED,
          message: `New lodge "${lodge.name}" awaiting approval`,
        })),
      );
    } catch (error) {
      this.logError("Lodge created, but admin notification failed", error);
    }
  }


  private async regenerateEmbedding(
    lodge: Lodge,
    dto: UpdateLodgeDto,
    amenityIds: number[] | undefined,
  ): Promise<number[] | undefined> {
    const searchableDetailsChanged =
      dto.name !== undefined ||
      dto.description !== undefined ||
      dto.roomType !== undefined ||
      dto.area !== undefined ||
      amenityIds !== undefined;

    if (!searchableDetailsChanged) return undefined;

    const amenityNames = amenityIds
      ? (await this.findAmenities(amenityIds)).map((amenity) => amenity.name)
      : lodge.amenities.map(({ amenity }) => amenity.name);

    return this.embedLodge(
      {
        name: dto.name ?? lodge.name,
        description: dto.description ?? lodge.description,
        roomType: dto.roomType ?? lodge.roomType,
        area: dto.area ?? lodge.area,
      },
      amenityNames,
      "Could not update the lodge search data. Please try again.",
    );
  }

  private async recalculateDistances(
    lodge: Lodge,
    dto: UpdateLodgeDto,
  ): Promise<LodgeDistances | undefined> {
    if (dto.latitude === undefined && dto.longitude === undefined) {
      return undefined;
    }

    const latitude = dto.latitude ?? lodge.latitude;
    const longitude = dto.longitude ?? lodge.longitude;

    if (
      latitude == null ||
      longitude == null ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw new BadRequestException(
        "Valid latitude and longitude are required to recalculate distances",
      );
    }

    return this.calculateDistances(latitude, longitude);
  }

  private async applyUpdate(
    lodgeId: number,
    ownerId: number,
    dto: UpdateLodgeDto,
    data: {
      amenityIds: number[] | undefined;
      embedding: number[] | undefined;
      distances: LodgeDistances | undefined;
    },
  ): Promise<Lodge> {
    const { amenityIds, embedding, distances } = data;
    const { amenityIds: _amenityIds, ...fields } = dto;

    try {
      return await this.dataSource.transaction(async (manager) => {
        const result = await manager.update(
          Lodge,
          { id: lodgeId, ownerId },
          {
            ...fields,
            ...(embedding && { embedding }),
            ...(distances && {
              distanceToCampusM: distances.distanceToCampusM,
              walkingDurationToCampusS: distances.walkingDurationToCampusS,
            }),
          },
        );

        if (!result.affected) {
          throw new ConflictException(
            "The lodge could not be updated. Refresh and try again.",
          );
        }

        if (amenityIds) {
          await manager.delete(LodgeAmenity, { lodgeId });
          await manager.insert(
            LodgeAmenity,
            amenityIds.map((amenityId) => ({ lodgeId, amenityId })),
          );
        }

        if (distances) {
          await manager.delete(LodgeFaculty, { lodgeId });
          await manager.insert(
            LodgeFaculty,
            this.toFacultyRows(lodgeId, distances),
          );
        }

        return manager.findOneByOrFail(Lodge, { id: lodgeId });
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      this.logError("Failed to update lodge", error);

      throw new InternalServerErrorException(
        "The lodge could not be updated. Please try again.",
      );
    }
  }

  private logError(message: string, error: unknown): void {
    this.logger.error(
      message,
      error instanceof Error ? error.stack : String(error),
    );
  }
}