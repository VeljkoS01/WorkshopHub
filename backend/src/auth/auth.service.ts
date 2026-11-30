import {
    BadRequestException,
    ConflictException,
    Injectable,
    UnauthorizedException
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { OnModuleInit } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { LoginDto } from './dto/login.dto.js';
import { UsersService } from '../users/users.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { RegisteredUserDto } from './dto/registered-user.dto.js';
import { toPublicUser } from './public-user.mapper.js';
import { JwtService } from '@nestjs/jwt';
import type { LoginResponseDto } from './dto/login-response.dto.js';

@Injectable()
export class AuthService implements OnModuleInit {

    private dummyPasswordHash!: string;

    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService
    ) {}

    async onModuleInit(): Promise<void> {
        this.dummyPasswordHash = await bcrypt.hash(
            randomBytes(32).toString('hex'),
            12
        );
    }

    async register(dto: RegisterDto): Promise<RegisteredUserDto> {

        if (Buffer.byteLength(dto.password, 'utf8') > 72) {
            throw new BadRequestException(
                'Password must not exceed 72 bytes'
            );
        }

        const existingUser = await this.usersService.findByEmail(dto.email);

        if (existingUser) {
            throw new ConflictException(
                'Email is already registered'
            );
        }

        const passwordHash = await bcrypt.hash(dto.password, 12);

        const user = await this.usersService.create(
            dto.name,
            dto.email,
            passwordHash
        );

        return toPublicUser(user);
    }

    async login(dto: LoginDto): Promise<LoginResponseDto> {

        if (Buffer.byteLength(dto.password, 'utf8') > 72) {
            throw new BadRequestException(
                'Password must not exceed 72 bytes'
            );
        }

        const user = await this.usersService
            .findByEmailWithPassword(dto.email);

        const passwordHash =
            user?.passwordHash ?? this.dummyPasswordHash;

        const isPasswordValid = await bcrypt.compare(
            dto.password,
            passwordHash
        );

        if (!user || !isPasswordValid || !user.isActive) {
            throw new UnauthorizedException(
                'Invalid credentials'
            );
        }

        const accessToken = await this.jwtService.signAsync({
            sub: user.id
        });

        return {
            accessToken,
            user: toPublicUser(user)
        };
    }
    
}