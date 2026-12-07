import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    OneToMany
} from 'typeorm';

import type { Relation } from 'typeorm';

import { UserRole } from './user-role.enum.js';
import { WorkshopEntity } from '../workshops/workshop.entity.js';
import { EnrollmentEntity } from '../enrollments/enrollment.entity.js';

@Entity('users')
export class UserEntity {

    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 100 })
    name!: string;

    @Column({ type: 'varchar', length: 254, unique: true })
    email!: string;

    @Column({ type: 'varchar', length: 255, select: false })
    passwordHash!: string;

    @Column({
        type: 'enum',
        enum: UserRole,
        enumName: 'user_role',
        default: UserRole.STUDENT
    })
    role!: UserRole;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt!: Date;

    @Column({ type: 'boolean', default: true })
    isActive!: boolean;

    @OneToMany(() => WorkshopEntity, workshop => workshop.organizer)
    workshops!: Relation<WorkshopEntity[]>;

    @OneToMany(() => EnrollmentEntity, enrollment => enrollment.student)
    enrollments!: Relation<EnrollmentEntity[]>;
}