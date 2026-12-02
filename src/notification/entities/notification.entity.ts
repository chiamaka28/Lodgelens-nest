import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { NotificationType } from '../enums/notification.enums';
import { User } from '../../users/entities/user.entity';
import { Lodge } from '../../lodges/entities/lodge.entity';

@Entity('Notification') 
@Index(['userId', 'isRead'])
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: NotificationType,
    enumName: 'NotificationType',
  })
  type: NotificationType;

  @Column()
  message: string;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn()
  createdAt: Date;


  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.notifications)
  @JoinColumn({ name: 'userId' })
  user: User;


  @Column({ nullable: true })
  lodgeId?: number;

  @ManyToOne(() => Lodge, (lodge) => lodge.notifications, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'lodgeId' })
  lodge?: Lodge;
}
