import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { UserRole } from '../../users/enums/user.enums';

export class LoginRequestDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsOptional()
  @IsEnum([UserRole.STUDENT, UserRole.LODGE_OWNER], {
    message: 'selectedPortal must be either STUDENT or LODGE_OWNER',
  })
  selectedPortal?: UserRole.STUDENT | UserRole.LODGE_OWNER;
}
