import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import type { CategoryEntity } from './category.entity.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe.js';

@Controller('categories')
export class CategoriesController {

    constructor(
        private readonly categoriesService: CategoriesService
    ) {}

    @Get()
    findAll(): Promise<CategoryEntity[]> {

        return this.categoriesService.findAll();
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number
    ): Promise<CategoryEntity> {

        return this.categoriesService.findOneBy(id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post()
    create(
        @Body() dto: CreateCategoryDto
    ): Promise<CategoryEntity> {

        return this.categoriesService.create(dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @Body() dto: UpdateCategoryDto
    ): Promise<CategoryEntity> {

        return this.categoriesService.update(id, dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number
    ): Promise<void> {

        return this.categoriesService.remove(id);
    }
}