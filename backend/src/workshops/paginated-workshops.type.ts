import type { WorkshopEntity } from './workshop.entity.js';

export interface PaginationMeta {

    total: number;

    page: number;

    limit: number;

    totalPages: number;
}

export interface PaginatedWorkshops {

    data: WorkshopEntity[];

    meta: PaginationMeta;
}