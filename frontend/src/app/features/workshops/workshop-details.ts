import { Component, DestroyRef, inject, signal } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, finalize, forkJoin, map, of, startWith, switchMap, tap } from 'rxjs';
import type { Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { WorkshopsApiService } from './workshops-api.service';
import { SessionsApiService } from './sessions-api.service';
import { EnrollmentsApiService } from './enrollments-api.service';
import type { Workshop, WorkshopSession, Enrollment } from './workshop.model';

interface DetailsState {
    loading: boolean;
    workshop: Workshop | null;
    sessions: WorkshopSession[];
    enrolled: boolean | null;
    userId: number | null;
    error: string | null;
}

const initialState: DetailsState = {
    loading: false,
    workshop: null,
    sessions: [],
    enrolled: null,
    userId: null,
    error: null
};

@Component({
    selector: 'app-workshop-details',
    imports: [AsyncPipe, DatePipe, RouterLink],
    templateUrl: './workshop-details.html',
    styleUrl: './workshop-details.css'
})
export class WorkshopDetails {
    private readonly route = inject(ActivatedRoute);
    private readonly workshopsApi = inject(WorkshopsApiService);
    private readonly sessionsApi = inject(SessionsApiService);
    private readonly enrollmentsApi = inject(EnrollmentsApiService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly refresh$ = new BehaviorSubject<void>(undefined);

    readonly auth = inject(AuthService);
    readonly pending = signal(false);
    readonly actionMessage = signal<string | null>(null);
    readonly actionError = signal(false);

    private readonly workshopId$ = this.route.paramMap.pipe(
        map(params => params.get('id') ?? ''),
        distinctUntilChanged(),
        tap(() => this.actionMessage.set(null)),
        map(value => /^[1-9]\d*$/.test(value) ? Number(value) : 0)
    );

    readonly state$ = combineLatest([
        this.workshopId$,
        toObservable(this.auth.user),
        this.refresh$
    ]).pipe(
        switchMap(([workshopId, user]) => {
            if (!Number.isInteger(workshopId) || workshopId < 1 || workshopId > 2147483647) {
                return of<DetailsState>({
                    ...initialState,
                    error: 'Invalid workshop ID.'
                });
            }

            const enrollment$ = user
                ? this.enrollmentsApi.findMine().pipe(
                    map(enrollments => enrollments.some(item => item.workshopId === workshopId)),
                    catchError(() => of(null))
                )
                : of(null);

            return forkJoin({
                workshop: this.workshopsApi.findOne(workshopId),
                sessions: this.sessionsApi.findAll(workshopId),
                enrolled: enrollment$
            }).pipe(
                map(({ workshop, sessions, enrolled }): DetailsState => ({
                    ...initialState,
                    workshop,
                    sessions,
                    enrolled,
                    userId: user?.id ?? null
                })),
                catchError((error: HttpErrorResponse) => of<DetailsState>({
                    ...initialState,
                    error: error.status === 404
                        ? 'Workshop not found.'
                        : 'Failed to load workshop details.'
                })),
                startWith({ ...initialState, loading: true })
            );
        })
    );

    refresh(): void {
        this.refresh$.next(undefined);
    }

    changeEnrollment(workshop: Workshop, enrolled: boolean, userId: number | null): void {
        if (this.pending()) {
            return;
        }

        const token = this.auth.getValidAccessToken();
        const user = this.auth.user();

        if (!token || !user || user.id !== userId ||
            this.route.snapshot.paramMap.get('id') !== String(workshop.id)) {
            return;
        }

        if (!enrolled && (user.role !== 'student' || workshop.enrolled >= workshop.capacity)) {
            return;
        }

        this.pending.set(true);
        this.actionMessage.set(null);

        const request$: Observable<Enrollment | void> = enrolled
            ? this.enrollmentsApi.cancel(workshop.id)
            : this.enrollmentsApi.enroll(workshop.id);

        request$.pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.pending.set(false))
        ).subscribe({
            next: () => {
                if (this.isCurrentSession(workshop.id, token)) {
                    this.actionError.set(false);
                    this.actionMessage.set(enrolled
                        ? 'Enrollment canceled successfully.'
                        : 'You have successfully enrolled in this workshop.');
                }

                this.refresh();
            },
            error: (error: HttpErrorResponse) => {
                if (this.isCurrentSession(workshop.id, token)) {
                    this.actionError.set(true);
                    this.actionMessage.set(this.getEnrollmentError(error));
                }

                this.refresh();
            }
        });
    }

    private isCurrentSession(workshopId: number, token: string): boolean {
        return this.auth.accessToken() === token &&
            this.route.snapshot.paramMap.get('id') === String(workshopId);
    }

    private getEnrollmentError(error: HttpErrorResponse): string {
        if (error.status === 409) {
            return typeof error.error?.message === 'string'
                ? error.error.message
                : 'Enrollment conflict. Check workshop availability.';
        }

        if (error.status === 403) {
            return 'You are not allowed to perform this action.';
        }

        if (error.status === 404) {
            return 'Workshop or enrollment no longer exists.';
        }

        if (error.status === 401) {
            return 'Your session has expired. Please log in again.';
        }

        return 'The operation could not be confirmed. Check your enrollment status.';
    }
}