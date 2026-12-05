import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LodgesController } from './lodges.controller';
import { Lodge } from './entities/lodge.entity';
import { LodgeService } from './services/lodge.service';
import { Amenity } from './entities/amenity.entity';
import { LodgeAmenity } from './entities/lodge-amentity.entity';
import { LodgeFaculty } from './entities/lodge-faculty.entity';
import { Faculty } from './entities/faculty.entity';
import { EmbeddingService } from '../common/services/embedding.service';
import { LodgeSearchService } from './services/lodge-search.service';
import { LodgeTopService } from './services/lodge-top.service';
import { LocationService } from './services/location.service';


@Module({
  imports: [TypeOrmModule.forFeature([Lodge, Amenity, LodgeAmenity, Faculty, LodgeFaculty])],
  providers: [LodgeService, EmbeddingService, LodgeSearchService, LodgeTopService, LocationService],
  controllers: [LodgesController, EmbeddingService, LodgeSearchService, LodgeTopService, LocationService]
})
export class LodgesModule {}
