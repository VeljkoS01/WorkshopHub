import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import type { User, UserRole } from '../../../core/auth/auth.model';

@Injectable({
    providedIn: 'root'
})
export class UsersApiService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/users`;

    findAll(): Observable<User[]> {
        return this.http.get<User[]>(this.url);
    }

    updateRole(id: number, role: UserRole): Observable<User> {
        return this.http.patch<User>(`${this.url}/${id}/role`, { role });
    }

    updateStatus(id: number, isActive: boolean): Observable<User> {
        return this.http.patch<User>(`${this.url}/${id}/status`, { isActive });
    }
}