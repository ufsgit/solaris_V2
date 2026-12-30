import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  Input,
  computed,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

interface PickerDay {
  date: Date;
  iso: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isDisabled: boolean;
}

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="dp-root" [class.is-open]="isOpen()">
      <button
        type="button"
        class="dp-trigger"
        [class.open]="isOpen()"
        [disabled]="disabled"
        [attr.aria-expanded]="isOpen()"
        (click)="toggle($event)"
      >
        <span class="dp-value" [class.is-placeholder]="!valueSignal()">
          {{ displayValue() }}
        </span>
        <svg class="dp-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z"
            clip-rule="evenodd"
          />
        </svg>
      </button>

      <div
        class="dp-popover"
        [class.open]="isOpen()"
        [attr.aria-hidden]="!isOpen()"
        (click)="$event.stopPropagation()"
      >
        <div class="dp-header">
          <button type="button" class="dp-nav-btn" (click)="prevMonth()" aria-label="Previous month">
            ‹
          </button>
          <span class="dp-month-label">{{ monthLabel() }}</span>
          <button type="button" class="dp-nav-btn" (click)="nextMonth()" aria-label="Next month">
            ›
          </button>
        </div>

        <div class="dp-weekdays">
          @for (d of weekDays; track d) {
            <span>{{ d }}</span>
          }
        </div>

        <div class="dp-grid">
          @for (cell of days(); track cell.iso) {
            @if (!cell.inMonth) {
              <span class="dp-day-empty" aria-hidden="true"></span>
            } @else {
              <button
                type="button"
                class="dp-day"
                [class.is-today]="cell.isToday"
                [class.is-selected]="cell.isSelected"
                [class.is-disabled]="cell.isDisabled"
                [disabled]="cell.isDisabled"
                (click)="selectDate(cell.iso)"
              >
                {{ cell.day }}
              </button>
            }
          }
        </div>

        <div class="dp-footer">
          <button type="button" class="dp-foot-btn" (click)="clearDate()">Clear</button>
          <button type="button" class="dp-foot-btn is-primary" (click)="selectToday()">Today</button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .dp-root {
        position: relative;
        width: 100%;
        z-index: 30;
        perspective: 900px;
      }

      .dp-root.is-open {
        z-index: 100;
      }

      .dp-trigger {
        width: 100%;
        height: 40px;
        padding: 0 14px;
        border-radius: 12px;
        border: 1px solid var(--color-border);
        background: color-mix(in srgb, var(--color-surface-subtle) 78%, transparent);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: var(--color-text);
        font-size: 0.875rem;
        font-family: inherit;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        cursor: pointer;
        transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
      }

      .dp-trigger:hover:not(:disabled) {
        border-color: var(--color-border-hover);
        background: var(--color-surface);
      }

      .dp-trigger.open {
        background: var(--color-surface);
        border-color: var(--color-primary);
        box-shadow: 0 0 0 3px var(--color-primary-ring);
      }

      .dp-value.is-placeholder {
        color: var(--color-text-faint);
      }

      .dp-icon {
        width: 16px;
        height: 16px;
        color: var(--color-text-muted);
        flex-shrink: 0;
      }

      .dp-popover {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        width: 276px;
        padding: 12px;
        border-radius: 16px;
        border: 1px solid var(--color-border);
        background: color-mix(in srgb, var(--color-surface) 92%, transparent);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        box-shadow: var(--shadow-popover);
        z-index: 90;
        transform-origin: top center;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        clip-path: inset(0 0 100% 0 round 16px);
        transform: rotateX(-14deg) translateY(-8px) scaleY(0.92);
        transition:
          opacity 0.24s cubic-bezier(0.4, 0, 0.2, 1),
          transform 0.26s cubic-bezier(0.4, 0, 0.2, 1),
          clip-path 0.26s cubic-bezier(0.4, 0, 0.2, 1),
          visibility 0s linear 0.26s;
      }

      .dp-popover.open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
        clip-path: inset(0 0 0% 0 round 16px);
        transform: rotateX(0deg) translateY(0) scaleY(1);
        transition:
          opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.4s cubic-bezier(0.22, 1, 0.36, 1),
          clip-path 0.36s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0s linear 0s;
      }

      .dp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }

      .dp-month-label {
        font-size: 13px;
        font-weight: 700;
        color: var(--color-text);
      }

      .dp-nav-btn {
        width: 28px;
        height: 28px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text-secondary);
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.16s ease;
      }

      .dp-nav-btn:hover {
        background: var(--color-primary-soft);
        border-color: var(--color-primary-border);
        color: var(--color-primary);
      }

      .dp-weekdays {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        margin-bottom: 4px;
        text-align: center;
        font-size: 10.5px;
        font-weight: 700;
        color: var(--color-text-muted);
      }

      .dp-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 3px;
      }

      .dp-day-empty {
        height: 32px;
      }

      .dp-day {
        height: 32px;
        border: none;
        border-radius: 9px;
        background: transparent;
        color: var(--color-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        font-variant-numeric: tabular-nums;
        transition: all 0.16s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .dp-day:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
        transform: scale(1.08);
      }

      .dp-day.is-today:not(.is-selected) {
        background: var(--color-primary-soft);
        color: var(--color-primary);
        font-weight: 700;
      }

      .dp-day.is-selected {
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 700;
        box-shadow: 0 2px 8px var(--color-primary-ring);
      }

      .dp-day.is-disabled {
        opacity: 0.35;
        cursor: not-allowed;
        pointer-events: none;
      }

      .dp-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px solid var(--color-border);
      }

      .dp-foot-btn {
        border: none;
        background: transparent;
        padding: 4px 10px;
        border-radius: var(--radius-pill);
        font-size: 11.5px;
        font-weight: 600;
        color: var(--color-text-muted);
        cursor: pointer;
        transition: all 0.16s ease;
      }

      .dp-foot-btn:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
      }

      .dp-foot-btn.is-primary {
        color: var(--color-primary);
      }

      .dp-foot-btn.is-primary:hover {
        background: var(--color-primary-soft);
      }
    `,
  ],
})
export class DatePickerComponent implements ControlValueAccessor {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @Input() placeholder = 'Select date';
  @Input() disabled = false;
  @Input() set minDate(value: string) {
    this.minDateSignal.set(value ? value.slice(0, 10) : '');
  }

  readonly weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  readonly isOpen = signal(false);
  readonly valueSignal = signal<string>('');
  readonly minDateSignal = signal<string>('');
  readonly viewDate = signal<Date>(new Date());

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  readonly monthLabel = computed(() =>
    this.viewDate().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  );

  readonly displayValue = computed(() => {
    const raw = this.valueSignal();
    if (!raw) return this.placeholder;
    const dt = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return raw;
    return dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  });

  readonly days = computed<PickerDay[]>(() => {
    const anchor = this.viewDate();
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = first.getDay();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const start = new Date(year, month, 1 - startOffset);
    const todayIso = this.toIso(new Date());
    const selectedIso = this.valueSignal();
    const minIso = this.minDateSignal();

    const list: PickerDay[] = [];
    for (let i = 0; i < totalCells; i++) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = this.toIso(date);
      const inMonth = date.getMonth() === month;
      list.push({
        date,
        iso,
        day: date.getDate(),
        inMonth,
        isToday: inMonth && iso === todayIso,
        isSelected: inMonth && iso === selectedIso,
        isDisabled: Boolean(minIso && iso < minIso),
      });
    }
    return list;
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.close();
    }
  }

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    if (this.disabled) return;
    if (this.isOpen()) {
      this.close();
    } else {
      const raw = this.valueSignal();
      if (raw) {
        const dt = new Date(`${raw}T00:00:00`);
        if (!Number.isNaN(dt.getTime())) {
          this.viewDate.set(new Date(dt.getFullYear(), dt.getMonth(), 1));
        }
      }
      this.isOpen.set(true);
    }
  }

  close(): void {
    this.isOpen.set(false);
    this.onTouched();
  }

  prevMonth(): void {
    const d = this.viewDate();
    this.viewDate.set(new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }

  nextMonth(): void {
    const d = this.viewDate();
    this.viewDate.set(new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }

  selectDate(iso: string): void {
    const minIso = this.minDateSignal();
    if (minIso && iso < minIso) return;
    this.valueSignal.set(iso);
    this.onChange(iso);
    this.close();
  }

  selectToday(): void {
    const iso = this.toIso(new Date());
    this.selectDate(iso);
  }

  clearDate(): void {
    this.valueSignal.set('');
    this.onChange('');
    this.close();
  }

  writeValue(value: string | null): void {
    this.valueSignal.set(value ? value.slice(0, 10) : '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  private toIso(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
