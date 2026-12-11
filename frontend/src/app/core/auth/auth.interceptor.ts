import { inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import type { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../api.config';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
    if (
        !request.url.startsWith(`${API_URL}/`) ||
        request.url === `${API_URL}/auth/login` ||
        request.url === `${API_URL}/auth/register`
    ) {
        return next(request);
    }

    const auth = inject(AuthService);
    const token = auth.getValidAccessToken();

    if (!token) {
        return next(request);
    }

    const router = inject(Router);
    const authenticatedRequest = request.clone({
        setHeaders: {
            Authorization: `Bearer ${token}`
        }
    });

    return next(authenticatedRequest).pipe(
        catchError((error: unknown) => {
            if (
                error instanceof HttpErrorResponse &&
                error.status === 401 &&
                auth.accessToken() === token
            ) {
                const wasAuthenticated = auth.isAuthenticated();

                auth.logout();

                if (wasAuthenticated) {
                    void router.navigateByUrl('/login');
                }
            }

            return throwError(() => error);
        })
    );
};