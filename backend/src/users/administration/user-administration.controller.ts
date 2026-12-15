import { Body, Controller, Get, Param, ParseIntPipe, Patch, UseGuards } from '@nestjs/common';
import { UserAdministrationService } from './user-administration.service.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { UserRole } from '../user-role.enum.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import type { RegisteredUserDto } from '../../auth/dto/registered-user.dto.js';
import { PositiveIdPipe } from '../../common/pipes/positive-id.pipe.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('users')
export class UserAdministrationController {

    constructor(
        private readonly userAdministrationService: UserAdministrationService
    ) {}

    @Get()
    findAll(): Promise<RegisteredUserDto[]> {
        return this.userAdministrationService.findAll();
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number
    ): Promise<RegisteredUserDto> {

        return this.userAdministrationService.findOne(id);
    }

    @Patch(':id/role')
    updateRole(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @Body() dto: UpdateUserRoleDto,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<RegisteredUserDto> {

        return this.userAdministrationService.updateRole(
            id,
            dto.role,
            user.id
        );
    }

    @Patch(':id/status')
    updateStatus(
        @Param('id', ParseIntPipe, PositiveIdPipe) id: number,
        @Body() dto: UpdateUserStatusDto,
        @CurrentUser() user: RegisteredUserDto
    ): Promise<RegisteredUserDto> {

        return this.userAdministrationService.updateStatus(
            id,
            dto.isActive,
            user.id
        );
    }
}