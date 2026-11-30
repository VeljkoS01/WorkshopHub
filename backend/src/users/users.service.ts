import {
    ConflictException,
    Injectable
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import type { Repository } from 'typeorm';

import { UserEntity } from './user.entity.js';
import { UserRole } from './user-role.enum.js';

@Injectable()
export class UsersService {

    constructor(
        @InjectRepository(UserEntity)
        private readonly usersRepository: Repository<UserEntity>
    ) {}

    findById(id: number): Promise<UserEntity | null> {
        return this.usersRepository.findOneBy({ id });
    }
    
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

            if (error instanceof QueryFailedError) {
                const driverError = error.driverError as {
                    code?: string;
                    constraint?: string;
                };

                if (
                    driverError.code === '23505' &&
                    driverError.constraint === 'UQ_97672ac88f789774dd47f7c8be3'
                ) {
                    throw new ConflictException(
                        'Email is already registered'
                    );
                }
            }

            throw error;
        }
    }
}