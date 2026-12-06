import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserEntity } from '../user.entity.js';
import { AuthModule } from '../../auth/auth.module.js';

import { UserAdministrationController } from './user-administration.controller.js';
import { UserAdministrationService } from './user-administration.service.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([UserEntity]),
        AuthModule
    ],
    controllers: [UserAdministrationController],
    providers: [UserAdministrationService]
})
export class UserAdministrationModule {}