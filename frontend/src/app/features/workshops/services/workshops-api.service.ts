import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import type { Workshop, WorkshopQuery, PaginatedWorkshops, WorkshopInput } from '../models/workshop.model';

@Injectable({
    providedIn: 'root'
})
export class WorkshopsApiService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/workshops`;

    findAll(query: WorkshopQuery = {}): Observable<PaginatedWorkshops> {
        let params = new HttpParams();

        for (const [key, value] of Object.entries(query)) {
            if (value !== undefined && value !== null && value !== '') {
                params = params.set(key, String(value));
            }
        }

        return this.http.get<PaginatedWorkshops>(this.url, { params });
    }

    findOne(id: number): Observable<Workshop> {
        return this.http.get<Workshop>(`${this.url}/${id}`);
    }

    create(request: WorkshopInput): Observable<Workshop> {
        return this.http.post<Workshop>(`${API_URL}/workshops`, request);
    }

    update(id: number, request: Partial<WorkshopInput>): Observable<Workshop> {
        return this.http.patch<Workshop>(`${API_URL}/workshops/${id}`, request);
    }

    remove(id: number): Observable<void> {
        return this.http.delete<void>(`${API_URL}/workshops/${id}`);
    }
}