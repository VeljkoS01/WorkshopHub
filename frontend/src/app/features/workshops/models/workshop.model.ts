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

export interface WorkshopSession {
    id: number;
    title: string;
    workshopId: number;
    startsAt: string;
    endsAt: string;
}

export interface Enrollment {
    id: number;
    studentId: number;
    workshopId: number;
    createdAt: string;
}

export interface MyEnrollment {
    id: number;
    workshopId: number;
    createdAt: string;
    workshop: Pick<Workshop, 'id' | 'title' | 'capacity' | 'enrolled' | 'description' | 'categoryId'>;
}

export interface WorkshopInput {
    title: string;
    categoryId: number;
    capacity: number;
    description: string;
}

export interface SessionInput {
    title: string;
    startsAt: string;
    endsAt: string;
}

export interface WorkshopParticipant {
    id: number;
    workshopId: number;
    studentId: number;
    studentName: string;
    createdAt: string;
}