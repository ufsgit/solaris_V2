import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  computed,
  signal,
} from '@angular/core';
import { CalendarAgendaPanelComponent } from './calendar-agenda-panel.component';

export interface CalendarEventItem {
  id: string | number;
  title: string;
  subtitle?: string;
  date: string;
  badge?: string;
  color?: string;
  meta?: string;
  payload?: unknown;
}

interface CalendarDayCell {
  date: Date;
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEventItem[];
}

@Component({
  selector: 'app-calendar-view',
  standalone: true,
  imports: [CommonModule, CalendarAgendaPanelComponent],
  template: `
    <div class="cal-root">
      <!-- Calendar Top Bar -->
      <div class="cal-toolbar">
        <div class="cal-month-nav">
          <button
            type="button"
            class="cal-nav-btn"
            (click)="prevMonth()"
            aria-label="Previous month"
            title="Previous month"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
                clip-rule="evenodd"
              />
            </svg>
          </button>

          <h2 class="cal-month-title">{{ monthTitle() }}</h2>

          <button
            type="button"
            class="cal-nav-btn"
            (click)="nextMonth()"
            aria-label="Next month"
            title="Next month"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                clip-rule="evenodd"
              />
            </svg>
          </button>

          <button type="button" class="cal-today-btn" (click)="goToToday()">
            Today
          </button>
        </div>

        <div class="cal-stats">
          <span class="cal-stat-pill">
            <span class="cal-stat-dot" aria-hidden="true"></span>
            {{ monthEventCount() }} {{ monthEventCount() === 1 ? 'item' : 'items' }} this month
          </span>
        </div>
      </div>

      <div class="cal-body">
        <!-- Main Month Grid -->
        <div class="cal-grid-wrap">
          <div class="cal-weekdays">
            @for (day of weekDays; track day) {
              <div class="cal-weekday">{{ day }}</div>
            }
          </div>

          <div class="cal-grid" [attr.data-month]="monthKey()">
            @for (cell of calendarDays(); track cell.dateKey; let idx = $index) {
              @if (!cell.inCurrentMonth) {
                <div class="cal-cell is-outside" aria-hidden="true"></div>
              } @else {
                <div
                  class="cal-cell"
                  [class.is-today]="cell.isToday"
                  [class.is-selected]="selectedDateKey() === cell.dateKey"
                  [style.--cell-index]="idx"
                  (click)="selectDay(cell)"
                >
                  <div class="cal-cell-header">
                    <span class="cal-day-num">{{ cell.dayNumber }}</span>
                    @if (cell.events.length > 0) {
                      <span class="cal-day-count">{{ cell.events.length }}</span>
                    }
                  </div>

                  <div class="cal-cell-events">
                    @for (ev of cell.events.slice(0, 2); track ev.id) {
                      <button
                        type="button"
                        class="cal-event-pill"
                        [style.--ev-color]="getEventColor(ev.color)"
                        (click)="onEventClick(ev, $event)"
                        [title]="ev.title + (ev.badge ? ' • ' + ev.badge : '')"
                      >
                        <span class="cal-event-dot" aria-hidden="true"></span>
                        <span class="cal-event-title">{{ ev.title }}</span>
                      </button>
                    }

                    @if (cell.events.length > 2) {
                      <button
                        type="button"
                        class="cal-more-btn"
                        (click)="selectDay(cell); $event.stopPropagation()"
                      >
                        +{{ cell.events.length - 2 }} more
                      </button>
                    }
                  </div>
                </div>
              }
            }
          </div>
        </div>

        <!-- Side Agenda Panel for Selected Day -->
        @if (selectedDayCell(); as selected) {
          <app-calendar-agenda-panel
            [date]="selected.date"
            [events]="selected.events"
            [emptyText]="emptyText"
            (close)="selectedDateKey.set(null)"
            (eventClick)="eventClick.emit($event)"
          />
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
      }

      .cal-root {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        background: var(--color-surface);
        animation: calFadeIn 0.36s cubic-bezier(0.22, 1, 0.36, 1);
      }

      @keyframes calFadeIn {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .cal-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 10px 20px;
        background: var(--color-surface-subtle);
        border-bottom: 1px solid var(--color-border);
      }

      .cal-month-nav {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .cal-month-title {
        margin: 0 4px;
        min-width: 145px;
        text-align: center;
        font-size: 14.5px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--color-text);
      }

      .cal-nav-btn {
        width: 30px;
        height: 30px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-secondary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .cal-nav-btn svg {
        width: 16px;
        height: 16px;
      }

      .cal-nav-btn:hover {
        border-color: var(--color-primary-border);
        background: var(--color-primary-soft);
        color: var(--color-primary);
        transform: scale(1.06);
      }

      .cal-today-btn {
        height: 30px;
        padding: 0 12px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-secondary);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.18s ease;
      }

      .cal-today-btn:hover {
        border-color: var(--color-primary);
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .cal-stat-pill {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 4px 12px;
        border-radius: var(--radius-pill);
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        font-size: 12px;
        font-weight: 600;
        color: var(--color-text-muted);
      }

      .cal-stat-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: var(--color-primary);
        box-shadow: 0 0 8px var(--color-primary-ring);
      }

      .cal-body {
        display: flex;
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }

      .cal-grid-wrap {
        flex: 1;
        min-width: 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: var(--color-border-hover) transparent;
      }

      .cal-weekdays {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        background: var(--color-table-header);
        border-bottom: 1px solid var(--color-border);
        position: sticky;
        top: 0;
        z-index: 5;
      }

      .cal-weekday {
        padding: 7px 10px;
        text-align: center;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--color-text-muted);
      }

      .cal-grid {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        grid-auto-rows: minmax(84px, 1fr);
      }

      .cal-cell {
        border-right: 1px solid var(--color-border);
        border-bottom: 1px solid var(--color-border);
        padding: 6px 7px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        background: var(--color-surface);
        cursor: pointer;
        transition: background-color 0.18s ease, box-shadow 0.18s ease;
        animation: calCellPop 0.34s cubic-bezier(0.22, 1, 0.36, 1) backwards;
        animation-delay: calc(min(var(--cell-index, 0), 35) * 9ms);
      }

      .cal-cell:nth-child(7n) {
        border-right: none;
      }

      @keyframes calCellPop {
        from {
          opacity: 0;
          transform: translateY(6px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .cal-cell.is-outside {
        background: var(--color-surface-subtle);
        opacity: 0.55;
      }

      .cal-cell:hover {
        background: var(--color-surface-subtle);
      }

      .cal-cell.is-selected {
        background: var(--color-primary-glow);
        box-shadow: inset 0 0 0 1.5px var(--color-primary-border);
      }

      .cal-cell-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }

      .cal-day-num {
        width: 22px;
        height: 22px;
        border-radius: var(--radius-pill);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11.5px;
        font-weight: 600;
        color: var(--color-text-secondary);
        font-variant-numeric: tabular-nums;
      }

      .cal-cell.is-today .cal-day-num {
        background: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 700;
        box-shadow: 0 2px 8px var(--color-primary-ring);
      }

      .cal-day-count {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: var(--radius-pill);
        background: var(--color-surface-muted);
        color: var(--color-text-muted);
      }

      .cal-cell-events {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }

      .cal-event-pill {
        width: 100%;
        border: none;
        background: color-mix(in srgb, var(--ev-color, var(--color-primary)) 12%, transparent);
        border-left: 3px solid var(--ev-color, var(--color-primary));
        border-radius: 5px;
        padding: 3px 6px;
        display: flex;
        align-items: center;
        gap: 5px;
        text-align: left;
        cursor: pointer;
        color: var(--color-text);
        font-size: 11px;
        font-weight: 600;
        transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.16s ease;
      }

      .cal-event-pill:hover {
        transform: translateY(-1px) scale(1.015);
        background: color-mix(in srgb, var(--ev-color, var(--color-primary)) 20%, transparent);
      }

      .cal-event-dot {
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: var(--ev-color, var(--color-primary));
        flex-shrink: 0;
      }

      .cal-event-title {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .cal-more-btn {
        border: none;
        background: transparent;
        padding: 1px 4px;
        text-align: left;
        font-size: 10.5px;
        font-weight: 600;
        color: var(--color-primary);
        cursor: pointer;
      }

      .cal-more-btn:hover {
        text-decoration: underline;
      }

      @media (prefers-reduced-motion: reduce) {
        .cal-root,
        .cal-cell {
          animation: none !important;
        }
      }
    `,
  ],
})
export class CalendarViewComponent implements OnChanges {
  @Input() events: CalendarEventItem[] = [];
  @Input() loading = false;
  @Input() emptyText = 'No leads scheduled for this date.';

  @Output() readonly eventClick = new EventEmitter<CalendarEventItem>();
  @Output() readonly dayClick = new EventEmitter<Date>();
  @Output() readonly monthChange = new EventEmitter<{ year: number; month: number }>();

  readonly weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  private readonly eventsSignal = signal<CalendarEventItem[]>([]);
  readonly viewDate = signal<Date>(new Date());
  readonly selectedDateKey = signal<string | null>(this.toDateKey(new Date()));

  readonly monthKey = computed(() => {
    const d = this.viewDate();
    return `${d.getFullYear()}-${d.getMonth() + 1}`;
  });

  readonly monthTitle = computed(() => {
    const d = this.viewDate();
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  });

  readonly eventsByDate = computed(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of this.eventsSignal()) {
      const parsed = this.parseDate(ev.date);
      if (!parsed) continue;
      const key = this.toDateKey(parsed);
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  });

  readonly calendarDays = computed<CalendarDayCell[]>(() => {
    const anchor = this.viewDate();
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = firstOfMonth.getDay();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const startDate = new Date(year, month, 1 - startOffset);
    const todayKey = this.toDateKey(new Date());
    const map = this.eventsByDate();

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < totalCells; i++) {
      const date = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const dateKey = this.toDateKey(date);
      const inCurrentMonth = date.getMonth() === month;
      cells.push({
        date,
        dateKey,
        dayNumber: date.getDate(),
        inCurrentMonth,
        isToday: inCurrentMonth && dateKey === todayKey,
        events: inCurrentMonth ? map.get(dateKey) ?? [] : [],
      });
    }
    return cells;
  });

  readonly monthEventCount = computed(() =>
    this.calendarDays()
      .filter((c) => c.inCurrentMonth)
      .reduce((acc, c) => acc + c.events.length, 0)
  );

  readonly selectedDayCell = computed(() => {
    const key = this.selectedDateKey();
    if (!key) return null;
    return this.calendarDays().find((c) => c.dateKey === key) ?? null;
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['events']) {
      this.eventsSignal.set(this.events ?? []);
    }
  }

  prevMonth(): void {
    const d = this.viewDate();
    const next = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    this.viewDate.set(next);
    this.selectedDateKey.set(null);
    this.monthChange.emit({ year: next.getFullYear(), month: next.getMonth() + 1 });
  }

  nextMonth(): void {
    const d = this.viewDate();
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    this.viewDate.set(next);
    this.selectedDateKey.set(null);
    this.monthChange.emit({ year: next.getFullYear(), month: next.getMonth() + 1 });
  }

  goToToday(): void {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), 1);
    this.viewDate.set(next);
    this.selectedDateKey.set(this.toDateKey(now));
    this.monthChange.emit({ year: next.getFullYear(), month: next.getMonth() + 1 });
  }

  selectDay(cell: CalendarDayCell): void {
    this.selectedDateKey.set(cell.dateKey);
    this.dayClick.emit(cell.date);
  }

  onEventClick(ev: CalendarEventItem, event: MouseEvent): void {
    event.stopPropagation();
    this.eventClick.emit(ev);
  }

  getEventColor(color?: string): string {
    const raw = (color || '').trim();
    if (!raw || raw.toLowerCase() === '#000000') {
      return 'var(--color-primary)';
    }
    return raw;
  }

  formatFullDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  private toDateKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private parseDate(value?: string): Date | null {
    if (!value) return null;
    const trimmed = String(value).trim();
    if (!trimmed) return null;
    const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
    const dt = dmy
      ? new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]))
      : new Date(trimmed);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
}
