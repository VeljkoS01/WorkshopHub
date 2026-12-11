import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';
import type { UserRole } from './auth.model';

export const authGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    return auth.hasActiveSession()
        ? true
        : router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    return auth.hasActiveSession()
        ? router.createUrlTree(['/workshops'])
        : true;
};

export function roleGuard(...roles: UserRole[]): CanActivateFn {
    return () => {
        const auth = inject(AuthService);
        const router = inject(Router);

        if (!auth.hasActiveSession()) {
            return router.createUrlTree(['/login']);
        }

        const user = auth.user();

        if (user && roles.includes(user.role)) {
            return true;
        }

        return router.createUrlTree(['/workshops']);
    };
}