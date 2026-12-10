import { Routes } from '@angular/router';
import { WorkshopList } from './features/workshops/workshop-list';
import { Login } from './features/auth/login';
import { Register } from './features/auth/register';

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
        path: 'login',
        component: Login
    },
    {
        path: 'register',
        component: Register
    },
    {
        path: '**',
        redirectTo: 'workshops'
    }
];