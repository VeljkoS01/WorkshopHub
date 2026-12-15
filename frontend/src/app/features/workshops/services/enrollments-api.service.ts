import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { API_URL } from '../../../core/api.config';
import type { Enrollment, MyEnrollment, WorkshopParticipant } from '../models/workshop.model';

@Injectable({
    providedIn: 'root'
})
export class EnrollmentsApiService {
    private readonly http = inject(HttpClient);

    findMine(): Observable<MyEnrollment[]> {
        return this.http.get<MyEnrollment[]>(`${API_URL}/users/me/enrollments`);
    }

    enroll(workshopId: number): Observable<Enrollment> {
        return this.http.post<Enrollment>(`${API_URL}/workshops/${workshopId}/enrollments`, {});
    }

    cancel(workshopId: number): Observable<void> {
        return this.http.delete<void>(`${API_URL}/workshops/${workshopId}/enrollments/me`);
    }

    findParticipants(workshopId: number): Observable<WorkshopParticipant[]> {
        return this.http.get<WorkshopParticipant[]>(`${API_URL}/workshops/${workshopId}/enrollments`);
    }
}