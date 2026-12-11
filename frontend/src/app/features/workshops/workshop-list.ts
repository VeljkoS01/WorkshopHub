import { Component, DestroyRef, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { WorkshopsApiService } from './workshops-api.service';
import { WorkshopCard } from './workshop-card';
import { loadWorkshops, loadWorkshopsSuccess, loadWorkshopsFailure } from './store/workshops.actions';
import { selectWorkshopListViewModel } from './store/workshops.selectors';

@Component({
    selector: 'app-workshop-list',
    imports: [AsyncPipe, WorkshopCard],
    templateUrl: './workshop-list.html',
    styleUrl: './workshop-list.css'
})
export class WorkshopList implements OnInit {
    private readonly store = inject(Store);
    private readonly workshopsApi = inject(WorkshopsApiService);
    private readonly destroyRef = inject(DestroyRef);

    readonly state$ = this.store.select(selectWorkshopListViewModel);

    ngOnInit(): void {
        this.store.dispatch(loadWorkshops());

        this.workshopsApi.findAll().pipe(
            takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: result => {
                this.store.dispatch(loadWorkshopsSuccess({ result }));
            },
            error: () => {
                this.store.dispatch(loadWorkshopsFailure({
                    error: 'Failed to load workshops.'
                }));
            }
        });
    }
}