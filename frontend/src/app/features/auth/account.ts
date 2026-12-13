import { Component, inject } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { EnrollmentsApiService } from '../workshops/enrollments-api.service';
import type { MyEnrollment } from '../workshops/workshop.model';

interface AccountEnrollmentsState {
    loading: boolean;
    enrollments: MyEnrollment[];
    userId: number | null;
    error: string | null;
}

const initialState: AccountEnrollmentsState = {
    loading: false,
    enrollments: [],
    userId: null,
    error: null
};

@Component({
    selector: 'app-account',
    imports: [RouterLink, AsyncPipe, DatePipe],
    templateUrl: './account.html',
    styleUrls: ['./auth-form.css', './account.css']
})
export class Account {
    readonly auth = inject(AuthService);
    private readonly enrollmentsApi = inject(EnrollmentsApiService);

    readonly enrollments$ = toObservable(this.auth.user).pipe(
        switchMap(user => {
            if (!user) {
                return of(initialState);
            }

            return this.enrollmentsApi.findMine().pipe(
                map((enrollments): AccountEnrollmentsState => ({
                    ...initialState,
                    enrollments,
                    userId: user.id
                })),
                catchError(() => of<AccountEnrollmentsState>({
                    ...initialState,
                    userId: user.id,
                    error: 'Failed to load your enrollments.'
                })),
                startWith({
                    ...initialState,
                    loading: true,
                    userId: user.id
                })
            );
        })
    );
}