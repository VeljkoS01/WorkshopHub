import {
    BadRequestException,
    ConflictException,
    Injectable
} from '@nestjs/common';

import bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service.js';

import type { RegisterDto } from './dto/register.dto.js';
import type { RegisteredUserDto } from './dto/registered-user.dto.js';

@Injectable()
export class AuthService {

    constructor(
        private readonly usersService: UsersService
    ) {}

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