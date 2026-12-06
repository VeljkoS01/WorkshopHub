import {
    ConflictException,
    Injectable
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import { UserEntity } from './user.entity.js';
import { UserRole } from './user-role.enum.js';

import { isPostgresError } from '../database/utils/postgres-error.js';

const USER_EMAIL_CONSTRAINT = 'UQ_97672ac88f789774dd47f7c8be3';

@Injectable()
export class UsersService {

    constructor(
        @InjectRepository(UserEntity)
        private readonly usersRepository: Repository<UserEntity>
    ) {}

    findByEmail(email: string): Promise<UserEntity | null> {

        return this.usersRepository.findOneBy({ email });
    }

    findByEmailWithPassword(email: string): Promise<UserEntity | null> {

        return this.usersRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .where('user.email = :email', { email })
            .getOne();
    }

    findById(id: number): Promise<UserEntity | null> {

        return this.usersRepository.findOneBy({ id });
    }

    async create(
        name: string,
        email: string,
        passwordHash: string
    ): Promise<UserEntity> {

        const user = this.usersRepository.create({
            name,
            email,
            passwordHash,
            role: UserRole.STUDENT,
            isActive: true
        });

        try {

            return await this.usersRepository.save(user);

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23505',
                    USER_EMAIL_CONSTRAINT
                )
            ) {
                throw new ConflictException(
                    'Email is already registered'
                );
            }

            throw error;
        }
    }
}