import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, forkJoin, map, of, switchMap, tap } from 'rxjs';
import type { Observable } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { DateTimePicker } from '../../../../shared/components/date-time-picker/date-time-picker';
import { WorkshopsApiService } from '../../../workshops/services/workshops-api.service';
import { CategoriesApiService } from '../../../workshops/services/categories-api.service';
import { SessionsApiService } from '../../../workshops/services/sessions-api.service';
import { EnrollmentsApiService } from '../../../workshops/services/enrollments-api.service';
import type { Workshop, Category, WorkshopSession, WorkshopParticipant, WorkshopInput, SessionInput } from '../../../workshops/models/workshop.model';

interface WorkshopManagement {
    workshop: Workshop;
    sessions: WorkshopSession[];
    participants: WorkshopParticipant[];
}

interface EditorResult {
    categories: Category[];
    management: WorkshopManagement | null;
    creating: boolean;
    error: string | null;
}

@Component({
    selector: 'app-organizer-dashboard',
    imports: [ReactiveFormsModule, DatePipe, RouterLink, DateTimePicker],
    templateUrl: './organizer-dashboard.html',
    styleUrl: './organizer-dashboard.css'
})
export class OrganizerDashboard implements OnInit {
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly destroyRef = inject(DestroyRef);
    private readonly workshopsApi = inject(WorkshopsApiService);
    private readonly categoriesApi = inject(CategoriesApiService);
    private readonly sessionsApi = inject(SessionsApiService);
    private readonly enrollmentsApi = inject(EnrollmentsApiService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly refresh$ = new BehaviorSubject<void>(undefined);

    readonly auth = inject(AuthService);
    readonly busy = signal(false);
    readonly loading = signal(false);
    readonly error = signal<string | null>(null);
    readonly success = signal<string | null>(null);
    readonly categories = signal<Category[]>([]);
    readonly management = signal<WorkshopManagement | null>(null);
    readonly creatingWorkshop = signal(false);
    readonly editingSessionId = signal<number | null>(null);
    readonly canManage = computed(() => {
        const user = this.auth.user();
        return user?.role === 'organizer' || user?.role === 'admin';
    });

    readonly workshopForm = this.fb.group({
        title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
        categoryId: [0, [Validators.required, Validators.min(1)]],
        capacity: [10, [Validators.required, Validators.min(1), Validators.max(2147483647)]],
        description: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(5000)]]
    });

    readonly sessionForm = this.fb.group({
        title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
        startsAt: ['', Validators.required],
        endsAt: ['', Validators.required]
    });

    ngOnInit(): void {
        combineLatest([
            this.route.paramMap.pipe(map(params => params.get('id')), distinctUntilChanged(), tap(() => this.clearMessages())),
            this.refresh$
        ]).pipe(
            switchMap(([value]) => this.loadEditor(value)),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(data => {
            this.loading.set(false);
            this.categories.set(data.categories);
            if (data.error) {
                this.error.set(data.error);
            } else if (data.management) {
                this.applyManagement(data.management);
            } else if (data.creating) {
                this.creatingWorkshop.set(true);
                this.workshopForm.reset();
            }
        });
    }

    refreshEditor(): void {
        if (!this.busy() && this.canManage()) {
            this.clearMessages();
            this.refresh$.next(undefined);
        }
    }

    saveWorkshop(): void {
        if (this.busy() || this.loading() || !this.canManage()) {
            return;
        }

        const selected = this.management()?.workshop;

        if (!this.creatingWorkshop() && (!selected || !this.canManageWorkshop(selected))) {
            return;
        }
        if (this.workshopForm.invalid) {
            this.workshopForm.markAllAsTouched();
            this.error.set('Complete all workshop fields correctly.');
            return;
        }

        const { title, categoryId, capacity, description } = this.workshopForm.getRawValue();

        if (!Number.isInteger(capacity) || !Number.isInteger(categoryId)) {
            this.error.set('Capacity and category must be valid integer values.');
            return;
        }
        if (selected && capacity < selected.enrolled) {
            this.error.set('Capacity cannot be lower than the current participant count.');
            return;
        }

        const request: WorkshopInput = { title: title.trim(), categoryId, capacity, description: description.trim() };
        this.clearMessages();
        const request$ = selected ? this.workshopsApi.update(selected.id, request) : this.workshopsApi.create(request);

        this.run(request$, workshop => {
            if (selected) {
                this.success.set('Workshop updated successfully.');
                this.refresh$.next(undefined);
            } else {
                void this.router.navigate(['/organizer', 'workshops', workshop.id]);
            }
        });
    }

    deleteWorkshop(): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || this.loading() || !this.canManageWorkshop(workshop)) {
            return;
        }
        if (!window.confirm(`Delete "${workshop.title}" and all its sessions and enrollments?`)) {
            return;
        }

        this.clearMessages();
        this.run(this.workshopsApi.remove(workshop.id), () => {
            void this.router.navigate(['/organizer']);
        });
    }

    editSession(session: WorkshopSession): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || this.loading() || !this.canManageWorkshop(workshop)) {
            return;
        }

        this.clearMessages();
        this.editingSessionId.set(session.id);
        this.sessionForm.setValue({ title: session.title, startsAt: session.startsAt, endsAt: session.endsAt });
    }

    resetSessionForm(): void {
        this.editingSessionId.set(null);
        this.sessionForm.reset();
    }

    saveSession(): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || this.loading() || !this.canManageWorkshop(workshop)) {
            return;
        }
        if (this.sessionForm.invalid) {
            this.sessionForm.markAllAsTouched();
            this.error.set('Complete all session fields correctly.');
            return;
        }

        const { title, startsAt, endsAt } = this.sessionForm.getRawValue();
        const start = new Date(startsAt);
        const end = new Date(endsAt);

        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
            this.error.set('The session end must be after its start.');
            return;
        }

        const request: SessionInput = { title: title.trim(), startsAt: start.toISOString(), endsAt: end.toISOString() };
        const sessionId = this.editingSessionId();
        this.clearMessages();
        const request$ = sessionId === null ? this.sessionsApi.create(workshop.id, request) : this.sessionsApi.update(workshop.id, sessionId, request);

        this.run(request$, () => {
            this.success.set(sessionId === null ? 'Session created successfully.' : 'Session updated successfully.');
            this.refresh$.next(undefined);
        });
    }

    deleteSession(session: WorkshopSession): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || this.loading() || !this.canManageWorkshop(workshop)) {
            return;
        }
        if (!window.confirm(`Delete session "${session.title}"?`)) {
            return;
        }

        this.clearMessages();
        this.run(this.sessionsApi.remove(workshop.id, session.id), () => {
            this.success.set('Session deleted successfully.');
            this.refresh$.next(undefined);
        });
    }

    private loadEditor(value: string | null): Observable<EditorResult> {
        const empty: EditorResult = { categories: [], management: null, creating: false, error: null };
        this.management.set(null);
        this.creatingWorkshop.set(false);
        this.resetSessionForm();
        this.error.set(null);
        this.loading.set(true);

        if (!this.canManage()) {
            return of({ ...empty, error: 'You no longer have access to this page.' });
        }
        const id = value === null ? null : Number(value);
        if (value !== null && (!/^[1-9]\d*$/.test(value) || !Number.isInteger(id) || Number(id) > 2147483647)) {
            return of({ ...empty, error: 'Invalid workshop ID.' });
        }

        const management$ = id === null ? of(null) : this.loadManagement(id);

        return forkJoin({ categories: this.categoriesApi.findAll(), management: management$ }).pipe(
            map((data): EditorResult => {
                if (data.management && !this.canManageWorkshop(data.management.workshop)) {
                    return { ...empty, error: 'You do not have permission to manage this workshop.' };
                }
                return { ...data, creating: id === null, error: null };
            }),
            catchError((error: HttpErrorResponse) => of({ ...empty, error: this.getErrorMessage(error) }))
        );
    }

    private loadManagement(workshopId: number): Observable<WorkshopManagement> {
        return forkJoin({
            workshop: this.workshopsApi.findOne(workshopId),
            sessions: this.sessionsApi.findAll(workshopId),
            participants: this.enrollmentsApi.findParticipants(workshopId)
        });
    }

    private applyManagement(data: WorkshopManagement): void {
        this.management.set(data);
        const { title, categoryId, capacity, description } = data.workshop;
        this.workshopForm.setValue({ title, categoryId, capacity, description });
        this.resetSessionForm();
    }

    private canManageWorkshop(workshop: Workshop): boolean {
        const user = this.auth.user();
        return !!user && (user.role === 'admin' || (user.role === 'organizer' && workshop.organizerId === user.id));
    }

    private run<T>(request$: Observable<T>, onSuccess: (data: T) => void): void {
        const token = this.auth.getValidAccessToken();
        const routeId = this.route.snapshot.paramMap.get('id');

        if (!token || !this.canManage() || this.busy() || this.loading()) {
            return;
        }

        this.busy.set(true);
        this.error.set(null);
        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: data => {
                this.busy.set(false);
                if (this.auth.accessToken() === token && this.canManage() && this.route.snapshot.paramMap.get('id') === routeId) {
                    onSuccess(data);
                }
            },
            error: (error: HttpErrorResponse) => {
                this.busy.set(false);
                if (this.auth.accessToken() === token && this.canManage() && this.route.snapshot.paramMap.get('id') === routeId) {
                    this.error.set(this.getErrorMessage(error));
                }
            }
        });
    }

    private getErrorMessage(error: HttpErrorResponse): string {
        const message = error.error?.message;
        if (Array.isArray(message)) {
            return message.join('. ');
        }
        if (typeof message === 'string') {
            return message;
        }
        if (error.status === 403) {
            return 'You do not have permission to perform this action.';
        }
        if (error.status === 404) {
            return 'Workshop or session not found.';
        }
        if (error.status === 409) {
            return 'The operation conflicts with existing workshop data.';
        }
        return 'The operation could not be confirmed. Refresh the dashboard before trying again.';
    }

    private clearMessages(): void {
        this.error.set(null);
        this.success.set(null);
    }
}
