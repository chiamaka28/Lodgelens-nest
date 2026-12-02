import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { LodgeAmenity } from './lodge-amentity.entity';

@Entity('Amenity')
export class Amenity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column()
  icon: string;

  @OneToMany(() => LodgeAmenity, (lodgeAmenity) => lodgeAmenity.amenity)
  lodges: LodgeAmenity[];
}
