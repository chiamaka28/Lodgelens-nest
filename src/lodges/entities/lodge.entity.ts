import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { RoomType, LodgeStatus } from '../enums/lodge.enum';
import { User } from '../../users/entities/user.entity';
import { LodgeAmenity } from './lodge-amentity.entity';
import { LodgeFaculty } from './lodge-faculty.entity';
import { Review } from '../../reviews/entities/review.entity';
import { Notification } from '../../notification/entities/notification.entity';



@Entity('lodge')
@Index(['ownerId'])
@Index(['status'])
@Index(['area'])
export class Lodge {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column({
    type: 'enum',
    enum: RoomType,
    enumName: 'RoomType',
    default: RoomType.SELF_CONTAIN,
  })
  roomType: RoomType;

@Column({ name: "available_rooms", type: "int" })
availableRooms: number;

  @Column({ type: 'text', array: true })
  images: string[];

  @Column()
  rentPerYear: number;

  @Column()
  roomCount: number;

  @Column({
    type: 'enum',
    enum: LodgeStatus,
    enumName: 'LodgeStatus',
    default: LodgeStatus.PENDING,
  })
  status: LodgeStatus;

  // pgvector column (1024 dimensions) - select: false prevents heavy payloads on normal queries
  @Column({ type: 'vector' as any, nullable: true, select: false })
  embedding?: string | number[];

  @CreateDateColumn({ name: "createdAt" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updatedAt" })
  updatedAt: Date;

  @Column()
  area: string;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  @Column({ nullable: true })
  distanceToCampusM?: number;

  @Column({ nullable: true })
  walkingDurationToCampusS?: number;


  @Column()
  ownerId: number;

  @ManyToOne(() => User, (user) => user.lodges)
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @OneToMany(() => LodgeAmenity, (amenity) => amenity.lodge)
  amenities: LodgeAmenity[];

  @OneToMany(() => LodgeFaculty, (faculty) => faculty.lodge)
  faculties: LodgeFaculty[];

  @OneToMany(() => Review, (review) => review.lodge)
  reviews: Review[];

  @OneToMany(() => Notification, (notification) => notification.lodge)
  notifications: Notification[];

  @Column({ type: 'double precision', default: 0 })
  ratingAvg: number;

  @Column({ default: 0 })
  ratingCount: number;

  @Column()
  contactName: string;

  @Column()
  contactPhone: string;

  @Column({ nullable: true })
  contactEmail?: string;
}
