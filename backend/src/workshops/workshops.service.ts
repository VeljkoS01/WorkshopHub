import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import type { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';
import { WorkshopEntity } from './workshop.entity.js';
import { CategoryEntity } from '../categories/category.entity.js';
import { UserEntity } from '../users/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { DataSource } from 'typeorm';
import { assertCanManageWorkshop } from './workshop-access.js';
import type { QueryWorkshopsDto, WorkshopSortField } from './dto/query-workshops.dto.js';
import type { PaginatedWorkshops } from './paginated-workshops.type.js';
import { isPostgresError } from '../database/utils/postgres-error.js';

@Injectable()
export class WorkshopsService {

    constructor(
        @InjectRepository(WorkshopEntity)
        private readonly workshopsRepository: Repository<WorkshopEntity>,
        private readonly dataSource: DataSource
    ) {}

    async findAll(
        query: QueryWorkshopsDto
    ): Promise<PaginatedWorkshops> {

        const {
            search,
            categoryId,
            organizerId,
            availableOnly,
            sortBy,
            sortOrder,
            page,
            limit
        } = query;

        const builder = this.workshopsRepository
            .createQueryBuilder('workshop')
            .leftJoinAndSelect(
                'workshop.category',
                'category'
            );

        if (search) {

            const escapedSearch = search.replace(
                /[!%_]/g,
                character => `!${character}`
            );

            builder.andWhere(
                `(
                    workshop.title ILIKE :search ESCAPE '!'
                    OR workshop.description ILIKE :search ESCAPE '!'
                )`,
                {
                    search: `%${escapedSearch}%`
                }
            );
        }

        if (categoryId !== undefined) {

            builder.andWhere(
                'workshop.categoryId = :categoryId',
                { categoryId }
            );
        }

        if (organizerId !== undefined) {

            builder.andWhere(
                'workshop.organizerId = :organizerId',
                { organizerId }
            );
        }

        if (availableOnly === 'true') {

            builder.andWhere(
                'workshop.enrolled < workshop.capacity'
            );
        }

        const sortColumns: Record<WorkshopSortField, string> = {
            id: 'workshop.id',
            title: 'workshop.title',
            capacity: 'workshop.capacity',
            enrolled: 'workshop.enrolled'
        };

        builder.orderBy(
            sortColumns[sortBy],
            sortOrder
        );

        if (sortBy !== 'id') {

            builder.addOrderBy(
                'workshop.id',
                'ASC'
            );
        }

        builder
            .skip((page - 1) * limit)
            .take(limit);

        const [data, total] = await builder.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async findOneBy(id: number): Promise<WorkshopEntity> {
        const workshop = await this.workshopsRepository.findOne({
            where: { id },
            relations: {
                category: true
            }
        });

        if (!workshop) {
            throw new NotFoundException(`Workshop with id ${id} not found`);
        }

        return workshop;
    }

    async create(
        dto: CreateWorkshopDto,
        user: RegisteredUserDto
    ): Promise<WorkshopEntity> {

        try {
            return await this.dataSource.transaction('READ COMMITTED', async manager => {
                const organizer = await manager.findOne(UserEntity, {
                    where: { id: user.id },
                    lock: { mode: 'pessimistic_write' }
                });

                if (!organizer || !organizer.isActive) {
                    throw new UnauthorizedException();
                }
                if (organizer.role !== UserRole.ORGANIZER && organizer.role !== UserRole.ADMIN) {
                    throw new ForbiddenException('Only organizers and administrators can create workshops');
                }

                const category = await manager.findOneBy(CategoryEntity, { id: dto.categoryId });

                if (!category) {
                    throw new NotFoundException(`Category with id ${dto.categoryId} not found`);
                }

                const workshop = manager.create(WorkshopEntity, {
                    ...dto,
                    category,
                    enrolled: 0,
                    organizerId: organizer.id
                });

                return manager.save(WorkshopEntity, workshop);
            });

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23503',
                    'FK_workshops_category'
                )
            ) {
                throw new NotFoundException(
                    `Category with id ${dto.categoryId} not found`
                );
            }

            throw error;
        }
    }

    async update(
        id: number,
        dto: UpdateWorkshopDto,
        user: RegisteredUserDto
    ): Promise<WorkshopEntity> {

        try {

            return await this.dataSource.transaction(
                'READ COMMITTED',
                async manager => {

                    const workshop = await manager.findOne(
                        WorkshopEntity,
                        {
                            where: { id },
                            lock: { mode: 'pessimistic_write' }
                        }
                    );

                    if (!workshop) {
                        throw new NotFoundException(
                            `Workshop with id ${id} not found`
                        );
                    }

                    assertCanManageWorkshop(workshop, user);

                    if (
                        dto.capacity !== undefined &&
                        dto.capacity < workshop.enrolled
                    ) {
                        throw new BadRequestException(
                            'Capacity cannot be lower than the number of enrolled participants'
                        );
                    }

                    if (dto.categoryId !== undefined) {

                        const category = await manager.findOneBy(
                            CategoryEntity,
                            { id: dto.categoryId }
                        );

                        if (!category) {
                            throw new NotFoundException(
                                `Category with id ${dto.categoryId} not found`
                            );
                        }
                    }

                    Object.assign(workshop, dto);

                    await manager.save(
                        WorkshopEntity,
                        workshop
                    );

                    return manager.findOneOrFail(
                        WorkshopEntity,
                        {
                            where: { id },
                            relations: {
                                category: true
                            }
                        }
                    );
                }
            );

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23503',
                    'FK_workshops_category'
                )
            ) {
                throw new NotFoundException(
                    'Category not found'
                );
            }

            throw error;
        }
    }

    async remove(
        id: number,
        user: RegisteredUserDto
    ): Promise<void> {

        await this.dataSource.transaction(
            'READ COMMITTED',
            async manager => {

                const workshop = await manager.findOne(
                    WorkshopEntity,
                    {
                        where: { id },
                        lock: { mode: 'pessimistic_write' }
                    }
                );

                if (!workshop) {
                    throw new NotFoundException(
                        `Workshop with id ${id} not found`
                    );
                }

                assertCanManageWorkshop(workshop, user);

                await manager.delete(WorkshopEntity, id);
            }
        );
    }
}
