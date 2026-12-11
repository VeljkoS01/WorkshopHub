import { createFeatureSelector, createSelector } from '@ngrx/store';
import { workshopsFeatureKey } from './workshops.reducer';
import type { WorkshopsState } from './workshops.reducer';

export const selectWorkshopsState = createFeatureSelector<WorkshopsState>(
    workshopsFeatureKey
);

export const selectWorkshopsLoading = createSelector(
    selectWorkshopsState,
    state => state.loading
);

export const selectWorkshopsResult = createSelector(
    selectWorkshopsState,
    state => state.result
);

export const selectWorkshopsError = createSelector(
    selectWorkshopsState,
    state => state.error
);

export const selectWorkshopsQuery = createSelector(
    selectWorkshopsState,
    state => state.query
);

export const selectWorkshopListViewModel = createSelector(
    selectWorkshopsLoading,
    selectWorkshopsResult,
    selectWorkshopsError,
    selectWorkshopsQuery,
    (loading, result, error, query) => ({
        loading,
        workshops: result?.data ?? [],
        total: result?.meta.total ?? 0,
        page: result?.meta.page ?? query.page ?? 1,
        limit: result?.meta.limit ?? query.limit ?? 10,
        totalPages: result?.meta.totalPages ?? 0,
        error,
        query
    })
);