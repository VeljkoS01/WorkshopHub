import type { ConfigService } from '@nestjs/config';

export const JWT_ISSUER = 'workshophub';
export const JWT_AUDIENCE = 'workshophub-api';
export const JWT_ACCESS_TTL_SECONDS = 45 * 60;

export function getJwtSecret(config: ConfigService): string {
    const secret = config.getOrThrow<string>('JWT_SECRET');

    if (!/^[a-f0-9]{64}$/i.test(secret)) {
        throw new Error(
            'JWT_SECRET must contain 64 hexadecimal characters'
        );
    }

    return secret;
}
