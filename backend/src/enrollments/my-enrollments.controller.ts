import {
    Controller,
    Get,
    UseGuards
} from '@nestjs/common';

import { EnrollmentsService } from './enrollments.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

import type {
    RegisteredUserDto
} from '../auth/dto/registered-user.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('users/me/enrollments')
export class MyEnrollmentsController {

    constructor(
        private readonly enrollmentsService: EnrollmentsService
    ) {}

    @Get()
    findMine(
        @CurrentUser()
        user: RegisteredUserDto
    ) {

        return this.enrollmentsService.findMyEnrollments(
            user
        );
    }
}