
import {
  Body,
  Controller,
  Post,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { AuthService } from './auth.service';
import { RegisterRequestDto } from './dto/register.dto';
import { LoginRequestDto } from './dto/login.dto';
import {
  LoginResponseDto,
  RegisterResponseDto,
} from './dto/auth-response.dto';
import { Public } from './decorators/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterRequestDto,
  ): Promise<RegisterResponseDto> {
    const data = await this.authService.register(dto);

    return {
      success: true,
      message: 'Registration successful.',
      data: data.data,
    };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginRequestDto,
  ): Promise<LoginResponseDto> {
    const data = await this.authService.login(dto);

    return {
      success: true,
      message: 'Login successful.',
      data: data.data,
    };
  }
}
