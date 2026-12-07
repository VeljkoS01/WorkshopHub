import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    Unique
} from 'typeorm';

import type { Relation } from 'typeorm';

import { UserEntity } from '../users/user.entity.js';
import { WorkshopEntity } from '../workshops/workshop.entity.js';

@Entity('enrollments')
@Unique(
    'UQ_enrollments_student_workshop',
    ['studentId', 'workshopId']
)
@Index('IDX_enrollments_workshop', ['workshopId'])
export class EnrollmentEntity {

    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'int' })
    studentId!: number;

    @ManyToOne(() => UserEntity, user => user.enrollments, {
        nullable: false,
        onDelete: 'RESTRICT'
    })
    @JoinColumn({
        name: 'studentId',
        foreignKeyConstraintName: 'FK_enrollments_student'
    })
    student!: Relation<UserEntity>;

    @Column({ type: 'int' })
    workshopId!: number;

    @ManyToOne(
        () => WorkshopEntity,
        workshop => workshop.enrollments,
        {
            nullable: false,
            onDelete: 'CASCADE'
        }
    )
    @JoinColumn({
        name: 'workshopId',
        foreignKeyConstraintName: 'FK_enrollments_workshop'
    })
    workshop!: Relation<WorkshopEntity>;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt!: Date;
}