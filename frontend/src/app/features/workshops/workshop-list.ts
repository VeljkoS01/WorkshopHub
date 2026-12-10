import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { catchError, map, of, startWith } from 'rxjs';
import { WorkshopsApiService } from './workshops-api.service';
import { WorkshopCard } from './workshop-card';
import type { PaginatedWorkshops } from './workshop.model';

interface WorkshopListState {
    loading: boolean;
    result: PaginatedWorkshops | null;
    error: string | null;
}

const initialState: WorkshopListState = {
    loading: true,
    result: null,
    error: null
};

@Component({
    selector: 'app-workshop-list',
    imports: [AsyncPipe, WorkshopCard],
    templateUrl: './workshop-list.html',
    styleUrl: './workshop-list.css'
})
export class WorkshopList {
    private readonly workshopsApi = inject(WorkshopsApiService);

    readonly state$ = this.workshopsApi.findAll().pipe(
        map((result): WorkshopListState => ({
            loading: false,
            result,
            error: null
        })),
        catchError(() => of<WorkshopListState>({
            loading: false,
            result: null,
            error: 'Failed to load workshops.'
        })),
        startWith(initialState)
    );
}