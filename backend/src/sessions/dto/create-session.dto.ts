import { IsISO8601, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateSessionDto {

    @Transform(({ value }) =>
        typeof value === 'string'
            ? value.trim()
            : value
    )
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    title!: string;

    @IsISO8601({ strict: true, strictSeparator: true })
    @Matches(/T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/)
    startsAt!: string;

    @IsISO8601({ strict: true, strictSeparator: true })
    @Matches(/T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/)
    endsAt!: string;
}