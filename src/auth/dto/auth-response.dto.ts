import { UserRole, UserStatus } from '../../users/enums/user.enums';

export interface UserResponseDto {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export type RegisterResponseDto = UserResponseDto;

export interface LoginResponseDto {
  accessToken: string;
  refreshToken: string;
  user: UserResponseDto;
}
