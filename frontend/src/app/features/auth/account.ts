import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
    selector: 'app-account',
    imports: [RouterLink],
    styleUrl: './auth-form.css',
    template: `
        <section class="auth-page">
            <div class="auth-card">
                <h1>My account</h1>

                @if (auth.user(); as user) {
                    <p>Name: {{ user.name }}</p>
                    <p>Email: {{ user.email }}</p>
                    <p>Role: {{ user.role }}</p>
                    <p>Status: {{ user.isActive ? 'Active' : 'Inactive' }}</p>
                } @else {
                    <p>Your session has ended.</p>
                    <p class="auth-footer">
                        <a routerLink="/login">Login again</a>
                    </p>
                }
            </div>
        </section>
    `
})
export class Account {
    readonly auth = inject(AuthService);
}