import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { LodgeFaculty } from './lodge-faculty.entity';

@Entity('Faculty')
export class Faculty {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @OneToMany(() => LodgeFaculty, (lodgeFaculty) => lodgeFaculty.faculty)
  lodges: LodgeFaculty[];
}
