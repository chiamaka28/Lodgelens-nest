import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Lodge } from './lodge.entity';
import { Faculty } from './faculty.entity';

@Entity('LodgeFaculty')
export class LodgeFaculty {
  @PrimaryColumn()
  lodgeId: number;

  @PrimaryColumn()
  facultyId: number;

  @Column()
  distanceM: number;

  @Column()
  walkingDurationS: number;

  @ManyToOne(() => Lodge, (lodge) => lodge.faculties)
  @JoinColumn({ name: 'lodgeId' })
  lodge: Lodge;

  @ManyToOne(() => Faculty, (faculty) => faculty.lodges)
  @JoinColumn({ name: 'facultyId' })
  faculty: Faculty;
}
