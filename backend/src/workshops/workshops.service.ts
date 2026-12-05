import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import type { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';
import { CategoriesService } from '../categories/categories.service.js';
import { WorkshopEntity } from './workshop.entity.js';
import { CategoryEntity } from '../categories/category.entity.js';
import { DataSource } from 'typeorm';
import { assertCanManageWorkshop } from './workshop-access.js';

@Injectable()
export class WorkshopsService {

    constructor(
        @InjectRepository(WorkshopEntity)
        private readonly workshopsRepository: Repository<WorkshopEntity>,
        private readonly categoriesService: CategoriesService,
        private readonly dataSource: DataSource
    ) {}

    findAll(): Promise<WorkshopEntity[]> {
        return this.workshopsRepository.find({
            relations: {
                category: true
            }
        });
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

        const category = await this.categoriesService
            .findOneBy(dto.categoryId);

        const workshop = this.workshopsRepository.create({
            ...dto,
            category,
            enrolled: 0,
            organizerId: user.id
        });

        return this.workshopsRepository.save(workshop);
    }

    async update(
        id: number,
        dto: UpdateWorkshopDto,
        user: RegisteredUserDto
    ): Promise<WorkshopEntity> {

        return this.dataSource.transaction(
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

                await manager.save(WorkshopEntity, workshop);

                return manager.findOneOrFail(WorkshopEntity, {
                    where: { id },
                    relations: {
                        category: true
                    }
                });
            }
        );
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