import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { CalendarEventItem } from './calendar-view.component';

@Component({
  selector: 'app-calendar-agenda-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="cal-agenda">
      <div class="cal-agenda-header">
        <div>
          <span class="cal-agenda-kicker">Schedule</span>
          <h3>{{ formatFullDate(date) }}</h3>
        </div>
        <button
          type="button"
          class="cal-agenda-close"
          (click)="close.emit()"
          aria-label="Close day details"
        >
          ×
        </button>
      </div>

      <div class="cal-agenda-list">
        @if (events.length === 0) {
          <div class="cal-agenda-empty">
            <p>{{ emptyText }}</p>
          </div>
        } @else {
          @for (ev of events; track ev.id; let idx = $index) {
            <button
              type="button"
              class="cal-agenda-card"
              [style.--item-index]="idx"
              [style.--ev-color]="getEventColor(ev.color)"
              (click)="onEventClick(ev, $event)"
            >
              <div class="cal-agenda-card-top">
                <span class="cal-agenda-title">{{ ev.title }}</span>
                @if (ev.badge) {
                  <span class="cal-agenda-badge">{{ ev.badge }}</span>
                }
              </div>
              @if (ev.subtitle || ev.meta) {
                <div class="cal-agenda-meta">
                  @if (ev.subtitle) {
                    <span>{{ ev.subtitle }}</span>
                  }
                  @if (ev.meta) {
                    <span>{{ ev.meta }}</span>
                  }
                </div>
              }
            </button>
          }
        }
      </div>
    </aside>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        width: 280px;
        flex-shrink: 0;
        min-height: 0;
      }

      .cal-agenda {
        flex: 1;
        border-left: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        display: flex;
        flex-direction: column;
        min-height: 0;
        animation: agendaSlideIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }

      @keyframes agendaSlideIn {
        from {
          opacity: 0;
          transform: translateX(18px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      .cal-agenda-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid var(--color-border);
        background: var(--color-surface);
      }

      .cal-agenda-kicker {
        display: block;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--color-primary);
      }

      .cal-agenda-header h3 {
        margin: 2px 0 0;
        font-size: 13.5px;
        font-weight: 700;
        color: var(--color-text);
      }

      .cal-agenda-close {
        width: 26px;
        height: 26px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text-muted);
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        transition: all 0.16s ease;
      }

      .cal-agenda-close:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
      }

      .cal-agenda-list {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .cal-agenda-empty {
        padding: 28px 12px;
        text-align: center;
        color: var(--color-text-muted);
        font-size: 12.5px;
      }

      .cal-agenda-card {
        width: 100%;
        text-align: left;
        border: 1px solid var(--color-border);
        border-left: 3px solid var(--ev-color, var(--color-primary));
        border-radius: var(--radius-md);
        background: var(--color-surface);
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        cursor: pointer;
        transition:
          transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.18s ease,
          border-color 0.18s ease;
        animation: agendaCardPop 0.28s cubic-bezier(0.22, 1, 0.36, 1) backwards;
        animation-delay: calc(var(--item-index, 0) * 35ms);
      }

      @keyframes agendaCardPop {
        from {
          opacity: 0;
          transform: translateY(6px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      .cal-agenda-card:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-card-hover);
        border-color: var(--color-primary-border);
      }

      .cal-agenda-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .cal-agenda-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--color-text);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .cal-agenda-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: var(--radius-pill);
        background: color-mix(in srgb, var(--ev-color, var(--color-primary)) 14%, transparent);
        color: var(--ev-color, var(--color-primary));
        text-transform: uppercase;
        white-space: nowrap;
      }

      .cal-agenda-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.5px;
        color: var(--color-text-muted);
      }

      @media (max-width: 900px) {
        :host {
          position: absolute;
          right: 0;
          top: 0;
          bottom: 0;
          z-index: 20;
          box-shadow: var(--shadow-popover);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .cal-agenda,
        .cal-agenda-card {
          animation: none !important;
        }
      }
    `,
  ],
})
export class CalendarAgendaPanelComponent {
  @Input() date: Date | null = null;
  @Input() events: CalendarEventItem[] = [];
  @Input() emptyText = 'No leads scheduled for this date.';

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly eventClick = new EventEmitter<CalendarEventItem>();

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

  formatFullDate(date: Date | null): string {
    if (!date) return '';
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
