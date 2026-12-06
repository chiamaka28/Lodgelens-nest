
import {
  LoginResponseDto,
  RegisterResponseDto,
} from '../dto/auth-response.dto';
import { User } from '../../users/entities/user.entity';

export class AuthMapper {
  static toRegisterResponseDto(
    user: User,
  ): RegisterResponseDto {
    return {
      success: true,
      message: 'Registration successful',
      data: {
        id: user.id,
        firstname: user.firstname,
        lastname: user.lastname,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    };
  }

  static toLoginResponseDto(
    user: User,
    accessToken: string,
    refreshToken: string,
  ): LoginResponseDto {
    return {
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          firstname: user.firstname,
          lastname: user.lastname,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      },
    };
  }
}
