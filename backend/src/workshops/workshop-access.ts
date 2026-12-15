import { ForbiddenException } from '@nestjs/common';

import { UserRole } from '../users/user-role.enum.js';

import type { WorkshopEntity } from './workshop.entity.js';
import type { RegisteredUserDto } from '../auth/dto/registered-user.dto.js';

export function assertCanManageWorkshop(
    workshop: Pick<WorkshopEntity, 'organizerId'>,
    user: Pick<RegisteredUserDto, 'id' | 'role'>
): void {

    if (user.role === UserRole.ADMIN) {
        return;
    }

    if (
        user.role === UserRole.ORGANIZER &&
        workshop.organizerId === user.id
    ) {
        return;
    }

    throw new ForbiddenException(
        'You are not allowed to manage this workshop'
    );
}