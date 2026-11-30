import {
    Injectable,
    UnauthorizedException
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UsersService } from '../users/users.service.js';
import { toPublicUser } from './public-user.mapper.js';

import type { RegisteredUserDto } from './dto/registered-user.dto.js';

import {
    getJwtSecret,
    JWT_ISSUER,
    JWT_AUDIENCE
} from './jwt.config.js';

type JwtPayload = {
    sub: number;
    exp: number;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {

    constructor(
        config: ConfigService,
        private readonly usersService: UsersService
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: getJwtSecret(config),
            algorithms: ['HS256'],
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE
        });
    }

    async validate(payload: JwtPayload): Promise<RegisteredUserDto> {

        if (
            !Number.isSafeInteger(payload.sub) ||
            payload.sub <= 0 ||
            !Number.isFinite(payload.exp)
        ) {
            throw new UnauthorizedException();
        }

        const user = await this.usersService.findById(payload.sub);

        if (!user || !user.isActive) {
            throw new UnauthorizedException();
        }

        return toPublicUser(user);
    }
}