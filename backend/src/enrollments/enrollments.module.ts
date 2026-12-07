import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnrollmentEntity } from './enrollment.entity.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([EnrollmentEntity])
    ]
})
export class EnrollmentsModule {}