import type { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guards';
import { Login } from './features/auth/pages/login/login';
import { Register } from './features/auth/pages/register/register';
import { Account } from './features/auth/pages/account/account';
import { MyEnrollments } from './features/auth/pages/my-enrollments/my-enrollments';
import { WorkshopList } from './features/workshops/pages/workshop-list/workshop-list';
import { WorkshopDetails } from './features/workshops/pages/workshop-details/workshop-details';
import { OrganizerDashboard } from './features/organizer/pages/workshop-editor/organizer-dashboard';
import { AdminDashboard } from './features/admin/pages/admin-dashboard/admin-dashboard';

export const routes: Routes = [
    { path: '', redirectTo: 'workshops', pathMatch: 'full' },
    { path: 'workshops', component: WorkshopList },
    { path: 'workshops/:id', component: WorkshopDetails },
    { path: 'login', component: Login, canActivate: [guestGuard] },
    { path: 'register', component: Register, canActivate: [guestGuard] },
    { path: 'account', component: Account, canActivate: [authGuard] },
    { path: 'enrollments', component: MyEnrollments, canActivate: [authGuard] },
    { path: 'organizer/new', component: OrganizerDashboard, canActivate: [roleGuard('organizer', 'admin')] },
    { path: 'organizer/workshops/:id', component: OrganizerDashboard, canActivate: [roleGuard('organizer', 'admin')] },
    { path: 'organizer', component: WorkshopList, canActivate: [roleGuard('organizer', 'admin')], data: { management: true } },
    { path: 'admin', component: AdminDashboard, canActivate: [roleGuard('admin')] },
    { path: '**', redirectTo: 'workshops' }
];
