import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LodgesService } from './lodges.service';
import { LodgesController } from './lodges.controller';
import { Lodge } from './entities/lodge.entity';
import { Amenity } from './entities/amenity.entity';
import { LodgeAmenity } from './entities/lodge-amentity.entity';
import { LodgeFaculty } from './entities/lodge-faculty.entity';
import { Faculty } from './entities/faculty.entity';


@Module({
  imports: [TypeOrmModule.forFeature([Lodge, Amenity, LodgeAmenity, Faculty, LodgeFaculty])],
  providers: [LodgesService],
  controllers: [LodgesController]
})
export class LodgesModule {}
