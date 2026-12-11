import { Component, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Store } from '@ngrx/store';
import { WorkshopCard } from './workshop-card';
import { loadWorkshops } from './store/workshops.actions';
import { selectWorkshopListViewModel } from './store/workshops.selectors';

@Component({
    selector: 'app-workshop-list',
    imports: [AsyncPipe, WorkshopCard],
    templateUrl: './workshop-list.html',
    styleUrl: './workshop-list.css'
})
export class WorkshopList implements OnInit {
    private readonly store = inject(Store);

    readonly state$ = this.store.select(selectWorkshopListViewModel);

    ngOnInit(): void {
        this.store.dispatch(loadWorkshops());
    }
}