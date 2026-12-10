import { Component, input } from '@angular/core';
import type { Workshop } from './workshop.model';

@Component({
    selector: 'app-workshop-card',
    templateUrl: './workshop-card.html',
    styleUrl: './workshop-card.css'
})
export class WorkshopCard {
    readonly workshop = input.required<Workshop>();
}