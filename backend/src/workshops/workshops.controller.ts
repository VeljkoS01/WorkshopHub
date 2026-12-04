import { Controller, Get, Post, Body, Param, ParseIntPipe, Patch, Delete, HttpCode, UseGuards } from '@nestjs/common';
import { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import { WorkshopsService } from './workshops.service.js';
import type { WorkshopEntity } from './workshop.entity.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/user-role.enum.js';

@Controller('workshops')
export class WorkshopsController {

    constructor(private readonly workshopsService: WorkshopsService) {}

    @Get()
    findAll(): Promise<WorkshopEntity[]> {
        return this.workshopsService.findAll();
    }

    @Get(':id')
    findOneBy(@Param('id', ParseIntPipe) id: number): Promise<WorkshopEntity> {
        return this.workshopsService.findOneBy(id);
    }


    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Post()
    create(@Body() dto: CreateWorkshopDto): Promise<WorkshopEntity> {
        return this.workshopsService.create(dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateWorkshopDto
    ): Promise<WorkshopEntity> {
        return this.workshopsService.update(id, dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Delete(':id')
    @HttpCode(204)
    remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.workshopsService.remove(id);
    }
}