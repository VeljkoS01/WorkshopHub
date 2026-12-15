import { Component, DestroyRef, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, merge, of, startWith, Subject } from 'rxjs';
import { Store } from '@ngrx/store';
import { AuthService } from '../../../../core/auth/auth.service';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { UsersApiService } from '../../../admin/services/users-api.service';
import { WorkshopCard } from '../../components/workshop-card/workshop-card';
import { CategoriesApiService } from '../../services/categories-api.service';
import type { Category, WorkshopQuery } from '../../models/workshop.model';
import { loadWorkshops } from '../../store/workshops.actions';
import { selectWorkshopListViewModel } from '../../store/workshops.selectors';

interface CategoriesState {
    loading: boolean;
    categories: Category[];
    error: string | null;
}

function sameQuery(previous: WorkshopQuery, current: WorkshopQuery): boolean {
    return (previous.search ?? '') === (current.search ?? '') &&
        previous.categoryId === current.categoryId &&
        previous.organizerId === current.organizerId &&
        (previous.availableOnly ?? false) === (current.availableOnly ?? false) &&
        previous.sortBy === current.sortBy &&
        previous.sortOrder === current.sortOrder &&
        previous.page === current.page &&
        previous.limit === current.limit;
}

@Component({
    selector: 'app-workshop-list',
    imports: [AsyncPipe, ReactiveFormsModule, WorkshopCard, RouterLink, Pagination],
    templateUrl: './workshop-list.html',
    styleUrl: './workshop-list.css'
})
export class WorkshopList implements OnInit {
    private readonly store = inject(Store);
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly categoriesApi = inject(CategoriesApiService);
    private readonly usersApi = inject(UsersApiService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly route = inject(ActivatedRoute);
    private readonly pageRequests$ = new Subject<WorkshopQuery>();

    readonly auth = inject(AuthService);
    readonly management = this.route.snapshot.data['management'] === true;
    readonly state$ = this.store.select(selectWorkshopListViewModel);
    readonly filters = this.fb.group({
        search: '',
        categoryId: 0,
        organizerId: 0,
        availableOnly: false,
        sortBy: this.fb.control<NonNullable<WorkshopQuery['sortBy']>>('title'),
        sortOrder: this.fb.control<NonNullable<WorkshopQuery['sortOrder']>>('ASC'),
        limit: 9
    });

    readonly categories$ = this.categoriesApi.findAll().pipe(
        map((categories): CategoriesState => ({ loading: false, categories, error: null })),
        catchError(() => of<CategoriesState>({ loading: false, categories: [], error: 'Failed to load categories.' })),
        startWith({ loading: true, categories: [], error: null } as CategoriesState)
    );

    readonly organizers$ = this.management && this.auth.user()?.role === 'admin'
        ? this.usersApi.findAll().pipe(
            map(users => ({ users: users.filter(user => user.role === 'organizer' || user.role === 'admin'), error: null })),
            catchError(() => of({ users: [], error: 'Failed to load organizers.' }))
        )
        : of({ users: [], error: null });

    ngOnInit(): void {
        merge(
            this.filters.valueChanges.pipe(debounceTime(250), map(() => this.buildQuery(1))),
            this.pageRequests$
        ).pipe(
            startWith(this.buildQuery(1)),
            distinctUntilChanged(sameQuery),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(query => this.store.dispatch(loadWorkshops({ query })));
    }

    toggleSortOrder(): void {
        const control = this.filters.controls.sortOrder;
        control.setValue(control.value === 'ASC' ? 'DESC' : 'ASC');
    }

    goToPage(page: number, query: WorkshopQuery, totalPages: number): void {
        if (totalPages < 1 || this.filtersChanged(query)) {
            return;
        }

        const target = Math.min(Math.max(1, page), totalPages, 100000);

        if (target !== query.page) {
            this.pageRequests$.next(this.buildQuery(target));
        }
    }

    resetFilters(): void {
        this.filters.reset();
    }

    retry(query: WorkshopQuery): void {
        if (!this.filtersChanged(query)) {
            this.store.dispatch(loadWorkshops({ query }));
        }
    }

    filtersChanged(query: WorkshopQuery): boolean {
        return !sameQuery(this.buildQuery(query.page ?? 1), query);
    }

    private buildQuery(page: number): WorkshopQuery {
        const { search, categoryId, organizerId, availableOnly, sortBy, sortOrder, limit } = this.filters.getRawValue();
        const user = this.auth.user();
        const normalizedSearch = search.trim();
        const ownerId = !this.management ? 0 : user?.role === 'organizer' ? user.id : user?.role === 'admin' ? organizerId : 0;

        return {
            ...(normalizedSearch ? { search: normalizedSearch } : {}),
            ...(categoryId > 0 ? { categoryId } : {}),
            ...(ownerId > 0 ? { organizerId: ownerId } : {}),
            ...(availableOnly ? { availableOnly: true } : {}),
            sortBy,
            sortOrder,
            page,
            limit
        };
    }
}
