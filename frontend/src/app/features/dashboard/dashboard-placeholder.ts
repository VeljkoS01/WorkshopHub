import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
    selector: 'app-dashboard-placeholder',
    imports: [RouterLink],
    template: `
        <h1>{{ title }}</h1>

        @if (auth.user(); as user) {
            <p>Welcome, {{ user.name }}.</p>
            <p>This dashboard is under development.</p>
        } @else {
            <p>Your session has ended.</p>
            <a routerLink="/login">Login again</a>
        }
    `
})
export class DashboardPlaceholder {
    readonly auth = inject(AuthService);
    readonly title = inject(ActivatedRoute).snapshot.data['title'] as string;
}