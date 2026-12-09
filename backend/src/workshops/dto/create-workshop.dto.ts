import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateWorkshopDto {

    @Transform(({ value }) =>
        typeof value === 'string'
            ? value.trim()
            : value
    )
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    title!: string;

    @IsInt()
    @Min(1)
    @Max(2147483647)
    categoryId!: number;

    @IsInt()
    @Min(1)
    @Max(2147483647)
    capacity!: number;

    @Transform(({ value }) =>
        typeof value === 'string'
            ? value.trim()
            : value
    )
    @IsString()
    @IsNotEmpty()
    @MaxLength(5000)
    description!: string;
}