import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import type { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import type { User, LoginRequest, RegisterRequest, LoginResponse } from './auth.model';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/auth`;
    private readonly session = signal<LoginResponse | null>(null);

    readonly user = computed(() => this.session()?.user ?? null);
    readonly accessToken = computed(() => this.session()?.accessToken ?? null);
    readonly isAuthenticated = computed(() => this.user() !== null);

    login(request: LoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.url}/login`, request).pipe(
            tap(response => this.session.set(response))
        );
    }

    register(request: RegisterRequest): Observable<User> {
        return this.http.post<User>(`${this.url}/register`, request);
    }
}