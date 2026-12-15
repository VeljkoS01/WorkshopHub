import { BadRequestException,Injectable } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';

@Injectable()
export class PositiveIdPipe implements PipeTransform<number, number> {

    transform(value: number): number {

        if (
            !Number.isInteger(value) ||
            value <= 0 ||
            value > 2147483647
        ) {
            throw new BadRequestException(
                'Invalid resource id'
            );
        }

        return value;
    }
}