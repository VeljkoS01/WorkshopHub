import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { Navigation } from './shared/components/navigation/navigation';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, Navigation],
    templateUrl: './app.html',
    styleUrl: './app.css'
})
export class App {
    private readonly router = inject(Router);
    readonly auth = inject(AuthService);

    logout(): void {
        this.auth.logout();
        void this.router.navigateByUrl('/workshops');
    }
}