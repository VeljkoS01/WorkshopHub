import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../core/api.config';
import type { WorkshopSession } from './workshop.model';

@Injectable({
    providedIn: 'root'
})
export class SessionsApiService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/workshops`;

    findAll(workshopId: number): Observable<WorkshopSession[]> {
        return this.http.get<WorkshopSession[]>(`${this.url}/${workshopId}/sessions`);
    }
}