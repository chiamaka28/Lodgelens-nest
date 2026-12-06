import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Lodge } from "../entities/lodge.entity";
import { LodgeStatus } from "../enums/lodge.enum";

@Injectable()
export class OwnerLodgesService {
  constructor(
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
  ) {}

  async getOverview(ownerId: number) {
    const lodges = await this.lodgeRepository.find({
      where: { ownerId },
      select: {
        id: true,
        name: true,
        area: true,
        roomType: true,
        rentPerYear: true,
        availableRooms: true,
        ratingAvg: true,
        ratingCount: true,
        status: true,
        updatedAt: true,
      },
      order: { updatedAt: "DESC" },
    });

    return {
      metrics: {
        activeListings: lodges.filter(
          (lodge) => lodge.status === LodgeStatus.APPROVED,
        ).length,
        totalListings: lodges.length,
        availableRooms: lodges.reduce(
          (total, lodge) => total + lodge.availableRooms,
          0,
        ),
        totalReviews: lodges.reduce(
          (total, lodge) => total + lodge.ratingCount,
          0,
        ),
        needsUpdate: lodges.filter(
          (lodge) =>
            lodge.status === LodgeStatus.SUSPENDED ||
            lodge.status === LodgeStatus.REJECTED,
        ).length,
      },
      listings: lodges.map((lodge) => ({
        id: lodge.id,
        name: lodge.name,
        area: lodge.area,
        type: lodge.roomType,
        price: lodge.rentPerYear,
        availableRooms: lodge.availableRooms,
        rating: lodge.ratingAvg,
        status: lodge.status,
        updatedAt: lodge.updatedAt,
      })),
    };
  }
}