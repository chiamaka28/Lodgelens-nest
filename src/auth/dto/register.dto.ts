import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../users/enums/user.enums';

export class RegisterRequestDto {
  @IsString()
  @IsNotEmpty()
  firstname: string;

  @IsString()
  @IsNotEmpty()
  lastname: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum([UserRole.STUDENT, UserRole.LODGE_OWNER], {
    message: 'role must be either STUDENT or LODGE_OWNER',
  })
  role: UserRole.STUDENT | UserRole.LODGE_OWNER;
}
