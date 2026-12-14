import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
    selector: 'app-login',
    imports: [ReactiveFormsModule, RouterLink],
    templateUrl: './login.html',
    styleUrl: '../../styles/auth-form.css'
})
export class Login {
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    readonly pending = signal(false);
    readonly error = signal<string | null>(null);
    readonly showPassword = signal(false);

    readonly form = this.fb.group({
        email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
        password: ['', [Validators.required, Validators.maxLength(72)]],
        rememberMe: [false]
    });

    submit(): void {
        if (this.pending()) {
            return;
        }

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        this.error.set(null);
        this.pending.set(true);

        const { email, password, rememberMe } = this.form.getRawValue();

        this.auth.login({
            email: email.trim().toLowerCase(),
            password
        }, rememberMe).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.pending.set(false))
        ).subscribe({
            next: () => {
                void this.router.navigateByUrl('/workshops');
            },
            error: (error: HttpErrorResponse) => {
                if (error.status === 401) {
                    this.error.set('Invalid email or password.');
                } else if (error.status === 400) {
                    this.error.set('Invalid login data. Check your credentials.');
                } else {
                    this.error.set('Login failed. Please try again.');
                }
            }
        });
    }
}