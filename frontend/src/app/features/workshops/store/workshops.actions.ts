import { createAction, props } from '@ngrx/store';
import type { PaginatedWorkshops } from '../workshop.model';

export const loadWorkshops = createAction(
    '[Workshops Page] Load Workshops'
);

export const loadWorkshopsSuccess = createAction(
    '[Workshops API] Load Workshops Success',
    props<{ result: PaginatedWorkshops }>()
);

export const loadWorkshopsFailure = createAction(
    '[Workshops API] Load Workshops Failure',
    props<{ error: string }>()
);