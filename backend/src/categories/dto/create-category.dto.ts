import { Transform } from 'class-transformer';

import {
    IsString,
    IsNotEmpty,
    MaxLength
} from 'class-validator';

export class CreateCategoryDto {

    @Transform(({ value }) =>
        typeof value === 'string'
            ? value.trim().toLowerCase()
            : value
    )
    @IsString()
    @IsNotEmpty()
    @MaxLength(30)
    name!: string;
}