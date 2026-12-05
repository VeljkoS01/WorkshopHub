import {
    createParamDecorator,
    UnauthorizedException
} from '@nestjs/common';

import type { ExecutionContext } from '@nestjs/common';

import type { RegisteredUserDto } from '../dto/registered-user.dto.js';

export const CurrentUser = createParamDecorator(
    (_data: unknown, context: ExecutionContext): RegisteredUserDto => {

        const request = context.switchToHttp().getRequest<{
            user?: RegisteredUserDto;
        }>();

        if (!request.user) {
            throw new UnauthorizedException();
        }

        return request.user;
    }
);