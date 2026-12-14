import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Workshop } from '../../models/workshop.model';

@Component({
    selector: 'app-workshop-card',
    imports: [RouterLink],
    templateUrl: './workshop-card.html',
    styleUrl: './workshop-card.css'
})
export class WorkshopCard {
    readonly workshop = input.required<Workshop>();
    readonly management = input(false);
}
