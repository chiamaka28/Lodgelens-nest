
import { UserRole, UserStatus } from '../../users/enums/user.enums';

export interface UserResponseDto {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface RegisterResponseDto {
  success: boolean;
  message: string;
  data: UserResponseDto;
}

export interface LoginResponseDto {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    user: UserResponseDto;
  };
}
