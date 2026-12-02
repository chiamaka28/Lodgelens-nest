import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { UserRole, UserStatus } from '../enums/user.enums';
import { RefreshToken } from '../../auth/entities/refresh-token.entity';
import { Lodge } from '../../lodges/entities/lodge.entity';
import { Review } from '../../reviews/entities/review.entity';
import { Notification } from '../../notification/entities/notification.entity';

@Entity('user') 
export class User {
  @PrimaryGeneratedColumn() 
  id: number;

  @Column({ unique: true })
  email: string;

  @Column()
  firstname: string;

  @Column()
  lastname: string;

  @Column({ select: false }) 
  password: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    enumName: 'Roles', 
    default: UserRole.STUDENT,
  })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: UserStatus,
    enumName: 'Status', 
    default: UserStatus.PENDING,
  })
  status: UserStatus;

  @OneToMany(() => RefreshToken, (refreshToken) => refreshToken.user)
  refreshTokens: RefreshToken[];

  @OneToMany(() => Lodge, (lodge) => lodge.owner)
  lodges: Lodge[];

  @OneToMany(() => Review, (review) => review.student)
  reviews: Review[];

  @OneToMany(() => Notification, (notification) => notification.user)
  notifications: Notification[];
}
