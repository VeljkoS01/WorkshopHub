import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    UnauthorizedException
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import type { EntityManager } from 'typeorm';

import { EnrollmentEntity } from './enrollment.entity.js';
import { WorkshopEntity } from '../workshops/workshop.entity.js';
import { UserEntity } from '../users/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';

import type {
    RegisteredUserDto
} from '../auth/dto/registered-user.dto.js';

import {
    assertCanManageWorkshop
} from '../workshops/workshop-access.js';

import {
    isPostgresError
} from '../database/utils/postgres-error.js';

@Injectable()
export class EnrollmentsService {

    constructor(
        private readonly dataSource: DataSource
    ) {}

    async join(
        workshopId: number,
        user: RegisteredUserDto
    ): Promise<EnrollmentEntity> {

        this.validateWorkshopId(workshopId);

        try {

            return await this.dataSource.transaction(
                'READ COMMITTED',
                async manager => {

                    const student = await this.lockActiveUser(
                        manager,
                        user.id
                    );

                    if (student.role !== UserRole.STUDENT) {
                        throw new ForbiddenException(
                            'Only students can enroll'
                        );
                    }

                    const workshop = await this.lockWorkshop(
                        manager,
                        workshopId
                    );

                    const existing = await manager.findOneBy(
                        EnrollmentEntity,
                        {
                            studentId: student.id,
                            workshopId
                        }
                    );

                    if (existing) {
                        throw new ConflictException(
                            'Already enrolled'
                        );
                    }

                    if (workshop.enrolled >= workshop.capacity) {
                        throw new ConflictException(
                            'Workshop is full'
                        );
                    }

                    const enrollment = manager.create(
                        EnrollmentEntity,
                        {
                            studentId: student.id,
                            workshopId
                        }
                    );

                    const savedEnrollment = await manager.save(
                        EnrollmentEntity,
                        enrollment
                    );

                    workshop.enrolled++;

                    await manager.save(
                        WorkshopEntity,
                        workshop
                    );

                    return savedEnrollment;
                }
            );

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23505',
                    'UQ_enrollments_student_workshop'
                )
            ) {
                throw new ConflictException(
                    'Already enrolled'
                );
            }

            throw error;
        }
    }

    async leave(
        workshopId: number,
        user: RegisteredUserDto
    ): Promise<void> {

        this.validateWorkshopId(workshopId);

        await this.dataSource.transaction(
            'READ COMMITTED',
            async manager => {

                const activeUser = await this.lockActiveUser(
                    manager,
                    user.id
                );

                const workshop = await this.lockWorkshop(
                    manager,
                    workshopId
                );

                const enrollment = await manager.findOneBy(
                    EnrollmentEntity,
                    {
                        studentId: activeUser.id,
                        workshopId
                    }
                );

                if (!enrollment) {
                    throw new NotFoundException(
                        'Enrollment not found'
                    );
                }

                if (workshop.enrolled <= 0) {
                    throw new InternalServerErrorException(
                        'Enrollment counter is inconsistent'
                    );
                }

                await manager.delete(
                    EnrollmentEntity,
                    enrollment.id
                );

                workshop.enrolled--;

                await manager.save(
                    WorkshopEntity,
                    workshop
                );
            }
        );
    }

    async findAllByWorkshop(
        workshopId: number,
        user: RegisteredUserDto
    ) {

        this.validateWorkshopId(workshopId);

        const workshop = await this.dataSource
            .getRepository(WorkshopEntity)
            .findOneBy({
                id: workshopId
            });

        if (!workshop) {
            throw new NotFoundException(
                `Workshop with id ${workshopId} not found`
            );
        }

        assertCanManageWorkshop(workshop, user);

        const enrollments = await this.dataSource
            .getRepository(EnrollmentEntity)
            .find({
                where: { workshopId },
                relations: {
                    student: true
                },
                order: {
                    id: 'ASC'
                }
            });

        return enrollments.map(enrollment => ({
            id: enrollment.id,
            workshopId: enrollment.workshopId,
            studentId: enrollment.studentId,
            studentName: enrollment.student.name,
            createdAt: enrollment.createdAt
        }));
    }

    async findMyEnrollments(
        user: RegisteredUserDto
    ) {

        const enrollments = await this.dataSource
            .getRepository(EnrollmentEntity)
            .find({
                where: {
                    studentId: user.id
                },
                relations: {
                    workshop: true
                },
                order: {
                    id: 'DESC'
                }
            });

        return enrollments.map(enrollment => ({
            id: enrollment.id,
            workshopId: enrollment.workshopId,
            createdAt: enrollment.createdAt,

            workshop: {
                id: enrollment.workshop.id,
                title: enrollment.workshop.title,
                capacity: enrollment.workshop.capacity,
                enrolled: enrollment.workshop.enrolled,
                description: enrollment.workshop.description,
                categoryId: enrollment.workshop.categoryId
            }
        }));
    }

    private validateWorkshopId(workshopId: number): void {

        if (
            !Number.isInteger(workshopId) ||
            workshopId <= 0 ||
            workshopId > 2147483647
        ) {
            throw new BadRequestException(
                'Invalid workshop id'
            );
        }
    }

    private async lockActiveUser(
        manager: EntityManager,
        userId: number
    ): Promise<UserEntity> {

        const user = await manager.findOne(
            UserEntity,
            {
                where: { id: userId },
                lock: { mode: 'pessimistic_write' }
            }
        );

        if (!user || !user.isActive) {
            throw new UnauthorizedException();
        }

        return user;
    }

    private async lockWorkshop(
        manager: EntityManager,
        workshopId: number
    ): Promise<WorkshopEntity> {

        const workshop = await manager.findOne(
            WorkshopEntity,
            {
                where: { id: workshopId },
                lock: { mode: 'pessimistic_write' }
            }
        );

        if (!workshop) {
            throw new NotFoundException(
                `Workshop with id ${workshopId} not found`
            );
        }

        return workshop;
    }
}