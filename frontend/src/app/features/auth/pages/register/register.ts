import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
    selector: 'app-register',
    imports: [ReactiveFormsModule, RouterLink],
    templateUrl: './register.html',
    styleUrl: '../../styles/auth-form.css'
})
export class Register {
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly auth = inject(AuthService);
    private readonly destroyRef = inject(DestroyRef);

    readonly pending = signal(false);
    readonly error = signal<string | null>(null);
    readonly registered = signal(false);
    readonly showPassword = signal(false);

    readonly form = this.fb.group({
        name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
        email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
        password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]]
    });

    submit(): void {
        if (this.pending() || this.registered()) {
            return;
        }

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        this.error.set(null);
        this.pending.set(true);

        const { name, email, password } = this.form.getRawValue();

        this.auth.register({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password
        }).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.pending.set(false))
        ).subscribe({
            next: () => {
                this.registered.set(true);
                this.form.reset();
            },
            error: (error: HttpErrorResponse) => {
                if (error.status === 409) {
                    this.error.set('This email is already registered.');
                } else if (error.status === 400) {
                    this.error.set('Invalid registration data. Check the form and password length.');
                } else {
                    this.error.set('Registration failed. Please try again.');
                }
            }
        });
    }
}