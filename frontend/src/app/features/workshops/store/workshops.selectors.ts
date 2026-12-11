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

export const selectWorkshopListViewModel = createSelector(
    selectWorkshopsLoading,
    selectWorkshopsResult,
    selectWorkshopsError,
    (loading, result, error) => ({
        loading,
        workshops: result?.data ?? [],
        total: result?.meta.total ?? 0,
        error
    })
);