import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of, tap, timeout } from 'rxjs';
import type { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import type { User, LoginRequest, RegisterRequest, LoginResponse } from './auth.model';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/auth`;
    private readonly storageKey = 'workshophub.accessToken';

    private readonly token = signal<string | null>(null);
    private readonly currentUser = signal<User | null>(null);
    private expiryTimer?: number;

    readonly accessToken = this.token.asReadonly();
    readonly user = this.currentUser.asReadonly();
    readonly isAuthenticated = computed(() =>
        this.user() !== null && this.accessToken() !== null
    );

    login(request: LoginRequest, rememberMe = false): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.url}/login`, request).pipe(
            tap(response => {
                if (!this.activateToken(response.accessToken)) {
                    throw new Error('Invalid access token');
                }

                this.currentUser.set(response.user);
                this.persistToken(response.accessToken, rememberMe);
            })
        );
    }

    register(request: RegisterRequest): Observable<User> {
        return this.http.post<User>(`${this.url}/register`, request);
    }

    restoreSession(): Observable<void> {
        const token = this.readStoredToken();

        if (!token || !this.activateToken(token)) {
            return of(undefined);
        }

        return this.http.get<User>(`${this.url}/me`).pipe(
            timeout(5000),
            tap(user => {
                if (this.getValidAccessToken() === token && user.isActive) {
                    this.currentUser.set(user);
                } else {
                    this.logout();
                }
            }),
            map(() => undefined),
            catchError(() => {
                this.logout();
                return of(undefined);
            })
        );
    }

    getValidAccessToken(): string | null {
        const token = this.token();

        if (token && this.getExpiration(token) <= Date.now()) {
            this.logout();
            return null;
        }

        return token;
    }

    hasActiveSession(): boolean {
        return this.getValidAccessToken() !== null && this.user() !== null;
    }

    logout(): void {
        this.clearExpiryTimer();
        this.token.set(null);
        this.currentUser.set(null);
        this.clearStoredToken();
    }

    private activateToken(token: string): boolean {
        const remaining = this.getExpiration(token) - Date.now();

        if (remaining <= 0) {
            this.logout();
            return false;
        }

        this.clearExpiryTimer();
        this.token.set(token);
        this.expiryTimer = window.setTimeout(() => this.logout(), remaining);

        return true;
    }

    private getExpiration(token: string): number {
        try {
            const payload = token.split('.')[1];
            const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
            const decoded = JSON.parse(atob(base64));

            return typeof decoded.exp === 'number' && Number.isFinite(decoded.exp)
                ? decoded.exp * 1000
                : 0;
        } catch {
            return 0;
        }
    }

    private persistToken(token: string, rememberMe: boolean): void {
        this.clearStoredToken();

        try {
            const storage = rememberMe ? localStorage : sessionStorage;
            storage.setItem(this.storageKey, token);
        } catch {
            // Authentication remains available in memory.
        }
    }

    private readStoredToken(): string | null {
        try {
            return sessionStorage.getItem(this.storageKey)
                ?? localStorage.getItem(this.storageKey);
        } catch {
            return null;
        }
    }

    private clearStoredToken(): void {
        try {
            sessionStorage.removeItem(this.storageKey);
            localStorage.removeItem(this.storageKey);
        } catch {
            // Browser storage may be unavailable.
        }
    }

    private clearExpiryTimer(): void {
        if (this.expiryTimer !== undefined) {
            window.clearTimeout(this.expiryTimer);
            this.expiryTimer = undefined;
        }
    }
}