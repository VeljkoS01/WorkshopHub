import type { RegisteredUserDto } from './registered-user.dto.js';

export type LoginResponseDto = {
    accessToken: string;
    user: RegisteredUserDto;
};