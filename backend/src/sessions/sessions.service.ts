import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
    DataSource,
    LessThan,
    MoreThan,
    Not
} from 'typeorm';

import type {
    EntityManager,
    FindOptionsWhere,
    Repository
} from 'typeorm';

import { SessionEntity } from './session.entity.js';
import { WorkshopEntity } from '../workshops/workshop.entity.js';

import type { CreateSessionDto } from './dto/create-session.dto.js';
import type { UpdateSessionDto } from './dto/update-session.dto.js';

import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';

import { assertCanManageWorkshop } from '../workshops/workshop-access.js';

@Injectable()
export class SessionsService {

    constructor(
        @InjectRepository(SessionEntity)
        private readonly sessionsRepository: Repository<SessionEntity>,
        private readonly dataSource: DataSource
    ) {}

    async findAll(workshopId: number): Promise<SessionEntity[]> {

        const workshop = await this.dataSource
            .getRepository(WorkshopEntity)
            .findOneBy({ id: workshopId });

        if (!workshop) {
            throw new NotFoundException(
                `Workshop with id ${workshopId} not found`
            );
        }

        return this.sessionsRepository.find({
            where: { workshopId },
            order: { startsAt: 'ASC' }
        });
    }

    async findOne(workshopId: number, id: number): Promise<SessionEntity> {
        const session = await this.sessionsRepository.findOne({
            where: { id, workshopId }
        });

        if (!session) {
            throw new NotFoundException(
                `Session with id ${id} not found`
            );
        }

        return session;
    }

    async create(
        workshopId: number,
        dto: CreateSessionDto,
        user: RegisteredUserDto
    ): Promise<SessionEntity> {

        const startsAt = new Date(dto.startsAt);
        const endsAt = new Date(dto.endsAt);

        this.assertValidTimeRange(startsAt, endsAt);

        return this.dataSource.transaction(
            'READ COMMITTED',
            async manager => {

                await this.lockManageableWorkshop(
                    manager,
                    workshopId,
                    user
                );

                const repository =
                    manager.getRepository(SessionEntity);

                await this.assertNoOverlap(
                    repository,
                    workshopId,
                    startsAt,
                    endsAt
                );

                const session = repository.create({
                    title: dto.title,
                    workshopId,
                    startsAt,
                    endsAt
                });

                return repository.save(session);
            }
        );
    }

    async update(
        workshopId: number,
        id: number,
        dto: UpdateSessionDto,
        user: RegisteredUserDto
    ): Promise<SessionEntity> {

        if (
            dto.title === undefined &&
            dto.startsAt === undefined &&
            dto.endsAt === undefined
        ) {
            throw new BadRequestException(
                'At least one session property must be provided'
            );
        }

        return this.dataSource.transaction(
            'READ COMMITTED',
            async manager => {

                await this.lockManageableWorkshop(
                    manager,
                    workshopId,
                    user
                );

                const repository =
                    manager.getRepository(SessionEntity);

                const session = await repository.findOneBy({
                    id,
                    workshopId
                });

                if (!session) {
                    throw new NotFoundException(
                        `Session with id ${id} not found`
                    );
                }

                const startsAt =
                    dto.startsAt !== undefined
                        ? new Date(dto.startsAt)
                        : session.startsAt;

                const endsAt =
                    dto.endsAt !== undefined
                        ? new Date(dto.endsAt)
                        : session.endsAt;

                this.assertValidTimeRange(startsAt, endsAt);

                await this.assertNoOverlap(
                    repository,
                    workshopId,
                    startsAt,
                    endsAt,
                    id
                );

                session.title = dto.title ?? session.title;
                session.startsAt = startsAt;
                session.endsAt = endsAt;

                return repository.save(session);
            }
        );
    }

    async remove(
        workshopId: number,
        id: number,
        user: RegisteredUserDto
    ): Promise<void> {

        return this.dataSource.transaction(
            'READ COMMITTED',
            async manager => {

                await this.lockManageableWorkshop(
                    manager,
                    workshopId,
                    user
                );

                const repository =
                    manager.getRepository(SessionEntity);

                const result = await repository.delete({
                    id,
                    workshopId
                });

                if (!result.affected) {
                    throw new NotFoundException(
                        `Session with id ${id} not found`
                    );
                }
            }
        );
    }

    private assertValidTimeRange(
        startsAt: Date,
        endsAt: Date
    ): void {

        if (
            Number.isNaN(startsAt.getTime()) ||
            Number.isNaN(endsAt.getTime()) ||
            startsAt.getTime() >= endsAt.getTime()
        ) {
            throw new BadRequestException(
                'Session end must be after session start'
            );
        }
    }

    private async lockManageableWorkshop(
        manager: EntityManager,
        workshopId: number,
        user: RegisteredUserDto
    ): Promise<void> {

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

        assertCanManageWorkshop(workshop, user);
    }

    private async assertNoOverlap(
        repository: Repository<SessionEntity>,
        workshopId: number,
        startsAt: Date,
        endsAt: Date,
        excludedSessionId?: number
    ): Promise<void> {

        const where: FindOptionsWhere<SessionEntity> = {
            workshopId,
            startsAt: LessThan(endsAt),
            endsAt: MoreThan(startsAt)
        };

        if (excludedSessionId !== undefined) {
            where.id = Not(excludedSessionId);
        }

        const overlappingSession =
            await repository.findOneBy(where);

        if (overlappingSession) {
            throw new ConflictException(
                'Session overlaps with an existing session'
            );
        }
    }


}