import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EnrollmentEntity } from './enrollment.entity.js';
import { EnrollmentsService } from './enrollments.service.js';
import { EnrollmentsController } from './enrollments.controller.js';
import { MyEnrollmentsController } from './my-enrollments.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([EnrollmentEntity]),
        AuthModule
    ],

    controllers: [
        EnrollmentsController,
        MyEnrollmentsController
    ],

    providers: [
        EnrollmentsService
    ]
})
export class EnrollmentsModule {}