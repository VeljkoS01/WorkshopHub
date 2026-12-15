import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import type { WorkshopSession, SessionInput } from '../models/workshop.model';

@Injectable({
    providedIn: 'root'
})
export class SessionsApiService {
    private readonly http = inject(HttpClient);
    private readonly url = `${API_URL}/workshops`;

    findAll(workshopId: number): Observable<WorkshopSession[]> {
        return this.http.get<WorkshopSession[]>(`${this.url}/${workshopId}/sessions`);
    }

    create(workshopId: number, request: SessionInput): Observable<WorkshopSession> {
        return this.http.post<WorkshopSession>(`${this.url}/${workshopId}/sessions`, request);
    }

    update(workshopId: number, sessionId: number, request: Partial<SessionInput>): Observable<WorkshopSession> {
        return this.http.patch<WorkshopSession>(`${this.url}/${workshopId}/sessions/${sessionId}`, request);
    }

    remove(workshopId: number, sessionId: number): Observable<void> {
        return this.http.delete<void>(`${this.url}/${workshopId}/sessions/${sessionId}`);
    }
}