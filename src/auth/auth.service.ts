import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { UserRole, UserStatus } from '../users/enums/user.enums';
import { RegisterRequestDto } from './dto/register.dto';
import { LoginRequestDto } from './dto/login.dto';
import {
  LoginResponseDto,
  RegisterResponseDto,
} from './dto/auth-response.dto';
import { AuthMapper } from './mappers/auth.mapper';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,

    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,

    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register({
    firstname,
    lastname,
    email,
    password,
    role,
  }: RegisterRequestDto): Promise<RegisterResponseDto> {
    const existingUser = await this.usersRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email is already in use');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const status =
      role === UserRole.LODGE_OWNER ? UserStatus.PENDING : UserStatus.APPROVED;

    const user = this.usersRepository.create({
      firstname,
      lastname,
      email,
      password: hashedPassword,
      role,
      status,
    });

    const savedUser = await this.usersRepository.save(user);
    return AuthMapper.toRegisterResponseDto(savedUser);
  }

  async login({ email, password }: LoginRequestDto): Promise<LoginResponseDto> {
    // Explicitly select 'password' because User entity has select: false on password
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      expiresIn: '45m',
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const tokenRecord = this.refreshTokenRepository.create({
      id: crypto.randomUUID(),
      token: refreshToken,
      userId: user.id,
      expiresAt,
    });

    await this.refreshTokenRepository.save(tokenRecord);

    return AuthMapper.toLoginResponseDto(user, accessToken, refreshToken);
  }

  async refreshToken(token: string): Promise<string> {
    try {
      const decoded = await this.jwtService.verifyAsync<{
        id: number;
        email: string;
        role: UserRole;
        status: UserStatus;
      }>(token, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });

      const storedToken = await this.refreshTokenRepository.findOne({
        where: {
          token,
          userId: decoded.id,
          expiresAt: MoreThan(new Date()),
        },
      });

      if (!storedToken) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      const payload = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        status: decoded.status,
      };

      return this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: '15m',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(token: string): Promise<void> {
    await this.refreshTokenRepository.delete({ token });
  }
}
