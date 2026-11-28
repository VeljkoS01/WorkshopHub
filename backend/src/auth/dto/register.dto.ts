import {
    IsEmail,
    IsNotEmpty,
    IsString,
    MaxLength,
    MinLength
} from 'class-validator';

import { Transform } from 'class-transformer';

export class RegisterDto {

    @Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value
    )
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name!: string;

    @Transform(({ value }) =>
        typeof value === 'string'
            ? value.trim().toLowerCase()
            : value
    )
    @IsEmail()
    @MaxLength(254)
    email!: string;

    @IsString()
    @MinLength(15)
    @MaxLength(72)
    password!: string;
}