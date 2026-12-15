import { Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';
import { PositiveIdPipe } from '../common/pipes/positive-id.pipe.js';

@UseGuards(JwtAuthGuard)
@Controller('workshops/:workshopId/enrollments')
export class EnrollmentsController {

    constructor(
        private readonly enrollmentsService: EnrollmentsService
    ) {}

    @UseGuards(RolesGuard)
    @Roles(UserRole.STUDENT)
    @Post()
    join(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe)
        workshopId: number,

        @CurrentUser()
        user: RegisteredUserDto
    ) {

        return this.enrollmentsService.join(
            workshopId,
            user
        );
    }

    @Delete('me')
    @HttpCode(HttpStatus.NO_CONTENT)
    leave(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe)
        workshopId: number,

        @CurrentUser()
        user: RegisteredUserDto
    ): Promise<void> {

        return this.enrollmentsService.leave(
            workshopId,
            user
        );
    }

    @UseGuards(RolesGuard)
    @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
    @Get()
    findAll(
        @Param('workshopId', ParseIntPipe, PositiveIdPipe)
        workshopId: number,

        @CurrentUser()
        user: RegisteredUserDto
    ) {

        return this.enrollmentsService.findAllByWorkshop(
            workshopId,
            user
        );
    }
}