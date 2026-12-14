import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { EnrollmentsApiService } from '../../../workshops/services/enrollments-api.service';

@Component({
    selector: 'app-account',
    imports: [RouterLink, AsyncPipe],
    templateUrl: './account.html',
    styleUrl: './account.css'
})
export class Account {
    readonly auth = inject(AuthService);
    private readonly enrollmentsApi = inject(EnrollmentsApiService);

    readonly legacyEnrollments$ = toObservable(this.auth.user).pipe(
        switchMap(user => {
            if (!user || user.role === 'student') {
                return of(null);
            }
            return this.enrollmentsApi.findMine().pipe(
                map(enrollments => ({ userId: user.id, hasEnrollments: enrollments.length > 0 })),
                catchError(() => of(null))
            );
        })
    );
}
