import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { Repository } from 'typeorm';
import { UserEntity } from '../user.entity.js';
import { UserRole } from '../user-role.enum.js';
import { WorkshopEntity } from '../../workshops/workshop.entity.js';
import { toPublicUser } from '../../auth/public-user.mapper.js';
import type { RegisteredUserDto } from '../../auth/dto/registered-user.dto.js';

const USER_ADMINISTRATION_LOCK = [32033, 1];

@Injectable()
export class UserAdministrationService {

    constructor(
        @InjectRepository(UserEntity)
        private readonly usersRepository: Repository<UserEntity>,
        private readonly dataSource: DataSource
    ) {}

    async findAll(): Promise<RegisteredUserDto[]> {

        const users = await this.usersRepository.find({
            order: { id: 'ASC' }
        });

        return users.map(toPublicUser);
    }

    async findOne(id: number): Promise<RegisteredUserDto> {

        const user = await this.usersRepository.findOneBy({ id });

        if (!user) {
            throw new NotFoundException(
                `User with id ${id} not found`
            );
        }

        return toPublicUser(user);
    }

    updateRole(
        id: number,
        role: UserRole,
        actorId: number
    ): Promise<RegisteredUserDto> {

        return this.updateUser(id, { role }, actorId);
    }

    updateStatus(
        id: number,
        isActive: boolean,
        actorId: number
    ): Promise<RegisteredUserDto> {

        return this.updateUser(id, { isActive }, actorId);
    }

    private async updateUser(
        id: number,
        changes: Partial<Pick<UserEntity, 'role' | 'isActive'>>,
        actorId: number
    ): Promise<RegisteredUserDto> {

        return this.dataSource.transaction(
            'READ COMMITTED',
            async manager => {

                await manager.query(
                    'SELECT pg_advisory_xact_lock($1::integer, $2::integer)',
                    USER_ADMINISTRATION_LOCK
                );

                const repository = manager.getRepository(UserEntity);

                const actor = await repository.findOneBy({
                    id: actorId
                });

                if (!actor || !actor.isActive) {
                    throw new UnauthorizedException();
                }

                if (actor.role !== UserRole.ADMIN) {
                    throw new ForbiddenException(
                        'Administrator role is required'
                    );
                }

                const target = await repository.findOne({
                    where: { id },
                    lock: { mode: 'pessimistic_write' }
                });

                if (!target) {
                    throw new NotFoundException(
                        `User with id ${id} not found`
                    );
                }

                const nextRole = changes.role ?? target.role;
                const nextIsActive = changes.isActive ?? target.isActive;

                const removesActiveAdmin =
                    target.role === UserRole.ADMIN &&
                    target.isActive &&
                    (
                        nextRole !== UserRole.ADMIN ||
                        !nextIsActive
                    );

                if (removesActiveAdmin) {

                    const activeAdminCount = await repository.countBy({
                        role: UserRole.ADMIN,
                        isActive: true
                    });

                    if (activeAdminCount <= 1) {
                        throw new ConflictException(
                            'Cannot remove the last active administrator'
                        );
                    }
                }

                if (
                    actor.id === target.id &&
                    (
                        nextRole !== target.role ||
                        !nextIsActive
                    )
                ) {
                    throw new ForbiddenException(
                        'You cannot change your own role or deactivate your own account'
                    );
                }

                const removesWorkshopManagement = nextRole !== target.role && nextRole === UserRole.STUDENT;
                const deactivatesUser = target.isActive && !nextIsActive;

                if (removesWorkshopManagement || deactivatesUser) {
                    const ownedWorkshops = await manager.countBy(WorkshopEntity, { organizerId: target.id });

                    if (ownedWorkshops > 0) {
                        throw new ConflictException(
                            removesWorkshopManagement
                                ? 'Cannot change a workshop owner to student'
                                : 'Cannot deactivate a user who owns workshops'
                        );
                    }
                }

                target.role = nextRole;
                target.isActive = nextIsActive;

                const updatedUser = await repository.save(target);

                return toPublicUser(updatedUser);
            }
        );
    }
}
