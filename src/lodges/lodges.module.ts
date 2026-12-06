import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LodgesController } from './lodges.controller';
import { Lodge } from './entities/lodge.entity';
import { LodgeService } from './services/lodge.service';
import { Amenity } from './entities/amenity.entity';
import { Faculty } from './entities/faculty.entity';
import { EmbeddingService } from '../common/services/embedding.service';
import { LodgeSearchService } from './services/lodge-search.service';
import { LodgeTopService } from './services/lodge-top.service';
import { LocationService } from './services/location.service';
import { User } from '../users/entities/user.entity';
import { Notification } from '../notification/entities/notification.entity';
import { Review } from '../reviews/entities/review.entity';
import { LodgeAmenity } from './entities/lodge-amentity.entity';
import { LodgeFaculty } from './entities/lodge-faculty.entity';
import { AmenitiesController } from './amenities.controller';
import { AmenitiesService } from './services/amenities.service';
import { AdminLodgesController } from './admin-lodges.controller';
import { OwnerLodgesController } from './owner-lodges.controller';
import { AdminLodgesService } from './services/admin-lodges.service';
import { OwnerLodgesService } from './services/owner-lodges.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Lodge,
      Amenity,
      Faculty,
      Review,
      LodgeAmenity,
      LodgeFaculty,
      User,
      Notification,
    ]),
    
  ],
  controllers: [LodgesController, AmenitiesController, AdminLodgesController, OwnerLodgesController],
  providers: [
    LodgeService,
    AmenitiesService,
    AdminLodgesService,
    OwnerLodgesService,
    LodgeSearchService,
    LodgeTopService,
    LocationService,
    EmbeddingService,
  ],
  exports: [LodgeService],
})
export class LodgesModule {}