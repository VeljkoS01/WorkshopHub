import { ChangeDetectorRef, Component, ElementRef, forwardRef, inject, input, ViewChild } from '@angular/core';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { ControlValueAccessor } from '@angular/forms';
import flatpickr from 'flatpickr';
import type { Instance } from 'flatpickr/dist/types/instance';

@Component({
    selector: 'app-date-time-picker',
    templateUrl: './date-time-picker.html',
    styleUrl: './date-time-picker.css',
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateTimePicker), multi: true }]
})
export class DateTimePicker implements ControlValueAccessor, AfterViewInit, OnDestroy {
    readonly inputId = input.required<string>();
    @ViewChild('pickerInput', { static: true }) private pickerInput!: ElementRef<HTMLInputElement>;
    private readonly changeDetector = inject(ChangeDetectorRef);
    private picker: Instance | null = null;
    private value = '';
    private disabled = false;
    private onChange: (value: string) => void = () => {};
    private onTouched: () => void = () => {};

    ngAfterViewInit(): void {
        this.picker = flatpickr(this.pickerInput.nativeElement, {
            enableTime: true,
            enableSeconds: false,
            time_24hr: true,
            dateFormat: 'j.n.Y. H:i',
            disableMobile: true,
            allowInput: false,
            minuteIncrement: 1,
            locale: { firstDayOfWeek: 1 },
            onChange: dates => {
                this.value = dates.length ? dates[0].toISOString() : '';
                this.onChange(this.value);
                this.onTouched();
                this.changeDetector.markForCheck();
            },
            onClose: () => {
                this.onTouched();
                this.changeDetector.markForCheck();
            }
        });
        this.updatePicker();
        this.setDisabledState(this.disabled);
    }

    writeValue(value: string | null): void {
        this.value = value ?? '';
        this.updatePicker();
    }

    registerOnChange(callback: (value: string) => void): void {
        this.onChange = callback;
    }

    registerOnTouched(callback: () => void): void {
        this.onTouched = callback;
    }

    setDisabledState(disabled: boolean): void {
        this.disabled = disabled;
        if (this.picker) {
            this.picker.set('clickOpens', !disabled);
            this.pickerInput.nativeElement.disabled = disabled;
            if (disabled) {
                this.picker.close();
            }
        }
    }

    touch(): void {
        this.onTouched();
    }

    ngOnDestroy(): void {
        this.picker?.destroy();
    }

    private updatePicker(): void {
        if (!this.picker) {
            return;
        }
        const date = new Date(this.value);
        if (!this.value || Number.isNaN(date.getTime())) {
            this.picker.clear(false);
        } else {
            this.picker.setDate(date, false);
        }
    }
}
