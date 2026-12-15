import type { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guards';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'workshops',
        pathMatch: 'full'
    },
    {
        path: 'workshops',
        loadComponent: () => import('./features/workshops/pages/workshop-list/workshop-list').then(m => m.WorkshopList)
    },
    {
        path: 'workshops/:id',
        loadComponent: () => import('./features/workshops/pages/workshop-details/workshop-details').then(m => m.WorkshopDetails)
    },
    {
        path: 'login',
        loadComponent: () => import('./features/auth/pages/login/login').then(m => m.Login),
        canActivate: [guestGuard]
    },
    {
        path: 'register',
        loadComponent: () => import('./features/auth/pages/register/register').then(m => m.Register),
        canActivate: [guestGuard]
    },
    {
        path: 'account',
        loadComponent: () => import('./features/auth/pages/account/account').then(m => m.Account),
        canActivate: [authGuard]
    },
    {
        path: 'enrollments',
        loadComponent: () => import('./features/auth/pages/my-enrollments/my-enrollments').then(m => m.MyEnrollments),
        canActivate: [authGuard]
    },
    {
        path: 'organizer/new',
        loadComponent: () => import('./features/organizer/pages/workshop-editor/organizer-dashboard').then(m => m.OrganizerDashboard),
        canActivate: [roleGuard('organizer', 'admin')]
    },
    {
        path: 'organizer/workshops/:id',
        loadComponent: () => import('./features/organizer/pages/workshop-editor/organizer-dashboard').then(m => m.OrganizerDashboard),
        canActivate: [roleGuard('organizer', 'admin')]
    },
    {
        path: 'organizer',
        loadComponent: () => import('./features/workshops/pages/workshop-list/workshop-list').then(m => m.WorkshopList),
        canActivate: [roleGuard('organizer', 'admin')],
        data: { management: true }
    },
    {
        path: 'admin',
        loadComponent: () => import('./features/admin/pages/admin-dashboard/admin-dashboard').then(m => m.AdminDashboard),
        canActivate: [roleGuard('admin')]
    },
    {
        path: '**',
        redirectTo: 'workshops'
    }
];
