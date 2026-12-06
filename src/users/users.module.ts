import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lodge } from '../lodges/entities/lodge.entity';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';
import { User } from './entities/user.entity';
import { OwnerProfileController } from './owner-profile.controller';
import { OwnerProfileService } from './owner-profile.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Lodge])],
  controllers: [AdminUsersController, OwnerProfileController],
  providers: [AdminUsersService, OwnerProfileService],
  exports: [TypeOrmModule],
})
export class UsersModule {}