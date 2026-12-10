import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../core/api.config';
import type { Workshop, WorkshopQuery, PaginatedWorkshops } from './workshop.model';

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
}