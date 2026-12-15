import { Controller, Get, Post, Body, Param, ParseIntPipe, Patch, Delete, HttpCode, UseGuards, Query } from '@nestjs/common';
import { CreateWorkshopDto } from './dto/create-workshop.dto.js';
import { UpdateWorkshopDto } from './dto/update-workshop.dto.js';
import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';
import type { WorkshopEntity } from './workshop.entity.js';
import { WorkshopsService } from './workshops.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { QueryWorkshopsDto } from './dto/query-workshops.dto.js';
import type { PaginatedWorkshops } from './paginated-workshops.type.js';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe.js';

@Controller('workshops')
export class WorkshopsController {

    constructor(private readonly workshopsService: WorkshopsService) {}

    @Get()
    findAll(
        @Query() query: QueryWorkshopsDto
    ): Promise<PaginatedWorkshops> {

        return this.workshopsService.findAll(query);
    }

    @Get(':id')
    findOneBy(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number
    ): Promise<WorkshopEntity> {
        return this.workshopsService.findOneBy(id);
    }


    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Post()
    create(
        @Body() dto: CreateWorkshopDto,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<WorkshopEntity> {

        return this.workshopsService.create(dto, user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @Body() dto: UpdateWorkshopDto,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<WorkshopEntity> {

        return this.workshopsService.update(id, dto, user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Delete(':id')
    @HttpCode(204)
    remove(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<void> {

        return this.workshopsService.remove(id, user);
    }
}