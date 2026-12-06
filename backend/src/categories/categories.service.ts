import {
    ConflictException,
    Injectable,
    NotFoundException
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { Repository } from 'typeorm';

import { CategoryEntity } from './category.entity.js';

import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';

import { isPostgresError } from '../database/utils/postgres-error.js';

const CATEGORY_NAME_CONSTRAINT = 'UQ_categories_name';
const WORKSHOP_CATEGORY_CONSTRAINT = 'FK_workshops_category';

@Injectable()
export class CategoriesService {

    constructor(
        @InjectRepository(CategoryEntity)
        private readonly categoriesRepository: Repository<CategoryEntity>,
        private readonly dataSource: DataSource
    ) {}

    findAll(): Promise<CategoryEntity[]> {

        return this.categoriesRepository.find({
            order: { name: 'ASC' }
        });
    }

    async findOneBy(id: number): Promise<CategoryEntity> {

        const category =
            await this.categoriesRepository.findOneBy({ id });

        if (!category) {
            throw new NotFoundException(
                `Category with id ${id} not found`
            );
        }

        return category;
    }

    async create(dto: CreateCategoryDto): Promise<CategoryEntity> {

        const category = this.categoriesRepository.create({
            name: dto.name
        });

        try {
            return await this.categoriesRepository.save(category);

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23505',
                    CATEGORY_NAME_CONSTRAINT
                )
            ) {
                throw new ConflictException(
                    'Category name already exists'
                );
            }

            throw error;
        }
    }

    async update(
        id: number,
        dto: UpdateCategoryDto
    ): Promise<CategoryEntity> {

        try {

            return await this.dataSource.transaction(
                'READ COMMITTED',
                async manager => {

                    const repository =
                        manager.getRepository(CategoryEntity);

                    const category = await repository.findOne({
                        where: { id },
                        lock: { mode: 'pessimistic_write' }
                    });

                    if (!category) {
                        throw new NotFoundException(
                            `Category with id ${id} not found`
                        );
                    }

                    category.name = dto.name;

                    return repository.save(category);
                }
            );

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23505',
                    CATEGORY_NAME_CONSTRAINT
                )
            ) {
                throw new ConflictException(
                    'Category name already exists'
                );
            }

            throw error;
        }
    }

    async remove(id: number): Promise<void> {

        try {

            const result =
                await this.categoriesRepository.delete(id);

            if (!result.affected) {
                throw new NotFoundException(
                    `Category with id ${id} not found`
                );
            }

        } catch (error) {

            if (
                isPostgresError(
                    error,
                    '23503',
                    WORKSHOP_CATEGORY_CONSTRAINT
                )
            ) {
                throw new ConflictException(
                    'Cannot delete a category that is used by workshops'
                );
            }

            throw error;
        }
    }
}