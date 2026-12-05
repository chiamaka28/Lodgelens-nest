import {
  Injectable,
  BadRequestException,
  BadGatewayException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import { Lodge } from '../entities/lodge.entity';
import { LodgeStatus } from '../enums/lodge.enum';
import { LodgeMapper } from '../mappers/lodge.mapper';
import { Amenity } from '../entities/amenity.entity';
import { LodgeAmenity } from '../entities/lodge-amentity.entity';
import { CreateLodgeDto } from '../dto/lodge.dto';
import { EmbeddingService } from '../../common/services/embedding.service';
import { buildLodgeText } from '../utils/lodge.utils';
import { LodgeSearchService } from './lodge-search.service';

@Injectable()
export class LodgeService {
  private readonly logger = new Logger(LodgeService.name);

  constructor(
    @InjectRepository(Lodge)
    private readonly lodgesRepository: Repository<Lodge>,

    @InjectRepository(Amenity)
    private readonly amenitiesRepository: Repository<Amenity>,

    @InjectRepository(LodgeAmenity)
    // private readonly lodgeAmenitiesRepository: Repository<LodgeAmenity>,

    private readonly embeddingService: EmbeddingService,
    private readonly lodgeSearchService: LodgeSearchService,

    private readonly dataSource: DataSource,
  ) {}

  async createLodge(ownerId: number, dto: CreateLodgeDto) {
    if (dto.availableRooms > dto.roomCount) {
      throw new BadRequestException('Available rooms cannot exceed total rooms');
    }

    const uniqueAmenityIds = [...new Set(dto.amenityIds)];

    const foundAmenities = uniqueAmenityIds.length
      ? await this.amenitiesRepository.findBy({ id: In(uniqueAmenityIds) })
      : [];

    if (foundAmenities.length !== uniqueAmenityIds.length) {
      throw new BadRequestException('One or more amenities are invalid');
    }

    const amenityNames = foundAmenities.map((a) => a.name);

    let embedding: number[];
    try {
      const text = buildLodgeText(dto, amenityNames);
      embedding = await this.embeddingService.embed(text, 'document');
    } catch (error) {
      this.logger.error('Lodge embedding failed:', error);
      throw new BadGatewayException(
        'Could not create the lodge right now, please try again',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const lodge = manager.create(Lodge, {
        name: dto.name,
        description: dto.description,
        roomType: dto.roomType,
        available_rooms: dto.availableRooms, 
        images: dto.images,
        rentPerYear: dto.rentPerYear,
        roomCount: dto.roomCount,
        area: dto.area,
        latitude: dto.latitude,
        longitude: dto.longitude,
        contactName: dto.contactName,
        contactPhone: dto.contactPhone,
        contactEmail: dto.contactEmail,
        ownerId,
        embedding,
      });

      const savedLodge = await manager.save(Lodge, lodge);

      if (uniqueAmenityIds.length > 0) {
        const lodgeAmenities = uniqueAmenityIds.map((amenityId) =>
          manager.create(LodgeAmenity, {
            lodgeId: savedLodge.id,
            amenityId,
          }),
        );
        await manager.save(LodgeAmenity, lodgeAmenities);
      }

      return savedLodge;
    });
  }



async getLodges(query?: string) {
  if (query?.trim()) {
    return this.lodgeSearchService.searchLodges(query);
  }

  const lodges = await this.lodgesRepository.find({
    where: { status: LodgeStatus.APPROVED },
    relations: {
      amenities: {
        amenity: true,
      },
    },
    order: {
      createdAt: 'DESC',
    },
  });

  return {
    lodges: lodges.map((lodge) => LodgeMapper.toPublicLodgeResponse(lodge)),
    notice: null,
  };
}

}
