import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap } from 'rxjs';
import { WorkshopsApiService } from '../services/workshops-api.service';
import { loadWorkshops, loadWorkshopsSuccess, loadWorkshopsFailure } from './workshops.actions';

@Injectable()
export class WorkshopsEffects {
    private readonly actions$ = inject(Actions);
    private readonly workshopsApi = inject(WorkshopsApiService);

    readonly loadWorkshops$ = createEffect(() =>
        this.actions$.pipe(
            ofType(loadWorkshops),
            switchMap(({ query }) =>
                this.workshopsApi.findAll(query).pipe(
                    map(result => loadWorkshopsSuccess({ result })),
                    catchError(() => of(loadWorkshopsFailure({
                        error: 'Failed to load workshops.'
                    })))
                )
            )
        )
    );
}