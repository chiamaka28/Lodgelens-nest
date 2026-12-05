import { InternalServerErrorException } from '@nestjs/common';
import { Lodge } from '../entities/lodge.entity';

export class LodgeMapper {
  static toPublicLodgeResponse(lodge: Lodge) {
    const { ownerId, embedding, amenities = [], ...safeLodge } = lodge;

    return {
      ...safeLodge,
      amenities: amenities.map((item) => {
        if (!item.amenity) {
          throw new InternalServerErrorException(
            `Amenity relation missing for amenity ID ${item.amenityId}`,
          );
        }

        return {
          id: item.amenity.id,
          name: item.amenity.name,
          icon: item.amenity.icon,
        };
      }),
    };
  }
}
