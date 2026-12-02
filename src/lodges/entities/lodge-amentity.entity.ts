import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Lodge } from './lodge.entity';
import { Amenity } from './amenity.entity';

@Entity('LodgeAmenity')
export class LodgeAmenity {
  @PrimaryColumn()
  lodgeId: number;

  @PrimaryColumn()
  amenityId: number;

  @ManyToOne(() => Lodge, (lodge) => lodge.amenities)
  @JoinColumn({ name: 'lodgeId' })
  lodge: Lodge;

  @ManyToOne(() => Amenity, (amenity) => amenity.lodges)
  @JoinColumn({ name: 'amenityId' })
  amenity: Amenity;
}
