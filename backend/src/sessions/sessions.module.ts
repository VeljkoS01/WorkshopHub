import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { SessionEntity } from './session.entity.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([SessionEntity]),
        AuthModule
    ],
    controllers: [SessionsController],
    providers: [SessionsService]
})
export class SessionsModule {}