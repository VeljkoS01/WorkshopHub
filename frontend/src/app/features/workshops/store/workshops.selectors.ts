import { createFeatureSelector, createSelector } from '@ngrx/store';
import { workshopsAdapter, workshopsFeatureKey } from './workshops.reducer';
import type { WorkshopsState } from './workshops.reducer';

export const selectWorkshopsState = createFeatureSelector<WorkshopsState>(
    workshopsFeatureKey
);

const { selectAll } = workshopsAdapter.getSelectors();

export const selectAllWorkshops = createSelector(
    selectWorkshopsState,
    selectAll
);

export const selectWorkshopsLoading = createSelector(
    selectWorkshopsState,
    state => state.loading
);

export const selectWorkshopsMeta = createSelector(
    selectWorkshopsState,
    state => state.meta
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
    selectAllWorkshops,
    selectWorkshopsMeta,
    selectWorkshopsError,
    selectWorkshopsQuery,
    (loading, workshops, meta, error, query) => ({
        loading,
        workshops,
        total: meta?.total ?? 0,
        page: meta?.page ?? query.page ?? 1,
        limit: meta?.limit ?? query.limit ?? 9,
        totalPages: meta?.totalPages ?? 0,
        error,
        query
    })
);
