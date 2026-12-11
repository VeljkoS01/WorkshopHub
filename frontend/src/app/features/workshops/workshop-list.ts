import { Component, DestroyRef, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, merge, of, startWith, Subject } from 'rxjs';
import { Store } from '@ngrx/store';
import { WorkshopCard } from './workshop-card';
import { CategoriesApiService } from './categories-api.service';
import type { Category, WorkshopQuery } from './workshop.model';
import { loadWorkshops } from './store/workshops.actions';
import { selectWorkshopListViewModel } from './store/workshops.selectors';

interface CategoriesState {
    loading: boolean;
    categories: Category[];
    error: string | null;
}

function sameQuery(previous: WorkshopQuery, current: WorkshopQuery): boolean {
    return previous.search === current.search &&
        previous.categoryId === current.categoryId &&
        previous.organizerId === current.organizerId &&
        previous.availableOnly === current.availableOnly &&
        previous.sortBy === current.sortBy &&
        previous.sortOrder === current.sortOrder &&
        previous.page === current.page &&
        previous.limit === current.limit;
}

@Component({
    selector: 'app-workshop-list',
    imports: [AsyncPipe, ReactiveFormsModule, WorkshopCard],
    templateUrl: './workshop-list.html',
    styleUrl: './workshop-list.css'
})
export class WorkshopList implements OnInit {
    private readonly store = inject(Store);
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly categoriesApi = inject(CategoriesApiService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly pageRequests$ = new Subject<WorkshopQuery>();

    readonly state$ = this.store.select(selectWorkshopListViewModel);

    readonly filters = this.fb.group({
        search: '',
        categoryId: 0,
        availableOnly: false,
        sortBy: this.fb.control<NonNullable<WorkshopQuery['sortBy']>>('title'),
        sortOrder: this.fb.control<NonNullable<WorkshopQuery['sortOrder']>>('ASC'),
        limit: 10
    });

    readonly categories$ = this.categoriesApi.findAll().pipe(
        map((categories): CategoriesState => ({
            loading: false,
            categories,
            error: null
        })),
        catchError(() => of<CategoriesState>({
            loading: false,
            categories: [],
            error: 'Failed to load categories.'
        })),
        startWith<CategoriesState>({
            loading: true,
            categories: [],
            error: null
        })
    );

    ngOnInit(): void {
        merge(
            this.filters.valueChanges.pipe(
                map(() => this.buildQuery(1))
            ),
            this.pageRequests$
        ).pipe(
            debounceTime(300),
            startWith(this.buildQuery(1)),
            distinctUntilChanged(sameQuery),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(query => {
            this.store.dispatch(loadWorkshops({ query }));
        });
    }

    goToPage(page: number, query: WorkshopQuery, totalPages: number): void {
        if (totalPages < 1 || this.filtersChanged(query)) {
            return;
        }

        const target = Math.min(Math.max(1, page), totalPages);

        if (target === query.page) {
            return;
        }

        this.pageRequests$.next(this.buildQuery(target));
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
        const { search, categoryId, availableOnly, sortBy, sortOrder, limit } =
            this.filters.getRawValue();

        const normalizedSearch = search.trim();

        return {
            ...(normalizedSearch ? { search: normalizedSearch } : {}),
            ...(categoryId > 0 ? { categoryId } : {}),
            ...(availableOnly ? { availableOnly: true } : {}),
            sortBy,
            sortOrder,
            page,
            limit
        };
    }
}