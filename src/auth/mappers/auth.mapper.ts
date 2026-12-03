import { User } from '../../users/entities/user.entity';
import { LoginResponseDto, RegisterResponseDto } from '../dto/auth-response.dto';

export class AuthMapper {
  static toRegisterResponseDto(user: User): RegisterResponseDto {
    return {
      id: user.id,
      firstname: user.firstname,
      lastname: user.lastname,
      email: user.email,
      role: user.role,
      status: user.status,
    };
  }

  static toLoginResponseDto(
    user: User,
    accessToken: string,
    refreshToken: string,
  ): LoginResponseDto {
    return {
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
    };
  }
}
