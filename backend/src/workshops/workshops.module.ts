import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesModule } from '../categories/categories.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { WorkshopEntity } from './workshop.entity.js';
import { WorkshopsController } from './workshops.controller.js';
import { WorkshopsService } from './workshops.service.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([WorkshopEntity]),
        CategoriesModule,
        AuthModule
    ],
    controllers: [WorkshopsController],
    providers: [WorkshopsService]
})
export class WorkshopsModule {}