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
import type { UserEntity } from '../users/user.entity.js';

import { UsersService } from '../users/users.service.js';

import type { RegisterDto } from './dto/register.dto.js';
import type { RegisteredUserDto } from './dto/registered-user.dto.js';

@Injectable()
export class AuthService implements OnModuleInit {

    private dummyPasswordHash!: string;

    constructor(private readonly usersService: UsersService) {}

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

        return this.toPublicUser(user);
    }

    async login(dto: LoginDto): Promise<RegisteredUserDto> {

        if (Buffer.byteLength(dto.password, 'utf8') > 72) {
            throw new BadRequestException(
                'Password must not exceed 72 bytes'
            );
        }

        const user = await this.usersService.findByEmailWithPassword(dto.email);

        const passwordHash = user?.passwordHash ?? this.dummyPasswordHash;

        const isPasswordValid = await bcrypt.compare(
            dto.password,
            passwordHash
        );

        if (!user || !isPasswordValid || !user.isActive) {
            throw new UnauthorizedException(
                'Invalid credentials'
            );
        }

        return this.toPublicUser(user);
    }

    private toPublicUser(user: UserEntity): RegisteredUserDto {
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
            createdAt: user.createdAt
        };
    }
}