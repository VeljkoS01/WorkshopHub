export interface Category {
    id: number;
    name: string;
}

export interface Workshop {
    id: number;
    organizerId: number;
    title: string;
    categoryId: number;
    category: Category;
    capacity: number;
    enrolled: number;
    description: string;
}

export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface PaginatedWorkshops {
    data: Workshop[];
    meta: PaginationMeta;
}

export interface WorkshopQuery {
    search?: string;
    categoryId?: number;
    organizerId?: number;
    availableOnly?: boolean;
    sortBy?: 'id' | 'title' | 'capacity' | 'enrolled';
    sortOrder?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
}