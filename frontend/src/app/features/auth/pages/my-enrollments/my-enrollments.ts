import { Component, inject } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { EnrollmentsApiService } from '../../../workshops/services/enrollments-api.service';
import type { MyEnrollment } from '../../../workshops/models/workshop.model';

interface EnrollmentState {
    loading: boolean;
    enrollments: MyEnrollment[];
    userId: number | null;
    error: string | null;
}

const initialState: EnrollmentState = { loading: false, enrollments: [], userId: null, error: null };

@Component({
    selector: 'app-my-enrollments',
    imports: [RouterLink, AsyncPipe, DatePipe],
    templateUrl: './my-enrollments.html',
    styleUrl: './my-enrollments.css'
})
export class MyEnrollments {
    readonly auth = inject(AuthService);
    private readonly enrollmentsApi = inject(EnrollmentsApiService);
    private readonly refresh$ = new BehaviorSubject<void>(undefined);

    readonly state$ = combineLatest([toObservable(this.auth.user), this.refresh$]).pipe(
        switchMap(([user]) => {
            if (!user) {
                return of(initialState);
            }
            return this.enrollmentsApi.findMine().pipe(
                map((enrollments): EnrollmentState => ({ ...initialState, enrollments, userId: user.id })),
                catchError(() => of<EnrollmentState>({ ...initialState, userId: user.id, error: 'Failed to load your enrollments.' })),
                startWith({ ...initialState, loading: true, userId: user.id })
            );
        })
    );

    refresh(): void {
        this.refresh$.next(undefined);
    }
}
