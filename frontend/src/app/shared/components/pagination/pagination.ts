import { Component, computed, input, output } from '@angular/core';

@Component({
    selector: 'app-pagination',
    templateUrl: './pagination.html',
    styleUrl: './pagination.css'
})
export class Pagination {
    readonly page = input.required<number>();
    readonly totalPages = input.required<number>();
    readonly disabled = input(false);
    readonly pageChange = output<number>();
    readonly pages = computed(() => {
        const total = this.totalPages();
        const start = Math.max(1, Math.min(this.page() - 2, total - 4));
        const end = Math.min(total, start + 4);

        return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
    });

    goTo(page: number): void {
        if (!this.disabled() && page !== this.page() && page >= 1 && page <= this.totalPages()) {
            this.pageChange.emit(page);
        }
    }
}
