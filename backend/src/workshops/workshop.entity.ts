import {
    Check,
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    Index
} from 'typeorm';

import type { Relation } from 'typeorm';
import { CategoryEntity } from '../categories/category.entity.js';
import { SessionEntity } from '../sessions/session.entity.js';
import { UserEntity } from '../users/user.entity.js';
import { EnrollmentEntity } from '../enrollments/enrollment.entity.js';

@Entity('workshops')
@Check('CHK_workshops_capacity', '"capacity" >= 1')
@Check('CHK_workshops_enrolled', '"enrolled" >= 0 AND "enrolled" <= "capacity"')
@Index('IDX_workshops_organizer', ['organizerId'])
export class WorkshopEntity {

    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'int' })
    organizerId!: number;

    @ManyToOne(() => UserEntity, user => user.workshops, {
        nullable: false,
        onDelete: 'RESTRICT'
    })
    @JoinColumn({
        name: 'organizerId',
        foreignKeyConstraintName: 'FK_workshops_organizer'
    })
    organizer!: Relation<UserEntity>;

    @Column({ type: 'varchar', length: 150 })
    title!: string;

    @Column({ type: 'int' })
    categoryId!: number;

    @ManyToOne(() => CategoryEntity, category => category.workshops, {
        nullable: false,
        onDelete: 'RESTRICT'
    })
    @JoinColumn({
        name: 'categoryId',
        foreignKeyConstraintName: 'FK_workshops_category'
    })
    category!: Relation<CategoryEntity>;

    @Column({ type: 'int' })
    capacity!: number;

    @Column({ type: 'int', default: 0 })
    enrolled!: number;

    @Column({ type: 'text' })
    description!: string;

    @OneToMany(() => SessionEntity, session => session.workshop)
    sessions!: Relation<SessionEntity[]>;

    @OneToMany(() => EnrollmentEntity, enrollment => enrollment.workshop)
    enrollments!: Relation<EnrollmentEntity[]>;
}