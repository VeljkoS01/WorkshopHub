import { createReducer, on } from '@ngrx/store';
import type { PaginatedWorkshops, WorkshopQuery } from '../models/workshop.model';
import { loadWorkshops, loadWorkshopsSuccess, loadWorkshopsFailure } from './workshops.actions';

export const workshopsFeatureKey = 'workshops';

export interface WorkshopsState {
    loading: boolean;
    result: PaginatedWorkshops | null;
    error: string | null;
    query: WorkshopQuery;
}

export const initialState: WorkshopsState = {
    loading: false,
    result: null,
    error: null,
    query: {
        page: 1,
        limit: 9,
        sortBy: 'title',
        sortOrder: 'ASC'
    }
};

export const workshopsReducer = createReducer(
    initialState,
    on(loadWorkshops, (state, { query }) => ({
        ...state,
        loading: true,
        result: null,
        error: null,
        query
    })),
    on(loadWorkshopsSuccess, (state, { result }) => ({
        ...state,
        loading: false,
        result,
        error: null
    })),
    on(loadWorkshopsFailure, (state, { error }) => ({
        ...state,
        loading: false,
        result: null,
        error
    }))
);