import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards, Patch, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { SessionsService } from './sessions.service.js';
import { CreateSessionDto } from './dto/create-session.dto.js';
import type { SessionEntity } from './session.entity.js';
import { UserRole } from '../users/user-role.enum.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe.js';
@Controller('workshops/:workshopId/sessions')
export class SessionsController {

    constructor(
        private readonly sessionsService: SessionsService
    ) {}

    @Get()
    findAll(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe) workshopId: number
    ): Promise<SessionEntity[]> {
        return this.sessionsService.findAll(workshopId);
    }

    @Get(':id')
    findOneBy(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe) workshopId: number,
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number
    ): Promise<SessionEntity> {
        return this.sessionsService.findOne(workshopId, id);
    }


    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Post()
    create(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe) workshopId: number,
        @Body() dto: CreateSessionDto,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<SessionEntity> {
        return this.sessionsService.create(workshopId, dto, user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Patch(':id')
    update(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe) workshopId: number,
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @Body() dto: UpdateSessionDto,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<SessionEntity> {

        return this.sessionsService.update(
            workshopId,
            id,
            dto,
            user
        );
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe) workshopId: number,
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<void> {
        return this.sessionsService.remove(workshopId, id, user);
    }
}