import {
    Injectable,
    UnauthorizedException
} from '@nestjs/common';

import type {
    CanActivate,
    ExecutionContext
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { ROLES_KEY } from './decorators/roles.decorator.js';

import type { UserRole } from '../users/user-role.enum.js';
import type { RegisteredUserDto } from './dto/registered-user.dto.js';

@Injectable()
export class RolesGuard implements CanActivate {

    constructor(
        private readonly reflector: Reflector
    ) {}

    canActivate(context: ExecutionContext): boolean {

        const requiredRoles =
            this.reflector.getAllAndOverride<UserRole[]>(
                ROLES_KEY,
                [
                    context.getHandler(),
                    context.getClass()
                ]
            );

        const request = context.switchToHttp().getRequest<{
            user?: RegisteredUserDto;
        }>();

        const user = request.user;

        if (!user) {
            throw new UnauthorizedException();
        }

        if (!requiredRoles?.length) {
            return false;
        }

        return requiredRoles.includes(user.role);
    }
}