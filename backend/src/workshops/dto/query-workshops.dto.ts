import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const WORKSHOP_SORT_FIELDS = [
    'id',
    'title',
    'capacity',
    'enrolled'
] as const;

export type WorkshopSortField = typeof WORKSHOP_SORT_FIELDS[number];

function toInteger(value: unknown): number {

    if (
        typeof value === 'string' &&
        /^\d+$/.test(value)
    ) {
        return Number(value);
    }

    return NaN;
}

export class QueryWorkshopsDto {

    @IsOptional()
    @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @Transform(({ value }) => toInteger(value))
    @IsInt()
    @Min(1)
    @Max(2147483647)
    categoryId?: number;

    @IsOptional()
    @Transform(({ value }) => toInteger(value))
    @IsInt()
    @Min(1)
    @Max(2147483647)
    organizerId?: number;

    @IsOptional()
    @IsIn(['true', 'false'])
    availableOnly?: 'true' | 'false';

    @IsIn([...WORKSHOP_SORT_FIELDS])
    sortBy: WorkshopSortField = 'id';

    @IsIn(['ASC', 'DESC'])
    sortOrder: 'ASC' | 'DESC' = 'ASC';

    @Transform(({ value }) => toInteger(value))
    @IsInt()
    @Min(1)
    @Max(100000)
    page: number = 1;

    @Transform(({ value }) => toInteger(value))
    @IsInt()
    @Min(1)
    @Max(50)
    limit: number = 10;
}