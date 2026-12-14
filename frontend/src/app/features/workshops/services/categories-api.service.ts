import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import type { Category } from '../models/workshop.model';

@Injectable({
    providedIn: 'root'
})
export class CategoriesApiService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/categories`;

    findAll(): Observable<Category[]> {
        return this.http.get<Category[]>(this.url);
    }

    create(name: string): Observable<Category> {
        return this.http.post<Category>(this.url, { name });
    }

    update(id: number, name: string): Observable<Category> {
        return this.http.patch<Category>(`${this.url}/${id}`, { name });
    }

    remove(id: number): Observable<void> {
        return this.http.delete<void>(`${this.url}/${id}`);
    }
}