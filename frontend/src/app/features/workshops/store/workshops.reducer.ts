import { createEntityAdapter } from '@ngrx/entity';
import type { EntityState } from '@ngrx/entity';
import { createReducer, on } from '@ngrx/store';
import type { PaginationMeta, Workshop, WorkshopQuery } from '../models/workshop.model';
import { loadWorkshops, loadWorkshopsSuccess, loadWorkshopsFailure } from './workshops.actions';

export const workshopsFeatureKey = 'workshops';

export interface WorkshopsState extends EntityState<Workshop> {
    loading: boolean;
    meta: PaginationMeta | null;
    error: string | null;
    query: WorkshopQuery;
}

export const workshopsAdapter = createEntityAdapter<Workshop>();

export const initialState: WorkshopsState = workshopsAdapter.getInitialState({
    loading: false,
    meta: null,
    error: null,
    query: {
        page: 1,
        limit: 9,
        sortBy: 'title',
        sortOrder: 'ASC'
    }
});

export const workshopsReducer = createReducer(
    initialState,
    on(loadWorkshops, (state, { query }) => workshopsAdapter.removeAll({
        ...state,
        loading: true,
        meta: null,
        error: null,
        query
    })),
    on(loadWorkshopsSuccess, (state, { result }) => workshopsAdapter.setAll(result.data, {
        ...state,
        loading: false,
        meta: result.meta,
        error: null
    })),
    on(loadWorkshopsFailure, (state, { error }) => workshopsAdapter.removeAll({
        ...state,
        loading: false,
        meta: null,
        error
    }))
);
