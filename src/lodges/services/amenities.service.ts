import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {  Repository } from "typeorm";
import { CreateAmenityDto, UpdateAmenityDto } from "../dto/amenity.dto";
import { hasPgCode } from "../../common/utils/pg-errors";
import { Amenity } from "../entities/amenity.entity";
import { LodgeAmenity } from "../entities/lodge-amentity.entity";

const DUPLICATE_NAME_MESSAGE = "An amenity with this name already exists";
const IN_USE_MESSAGE =
  "This amenity is assigned to one or more lodges and cannot be deleted";



@Injectable()
export class AmenitiesService {
  constructor(
    @InjectRepository(Amenity)
    private readonly amenityRepository: Repository<Amenity>,
    @InjectRepository(LodgeAmenity)
    private readonly lodgeAmenityRepository: Repository<LodgeAmenity>,
  ) {}

  getAllAmenities(): Promise<Amenity[]> {
    return this.amenityRepository.find({ order: { name: "ASC" } });
  }

  async createAmenity(dto: CreateAmenityDto): Promise<Amenity> {
    await this.assertNameAvailable(dto.name);

    try {
      return await this.amenityRepository.save(
        this.amenityRepository.create({ name: dto.name, icon: dto.icon ?? "" }),
      );
    } catch (error) {
      // Two simultaneous requests can both pass the check above.
      if (hasPgCode(error, "23505")) {
        throw new ConflictException(DUPLICATE_NAME_MESSAGE);
      }

      throw error;
    }
  }

  async updateAmenity(
    amenityId: number,
    dto: UpdateAmenityDto,
  ): Promise<Amenity> {
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    ) as UpdateAmenityDto;

    if (Object.keys(changes).length === 0) {
      throw new BadRequestException("Provide at least one field to update");
    }

    const amenity = await this.amenityRepository.findOneBy({ id: amenityId });

    if (!amenity) {
      throw new NotFoundException("Amenity not found");
    }

    if (changes.name !== undefined && changes.name !== amenity.name) {
      await this.assertNameAvailable(changes.name);
    }

    try {
      await this.amenityRepository.update({ id: amenityId }, changes);
    } catch (error) {
      if (hasPgCode(error, "23505")) {
        throw new ConflictException(DUPLICATE_NAME_MESSAGE);
      }

      throw error;
    }

    return this.amenityRepository.findOneByOrFail({ id: amenityId });
  }

  async deleteAmenity(amenityId: number): Promise<void> {
    const exists = await this.amenityRepository.existsBy({ id: amenityId });

    if (!exists) {
      throw new NotFoundException("Amenity not found");
    }

    const inUse = await this.lodgeAmenityRepository.existsBy({ amenityId });

    if (inUse) {
      throw new ConflictException(IN_USE_MESSAGE);
    }

    try {
      await this.amenityRepository.delete({ id: amenityId });
    } catch (error) {
      if (hasPgCode(error, "23503")) {
        throw new ConflictException(IN_USE_MESSAGE);
      }

      throw error;
    }
  }

  private async assertNameAvailable(name: string): Promise<void> {
    const taken = await this.amenityRepository.existsBy({ name });

    if (taken) {
      throw new ConflictException(DUPLICATE_NAME_MESSAGE);
    }
  }
}