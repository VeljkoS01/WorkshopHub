import { Routes } from '@angular/router';
import { WorkshopList } from './features/workshops/workshop-list';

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
        path: '**',
        redirectTo: 'workshops'
    }
];