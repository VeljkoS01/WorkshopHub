import type { UserEntity } from '../users/user.entity.js';
import type { RegisteredUserDto } from './dto/registered-user.dto.js';

export function toPublicUser(user: UserEntity): RegisteredUserDto {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
    };
}