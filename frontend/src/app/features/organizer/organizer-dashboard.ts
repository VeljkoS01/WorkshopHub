import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import type { Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { WorkshopsApiService } from '../workshops/workshops-api.service';
import { CategoriesApiService } from '../workshops/categories-api.service';
import { SessionsApiService } from '../workshops/sessions-api.service';
import { EnrollmentsApiService } from '../workshops/enrollments-api.service';
import type { Workshop, Category, WorkshopSession, WorkshopParticipant, WorkshopInput, SessionInput, WorkshopQuery, PaginatedWorkshops } from '../workshops/workshop.model';

interface WorkshopManagement {
    workshop: Workshop;
    sessions: WorkshopSession[];
    participants: WorkshopParticipant[];
}

@Component({
    selector: 'app-organizer-dashboard',
    imports: [ReactiveFormsModule, DatePipe, RouterLink],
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

    readonly auth = inject(AuthService);
    readonly busy = signal(false);
    readonly error = signal<string | null>(null);
    readonly success = signal<string | null>(null);
    readonly result = signal<PaginatedWorkshops | null>(null);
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
        this.loadPage();
    }

    loadPage(page = 1, selectedId: number | null = null): void {
        const user = this.auth.user();

        if (!user || !this.canManage() || this.busy()) {
            return;
        }

        const query: WorkshopQuery = {
            page,
            limit: 10,
            sortBy: 'title',
            sortOrder: 'ASC',
            ...(user.role === 'organizer' ? { organizerId: user.id } : {})
        };

        this.result.set(null);
        this.management.set(null);
        this.creatingWorkshop.set(false);

        const management$ = selectedId === null
            ? of(null)
            : this.loadManagement(selectedId);

        this.run(forkJoin({
            result: this.workshopsApi.findAll(query),
            categories: this.categoriesApi.findAll(),
            management: management$
        }), data => {
            this.result.set(data.result);
            this.categories.set(data.categories);

            if (data.management) {
                this.applyManagement(data.management);
            }
        });
    }

    openWorkshop(workshop: Workshop): void {
        if (this.busy() || !this.canManageWorkshop(workshop)) {
            return;
        }

        this.clearMessages();
        this.management.set(null);
        this.creatingWorkshop.set(false);

        this.run(this.loadManagement(workshop.id), data => {
            this.applyManagement(data);
        });
    }

    startCreateWorkshop(): void {
        if (this.busy() || !this.canManage()) {
            return;
        }

        this.clearMessages();
        this.management.set(null);
        this.creatingWorkshop.set(true);
        this.workshopForm.reset();
    }

    closeEditor(): void {
        if (this.busy()) {
            return;
        }

        this.management.set(null);
        this.creatingWorkshop.set(false);
        this.workshopForm.reset();
        this.resetSessionForm();
        this.clearMessages();
    }

    saveWorkshop(): void {
        if (this.busy() || !this.canManage()) {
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

        const request: WorkshopInput = {
            title: title.trim(),
            categoryId,
            capacity,
            description: description.trim()
        };

        this.clearMessages();

        const request$ = selected
            ? this.workshopsApi.update(selected.id, request)
            : this.workshopsApi.create(request);

        this.run(request$, workshop => {
            this.success.set(selected
                ? 'Workshop updated successfully.'
                : 'Workshop created successfully.');

            this.loadPage(1, workshop.id);
        });
    }

    deleteWorkshop(): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || !this.canManageWorkshop(workshop)) {
            return;
        }

        if (!window.confirm(`Delete "${workshop.title}" and all its sessions and enrollments?`)) {
            return;
        }

        this.clearMessages();

        this.run(this.workshopsApi.remove(workshop.id), () => {
            this.success.set('Workshop deleted successfully.');
            this.loadPage();
        });
    }

    editSession(session: WorkshopSession): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || !this.canManageWorkshop(workshop)) {
            return;
        }

        this.clearMessages();
        this.editingSessionId.set(session.id);

        this.sessionForm.setValue({
            title: session.title,
            startsAt: this.toLocalDateTime(session.startsAt),
            endsAt: this.toLocalDateTime(session.endsAt)
        });
    }

    resetSessionForm(): void {
        this.editingSessionId.set(null);
        this.sessionForm.reset();
    }

    saveSession(): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || !this.canManageWorkshop(workshop)) {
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

        const request: SessionInput = {
            title: title.trim(),
            startsAt: start.toISOString(),
            endsAt: end.toISOString()
        };

        const sessionId = this.editingSessionId();

        this.clearMessages();

        const request$ = sessionId === null
            ? this.sessionsApi.create(workshop.id, request)
            : this.sessionsApi.update(workshop.id, sessionId, request);

        this.run(request$, () => {
            this.success.set(sessionId === null
                ? 'Session created successfully.'
                : 'Session updated successfully.');

            this.loadPage(this.result()?.meta.page ?? 1, workshop.id);
        });
    }

    deleteSession(session: WorkshopSession): void {
        const workshop = this.management()?.workshop;

        if (!workshop || this.busy() || !this.canManageWorkshop(workshop)) {
            return;
        }

        if (!window.confirm(`Delete session "${session.title}"?`)) {
            return;
        }

        this.clearMessages();

        this.run(this.sessionsApi.remove(workshop.id, session.id), () => {
            this.success.set('Session deleted successfully.');
            this.loadPage(this.result()?.meta.page ?? 1, workshop.id);
        });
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
        this.creatingWorkshop.set(false);

        const { title, categoryId, capacity, description } = data.workshop;

        this.workshopForm.setValue({
            title,
            categoryId,
            capacity,
            description
        });

        this.resetSessionForm();
    }

    private canManageWorkshop(workshop: Workshop): boolean {
        const user = this.auth.user();

        return !!user && (
            user.role === 'admin' ||
            (user.role === 'organizer' && workshop.organizerId === user.id)
        );
    }

    private run<T>(request$: Observable<T>, onSuccess: (data: T) => void): void {
        const token = this.auth.getValidAccessToken();

        if (!token || !this.canManage()) {
            return;
        }

        this.busy.set(true);
        this.error.set(null);

        request$.pipe(
            takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: data => {
                this.busy.set(false);

                if (this.auth.accessToken() === token) {
                    onSuccess(data);
                }
            },
            error: (error: HttpErrorResponse) => {
                this.busy.set(false);

                if (this.auth.accessToken() === token) {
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

        if (error.status === 409) {
            return 'The operation conflicts with existing workshop data.';
        }

        return 'The operation could not be confirmed. Refresh the dashboard before trying again.';
    }

    private toLocalDateTime(value: string): string {
        const date = new Date(value);
        const offset = date.getTimezoneOffset() * 60000;

        return new Date(date.getTime() - offset).toISOString().slice(0, 19);
    }

    private clearMessages(): void {
        this.error.set(null);
        this.success.set(null);
    }
}