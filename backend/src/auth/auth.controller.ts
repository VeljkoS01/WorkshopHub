import { Body, Controller, HttpCode, HttpStatus, Post, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import type { RegisteredUserDto } from './dto/registered-user.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { LoginResponseDto } from './dto/login-response.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';

@Controller('auth')
export class AuthController {

    constructor(
        private readonly authService: AuthService
    ) {}

    @Post('register')
    register(
        @Body() dto: RegisterDto
    ): Promise<RegisteredUserDto> {
        return this.authService.register(dto);
    }

    @HttpCode(HttpStatus.OK)
    @Post('login')
    login(
        @Body() dto: LoginDto
    ): Promise<LoginResponseDto> {
        return this.authService.login(dto);
    }

    @UseGuards(JwtAuthGuard)
    @Get('me')
    getMe(
        @CurrentUser() user: RegisteredUserDto
    ): RegisteredUserDto {
        return user;
    }
}