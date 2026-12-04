import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsersModule } from '../users/users.module.js';
import { JwtStrategy } from './jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import {
    getJwtSecret,
    JWT_ACCESS_TTL_SECONDS,
    JWT_ISSUER,
    JWT_AUDIENCE
} from './jwt.config.js';


@Module({
    imports: [
        UsersModule,

        PassportModule.register({
            defaultStrategy: 'jwt',
            session: false
        }),

        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: getJwtSecret(config),
                signOptions: {
                    algorithm: 'HS256',
                    expiresIn: JWT_ACCESS_TTL_SECONDS,
                    issuer: JWT_ISSUER,
                    audience: JWT_AUDIENCE
                }
            })
        })
    ],
    controllers: [AuthController],
    providers: [
        AuthService,
        JwtStrategy,
        JwtAuthGuard,
        RolesGuard
    ],
    exports: [
        JwtAuthGuard,
        RolesGuard
    ]
})
export class AuthModule {}