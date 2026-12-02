import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Lodge } from '../../lodges/entities/lodge.entity';
import { User } from '../../users/entities/user.entity';

@Entity('Review') 
@Unique(['lodgeId', 'studentId'])
@Index(['lodgeId'])
@Index(['studentId'])
export class Review {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  rating: number;

  @Column({ nullable: true })
  body?: string;

  @Column()
  authorName: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column()
  lodgeId: number;

  @ManyToOne(() => Lodge, (lodge) => lodge.reviews)
  @JoinColumn({ name: 'lodgeId' })
  lodge: Lodge;

  @Column()
  studentId: number;

  @ManyToOne(() => User, (user) => user.reviews)
  @JoinColumn({ name: 'studentId' })
  student: User;
}
