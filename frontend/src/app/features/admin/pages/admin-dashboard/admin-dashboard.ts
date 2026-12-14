import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import type { Observable } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import type { User, UserRole } from '../../../../core/auth/auth.model';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import { CategoriesApiService } from '../../../workshops/services/categories-api.service';
import type { Category } from '../../../workshops/models/workshop.model';
import { UsersApiService } from '../../services/users-api.service';

@Component({
    selector: 'app-admin-dashboard',
    imports: [ReactiveFormsModule, DatePipe, RouterLink, Pagination],
    templateUrl: './admin-dashboard.html',
    styleUrl: './admin-dashboard.css'
})
export class AdminDashboard implements OnInit {
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly destroyRef = inject(DestroyRef);
    private readonly usersApi = inject(UsersApiService);
    private readonly categoriesApi = inject(CategoriesApiService);

    readonly auth = inject(AuthService);
    readonly roles: UserRole[] = ['student', 'organizer', 'admin'];
    readonly users = signal<User[]>([]);
    readonly categories = signal<Category[]>([]);
    readonly busy = signal(false);
    readonly loaded = signal(false);
    readonly error = signal<string | null>(null);
    readonly success = signal<string | null>(null);
    readonly search = signal('');
    readonly roleFilter = signal('all');
    readonly statusFilter = signal('all');
    readonly pageSize = signal(10);
    readonly page = signal(1);
    readonly editingCategoryId = signal<number | null>(null);

    readonly isAdmin = computed(() => this.auth.user()?.role === 'admin');
    readonly activeUsers = computed(() => this.users().filter(user => user.isActive).length);
    readonly activeAdmins = computed(() => this.users().filter(user => user.isActive && user.role === 'admin').length);
    readonly filteredUsers = computed(() => {
        const search = this.search().trim().toLowerCase();
        const role = this.roleFilter();
        const status = this.statusFilter();

        return this.users().filter(user => {
            const matchesSearch = user.name.toLowerCase().includes(search) || user.email.toLowerCase().includes(search);
            const matchesRole = role === 'all' || user.role === role;
            const matchesStatus = status === 'all' || (status === 'active' && user.isActive) || (status === 'inactive' && !user.isActive);

            return matchesSearch && matchesRole && matchesStatus;
        });
    });

    readonly totalPages = computed(() => Math.ceil(this.filteredUsers().length / this.pageSize()));
    readonly currentPage = computed(() => Math.min(this.page(), Math.max(1, this.totalPages())));
    readonly visibleUsers = computed(() => {
        const start = (this.currentPage() - 1) * this.pageSize();
        return this.filteredUsers().slice(start, start + this.pageSize());
    });

    readonly categoryForm = this.fb.group({
        name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(30)]]
    });

    ngOnInit(): void {
        this.loadData();
    }

    loadData(): void {
        if (this.busy() || !this.isAdmin()) {
            return;
        }

        this.loaded.set(false);
        this.users.set([]);
        this.categories.set([]);

        this.run(forkJoin({ users: this.usersApi.findAll(), categories: this.categoriesApi.findAll() }), data => {
            this.users.set(data.users);
            this.categories.set(data.categories);
            this.page.set(this.currentPage());
            this.loaded.set(true);
        });
    }

    refresh(): void {
        this.clearMessages();
        this.resetCategoryForm();
        this.loadData();
    }

    setSearch(value: string): void {
        this.search.set(value);
        this.page.set(1);
    }

    setRoleFilter(value: string): void {
        this.roleFilter.set(value);
        this.page.set(1);
    }

    setStatusFilter(value: string): void {
        this.statusFilter.set(value);
        this.page.set(1);
    }

    setPageSize(value: string): void {
        const size = Number(value);

        if ([5, 10, 20].includes(size)) {
            this.pageSize.set(size);
            this.page.set(1);
        }
    }

    setPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.page.set(page);
        }
    }

    resetFilters(): void {
        this.search.set('');
        this.roleFilter.set('all');
        this.statusFilter.set('all');
        this.pageSize.set(10);
        this.page.set(1);
    }

    canModifyUser(user: User): boolean {
        return this.isAdmin() && user.id !== this.auth.user()?.id;
    }

    changeRole(user: User, value: string): void {
        if (this.busy() || !this.loaded() || !this.canModifyUser(user)) {
            return;
        }

        const role = this.roles.find(item => item === value);

        if (!role || role === user.role) {
            return;
        }

        if (user.role === 'admin' && user.isActive && this.activeAdmins() <= 1) {
            this.error.set('The last active administrator cannot be demoted.');
            return;
        }

        if (!window.confirm(`Change ${user.name}'s role to ${role}?`)) {
            return;
        }

        this.clearMessages();
        this.run(this.usersApi.updateRole(user.id, role), () => {
            this.success.set(`${user.name}'s role updated successfully.`);
            this.loadData();
        });
    }

    toggleStatus(user: User): void {
        if (this.busy() || !this.loaded() || !this.canModifyUser(user)) {
            return;
        }

        if (user.role === 'admin' && user.isActive && this.activeAdmins() <= 1) {
            this.error.set('The last active administrator cannot be deactivated.');
            return;
        }

        const isActive = !user.isActive;
        const action = isActive ? 'Activate' : 'Deactivate';

        if (!window.confirm(`${action} ${user.name}'s account?`)) {
            return;
        }

        this.clearMessages();
        this.run(this.usersApi.updateStatus(user.id, isActive), () => {
            this.success.set(`${user.name}'s account ${isActive ? 'activated' : 'deactivated'}.`);
            this.loadData();
        });
    }

    editCategory(category: Category): void {
        if (this.busy() || !this.loaded() || !this.isAdmin()) {
            return;
        }

        this.clearMessages();
        this.editingCategoryId.set(category.id);
        this.categoryForm.reset({ name: category.name });
    }

    resetCategoryForm(): void {
        this.editingCategoryId.set(null);
        this.categoryForm.reset();
    }

    saveCategory(): void {
        if (this.busy() || !this.loaded() || !this.isAdmin()) {
            return;
        }

        if (this.categoryForm.invalid) {
            this.categoryForm.markAllAsTouched();
            this.error.set('Enter a valid category name.');
            return;
        }

        const name = this.categoryForm.getRawValue().name.trim().toLowerCase();
        const id = this.editingCategoryId();

        this.clearMessages();
        const request$ = id === null ? this.categoriesApi.create(name) : this.categoriesApi.update(id, name);

        this.run(request$, () => {
            this.success.set(id === null ? 'Category created successfully.' : 'Category updated successfully.');
            this.resetCategoryForm();
            this.loadData();
        });
    }

    deleteCategory(category: Category): void {
        if (this.busy() || !this.loaded() || !this.isAdmin() || !window.confirm(`Delete category "${category.name}"?`)) {
            return;
        }

        this.clearMessages();
        this.run(this.categoriesApi.remove(category.id), () => {
            this.success.set('Category deleted successfully.');
            if (this.editingCategoryId() === category.id) {
                this.resetCategoryForm();
            }
            this.loadData();
        });
    }

    private run<T>(request$: Observable<T>, onSuccess: (data: T) => void): void {
        const token = this.auth.getValidAccessToken();

        if (!token || !this.isAdmin() || this.busy()) {
            return;
        }

        this.busy.set(true);
        this.error.set(null);
        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: data => {
                this.busy.set(false);
                if (this.auth.accessToken() === token && this.isAdmin()) {
                    onSuccess(data);
                }
            },
            error: (error: HttpErrorResponse) => {
                this.busy.set(false);
                if (this.auth.accessToken() === token && this.isAdmin()) {
                    this.error.set(this.getErrorMessage(error));
                }
            }
        });
    }

    private getErrorMessage(error: HttpErrorResponse): string {
        const message = error.error?.message;

        if (Array.isArray(message)) {
            return message.join('. ');
        }
        if (typeof message === 'string') {
            return message;
        }
        if (error.status === 403) {
            return 'You do not have permission to perform this action.';
        }
        if (error.status === 409) {
            return 'The operation conflicts with existing data.';
        }
        return 'The operation could not be confirmed. Refresh the dashboard before trying again.';
    }

    private clearMessages(): void {
        this.error.set(null);
        this.success.set(null);
    }
}
