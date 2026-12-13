import type { Routes } from '@angular/router';
import { WorkshopList } from './features/workshops/workshop-list';
import { Login } from './features/auth/login';
import { Register } from './features/auth/register';
import { Account } from './features/auth/account';
import { DashboardPlaceholder } from './features/dashboard/dashboard-placeholder';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guards';
import { WorkshopDetails } from './features/workshops/workshop-details';
import { OrganizerDashboard } from './features/organizer/organizer-dashboard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'workshops',
        pathMatch: 'full'
    },
    {
        path: 'workshops',
        component: WorkshopList
    },
    {
        path: 'workshops/:id',
        component: WorkshopDetails
    },
    {
        path: 'login',
        component: Login,
        canActivate: [guestGuard]
    },
    {
        path: 'register',
        component: Register,
        canActivate: [guestGuard]
    },
    {
        path: 'account',
        component: Account,
        canActivate: [authGuard]
    },
    {
        path: 'organizer',
        component: OrganizerDashboard,
        canActivate: [roleGuard('organizer', 'admin')]
    },
    {
        path: 'admin',
        component: DashboardPlaceholder,
        canActivate: [roleGuard('admin')],
        data: { title: 'Admin dashboard' }
    },
    {
        path: '**',
        redirectTo: 'workshops'
    }
];