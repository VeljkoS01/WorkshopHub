import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { authInterceptor } from './core/auth/auth.interceptor';
import { workshopsFeatureKey, workshopsReducer } from './features/workshops/store/workshops.reducer';
import { WorkshopsEffects } from './features/workshops/store/workshops.effects';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideStore({
            [workshopsFeatureKey]: workshopsReducer
        }),
        provideEffects(WorkshopsEffects),
        provideAppInitializer(() => inject(AuthService).restoreSession())
    ]
};