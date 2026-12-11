import { createReducer, on } from '@ngrx/store';
import type { PaginatedWorkshops } from '../workshop.model';
import { loadWorkshops, loadWorkshopsSuccess, loadWorkshopsFailure } from './workshops.actions';

export const workshopsFeatureKey = 'workshops';

export interface WorkshopsState {
    loading: boolean;
    result: PaginatedWorkshops | null;
    error: string | null;
}

export const initialState: WorkshopsState = {
    loading: false,
    result: null,
    error: null
};

export const workshopsReducer = createReducer(
    initialState,
    on(loadWorkshops, state => ({
        ...state,
        loading: true,
        result: null,
        error: null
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