import type { UserEntity } from '../../users/user.entity.js';

export type RegisteredUserDto = Pick<
    UserEntity,
    'id' | 'name' | 'email' | 'role' | 'isActive' | 'createdAt'
>;