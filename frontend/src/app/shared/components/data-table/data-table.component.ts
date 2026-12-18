import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ContentChild,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import autoAnimate from '@formkit/auto-animate';
import gsap from 'gsap';
import { BadgeComponent } from '../badge/badge.component';
import { PageInitionComponent } from '../page-inition/page-inition.component';
import { SkeletonLoaderComponent } from '../skeleton-loader/skeleton-loader.component';
import { RowGliderDirective } from './row-glider.directive';

export interface TableColumn {
  key: string;
  label: string;
  type?: 'text' | 'badge';
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, BadgeComponent, RowGliderDirective, PageInitionComponent, SkeletonLoaderComponent],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="table-wrapper" [attr.data-density]="density">
      <div class="table-toolbar">
        <ng-content select="[table-toolbar]"></ng-content>
      </div>

      <div class="table-container" #tableContainer>
        <div class="dt-light-beam" #lightBeam aria-hidden="true"></div>
        @if (loading) {
          <app-skeleton-loader [rows]="5"></app-skeleton-loader>
        }

        <div class="table-scroll" [appRowGlider]="rowGlider">
          @if (columns.length > 0) {
            <table class="data-table">
              <thead>
                <tr>
                  @for (col of columns; track col.key) {
                    <th>{{ col.label }}</th>
                  }
                  @if (actionsTemplate) {
                    <th class="actions-header">Actions</th>
                  }
                </tr>
              </thead>
              <tbody>
                @if (!loading && rows.length === 0) {
                  <tr class="empty-row">
                    <td
                      [attr.colspan]="(columns.length || 1) + (actionsTemplate ? 1 : 0)"
                      class="empty-cell"
                    >
                      <div class="empty-state">
                        <span class="empty-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7m16 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5m16 0h-2.586a1 1 0 0 0-.707.293l-2.414 2.414a1 1 0 0 1-.707.293h-3.172a1 1 0 0 1-.707-.293l-2.414-2.414A1 1 0 0 0 6.586 13H4"
                            />
                          </svg>
                        </span>
                        <span class="empty-text">{{ emptyText }}</span>
                      </div>
                    </td>
                  </tr>
                } @else {
                  @for (row of rows; track row['id'] ?? $index) {
                    <tr class="data-row" (click)="rowClick.emit(row)" style="cursor: pointer;">
                      @for (col of columns; track col.key) {
                        <td>
                          @if (col.type === 'badge') {
                            <app-badge
                              [label]="'' + (row[col.key] ?? '')"
                              [variant]="$any(row[col.key + 'Variant'] || 'neutral')"
                            />
                          } @else {
                            {{ row[col.key] }}
                          }
                        </td>
                      }
                      @if (actionsTemplate) {
                        <td class="actions-cell">
                          <ng-container
                            *ngTemplateOutlet="actionsTemplate; context: { $implicit: row }"
                          ></ng-container>
                        </td>
                      }
                    </tr>
                  }
                }
              </tbody>
            </table>
          } @else {
            <ng-content></ng-content>
          }
        </div>
      </div>

      @if (showPagination) {
        <app-page-inition
          [page]="page"
          [limit]="limit"
          [total]="total"
          [totalPages]="totalPages"
          (pageChange)="pageChange.emit($event)"
        />
      }
      @if (selectable && selectedIndices.size > 0) {
        <div class="dt-bulk-selection-bar" role="region" aria-label="Bulk selection actions">
          <span class="dt-bulk-count-pill">
            <span class="dt-bulk-count-dot"></span>
            {{ selectedIndices.size }} selected
          </span>
          <div class="dt-bulk-bar-divider"></div>
          <button type="button" class="dt-bulk-bar-btn" (click)="clearSelection()">
            Clear
          </button>
          <button type="button" class="dt-bulk-bar-btn is-danger" (click)="emitBulkDelete()">
            Delete
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        flex: 1;
      }

      .dt-bulk-selection-bar {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 60;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px 8px 16px;
        border-radius: 999px;
        background: rgba(24, 32, 54, 0.92);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(143, 184, 255, 0.28);
        box-shadow: 0 16px 40px -8px rgba(10, 18, 40, 0.45), 0 0 24px rgba(143, 184, 255, 0.2);
        color: #ffffff;
      }

      .dt-bulk-count-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .dt-bulk-count-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #8FB8FF;
        box-shadow: 0 0 8px #8FB8FF;
      }

      .dt-bulk-bar-divider {
        width: 1px;
        height: 18px;
        background: rgba(255, 255, 255, 0.16);
      }

      .dt-bulk-bar-btn {
        border: none;
        background: rgba(255, 255, 255, 0.1);
        color: #e8eeff;
        padding: 6px 14px;
        border-radius: 999px;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }

      .dt-bulk-bar-btn.is-danger {
        background: rgba(239, 68, 68, 0.22);
        color: #fca5a5;
      }

      .table-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: calc(100vh - 190px);
        background: color-mix(in srgb, var(--color-surface) 62%, transparent);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid color-mix(in srgb, var(--color-border) 75%, rgba(255, 255, 255, 0.6));
        border-radius: var(--radius-lg);
        box-shadow: 0 8px 32px rgba(15, 23, 42, 0.06);
        overflow: hidden;
        transition: box-shadow 0.24s ease, border-color 0.24s ease;
      }

      app-page-inition {
        margin-top: auto;
      }

      .table-toolbar {
        padding: 14px 18px;
        border-bottom: 1px solid color-mix(in srgb, var(--color-border) 60%, transparent);
        background: transparent;
      }

      .table-toolbar:empty {
        display: none;
      }

      /* Shared Table Controls: Density + Columns Popover + Resizable Headers */
      .table-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 2px 12px 4px;
      }

      .dt-controls {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        margin-left: auto;
      }

      .dt-density-switch {
        display: inline-flex;
        align-items: center;
        padding: 3px;
        border-radius: 999px;
        background: rgba(143, 184, 255, 0.12);
        border: 1px solid rgba(143, 184, 255, 0.22);
      }

      .dt-density-btn {
        border: none;
        background: transparent;
        color: var(--color-text-muted, #8A94B3);
        font-size: 11.5px;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 999px;
        cursor: pointer;
        transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
      }

      .dt-density-btn.active {
        background: linear-gradient(135deg, #8FB8FF, #A9C7FF);
        color: #ffffff;
        box-shadow: 0 3px 10px rgba(143, 184, 255, 0.45);
      }

      .dt-columns-wrap {
        position: relative;
      }

      .dt-columns-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        border: 1px solid rgba(143, 184, 255, 0.28);
        background: rgba(143, 184, 255, 0.12);
        color: var(--color-text, #2B3350);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.18s ease, box-shadow 0.18s ease;
      }

      .dt-columns-btn:hover,
      .dt-columns-btn.open {
        background: rgba(143, 184, 255, 0.22);
        box-shadow: 0 4px 12px rgba(143, 184, 255, 0.28);
      }

      .dt-columns-btn svg {
        width: 14px;
        height: 14px;
      }

      .dt-columns-popover {
        position: absolute;
        right: 0;
        top: calc(100% + 8px);
        min-width: 200px;
        padding: 10px;
        border-radius: 16px;
        background: var(--color-surface, #ffffff);
        border: 1px solid rgba(143, 184, 255, 0.28);
        box-shadow: 0 16px 36px -8px rgba(15, 23, 42, 0.2);
        z-index: 50;
      }

      .dt-columns-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 2px 4px 8px;
        border-bottom: 1px solid rgba(143, 184, 255, 0.18);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--color-text-muted, #8A94B3);
      }

      .dt-columns-reset {
        border: none;
        background: transparent;
        color: #7BA9FF;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }

      .dt-columns-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding-top: 8px;
        max-height: 240px;
        overflow-y: auto;
      }

      .dt-column-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 6px;
        border-radius: 8px;
        font-size: 12.5px;
        font-weight: 500;
        color: var(--color-text, #2B3350);
      }

      .dt-column-item:hover {
        background: rgba(143, 184, 255, 0.12);
      }

      .dt-column-check {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        flex: 1;
        min-width: 0;
      }

      .dt-column-actions {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }

      .dt-col-action-btn {
        border: none;
        background: transparent;
        color: var(--color-text-muted, #8A94B3);
        font-size: 11px;
        width: 22px;
        height: 22px;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .dt-col-action-btn:hover:not(:disabled) {
        background: rgba(143, 184, 255, 0.22);
        color: var(--color-text, #2B3350);
      }

      .dt-col-action-btn.active {
        background: rgba(143, 184, 255, 0.28);
        color: #2563eb;
      }

      .dt-col-action-btn:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .dt-col-pinned {
        position: sticky !important;
        left: 0;
        z-index: 4 !important;
        background: var(--color-surface, #ffffff) !important;
        box-shadow: 4px 0 12px -4px rgba(100, 140, 220, 0.18);
      }

      .table-wrapper[data-density='compact'] .table-scroll tbody td {
        padding-top: 5px !important;
        padding-bottom: 5px !important;
      }

      .table-wrapper[data-density='comfortable'] .table-scroll tbody td {
        padding-top: 13px !important;
        padding-bottom: 13px !important;
      }

      .table-scroll thead th {
        position: relative;
      }

      .dt-col-resizer {
        position: absolute;
        top: 4px;
        right: 0;
        bottom: 4px;
        width: 10px;
        cursor: col-resize;
        z-index: 6;
        border-right: 2px solid transparent;
        transition: border-color 0.15s ease;
      }

      .dt-col-resizer:hover,
      .dt-col-resizer.resizing {
        border-right-color: #7BA9FF;
      }

      .table-container {
        position: relative;
        min-height: 160px;
        background: transparent;
      }

      .table-scroll {
        position: relative;
        width: 100%;
        padding: 0 10px 4px !important;
        overflow-x: auto;
        scrollbar-width: thin;
        scrollbar-color: var(--color-border-hover) transparent;
      }

      .row-glider {
        position: absolute;
        left: 10px;
        right: 10px;
        top: 0;
        height: 0;
        border-radius: 20px;
        background: rgba(143, 184, 255, 0.16);
        box-shadow: 0 8px 24px -6px rgba(123, 169, 255, 0.22), inset 0 0 0 1px rgba(143, 184, 255, 0.35);
        opacity: 0;
        pointer-events: none;
        z-index: 0;
        will-change: transform, height;
        transition:
          transform 750ms cubic-bezier(0.16, 1, 0.3, 1),
          height 750ms cubic-bezier(0.16, 1, 0.3, 1),
          opacity 500ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      @media (prefers-reduced-motion: reduce) {
        .row-glider {
          transition: opacity 150ms ease;
        }
      }

      .table-scroll table {
        position: relative;
        z-index: 1;
        width: 100%;
        border-collapse: separate;
        border-spacing: 0 8px;
        font-size: 0.875rem;
        color: var(--color-text);
        font-variant-numeric: tabular-nums;
      }

      .table-scroll thead th {
        position: sticky;
        top: 0;
        z-index: 10;
        padding: 0.75rem 1.15rem 0.5rem;
        text-align: left;
        background: color-mix(in srgb, var(--color-surface) 92%, transparent);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-bottom: none;
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--color-text-muted);
        white-space: nowrap;
      }

      .table-scroll thead th.actions-header {
        text-align: right;
      }

      /* Shared Table Controls: Density + Columns Popover + Resizable Headers */
      .table-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 2px 12px 4px;
      }

      .dt-controls {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        margin-left: auto;
      }

      .dt-density-switch {
        display: inline-flex;
        align-items: center;
        padding: 3px;
        border-radius: 999px;
        background: rgba(143, 184, 255, 0.12);
        border: 1px solid rgba(143, 184, 255, 0.22);
      }

      .dt-density-btn {
        border: none;
        background: transparent;
        color: var(--color-text-muted, #8A94B3);
        font-size: 11.5px;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 999px;
        cursor: pointer;
        transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
      }

      .dt-density-btn.active {
        background: linear-gradient(135deg, #8FB8FF, #A9C7FF);
        color: #ffffff;
        box-shadow: 0 3px 10px rgba(143, 184, 255, 0.45);
      }

      .dt-columns-wrap {
        position: relative;
      }

      .dt-columns-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        border: 1px solid rgba(143, 184, 255, 0.28);
        background: rgba(143, 184, 255, 0.12);
        color: var(--color-text, #2B3350);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.18s ease, box-shadow 0.18s ease;
      }

      .dt-columns-btn:hover,
      .dt-columns-btn.open {
        background: rgba(143, 184, 255, 0.22);
        box-shadow: 0 4px 12px rgba(143, 184, 255, 0.28);
      }

      .dt-columns-btn svg {
        width: 14px;
        height: 14px;
      }

      .dt-columns-popover {
        position: absolute;
        right: 0;
        top: calc(100% + 8px);
        min-width: 200px;
        padding: 10px;
        border-radius: 16px;
        background: var(--color-surface, #ffffff);
        border: 1px solid rgba(143, 184, 255, 0.28);
        box-shadow: 0 16px 36px -8px rgba(15, 23, 42, 0.2);
        z-index: 50;
      }

      .dt-columns-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 2px 4px 8px;
        border-bottom: 1px solid rgba(143, 184, 255, 0.18);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--color-text-muted, #8A94B3);
      }

      .dt-columns-reset {
        border: none;
        background: transparent;
        color: #7BA9FF;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }

      .dt-columns-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding-top: 8px;
        max-height: 240px;
        overflow-y: auto;
      }

      .dt-column-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 6px;
        border-radius: 8px;
        font-size: 12.5px;
        font-weight: 500;
        color: var(--color-text, #2B3350);
      }

      .dt-column-item:hover {
        background: rgba(143, 184, 255, 0.12);
      }

      .dt-column-check {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        flex: 1;
        min-width: 0;
      }

      .dt-column-actions {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }

      .dt-col-action-btn {
        border: none;
        background: transparent;
        color: var(--color-text-muted, #8A94B3);
        font-size: 11px;
        width: 22px;
        height: 22px;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .dt-col-action-btn:hover:not(:disabled) {
        background: rgba(143, 184, 255, 0.22);
        color: var(--color-text, #2B3350);
      }

      .dt-col-action-btn.active {
        background: rgba(143, 184, 255, 0.28);
        color: #2563eb;
      }

      .dt-col-action-btn:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .dt-col-pinned {
        position: sticky !important;
        left: 0;
        z-index: 4 !important;
        background: var(--color-surface, #ffffff) !important;
        box-shadow: 4px 0 12px -4px rgba(100, 140, 220, 0.18);
      }

      .table-wrapper[data-density='compact'] .table-scroll tbody td {
        padding-top: 5px !important;
        padding-bottom: 5px !important;
      }

      .table-wrapper[data-density='comfortable'] .table-scroll tbody td {
        padding-top: 13px !important;
        padding-bottom: 13px !important;
      }

      .table-scroll thead th {
        position: relative;
      }

      .dt-col-resizer {
        position: absolute;
        top: 4px;
        right: 0;
        bottom: 4px;
        width: 10px;
        cursor: col-resize;
        z-index: 6;
        border-right: 2px solid transparent;
        transition: border-color 0.15s ease;
      }

      .dt-col-resizer:hover,
      .dt-col-resizer.resizing {
        border-right-color: #7BA9FF;
      }

      .table-container {
        position: relative;
        overflow: hidden;
      }

      .dt-light-beam {
        position: absolute;
        left: 0;
        right: 0;
        top: -120px;
        height: 120px;
        background: linear-gradient(
          180deg,
          rgba(143, 184, 255, 0) 0%,
          rgba(143, 184, 255, 0.14) 50%,
          rgba(169, 199, 255, 0) 100%
        );
        pointer-events: none;
        z-index: 2;
      }

      @media (prefers-reduced-motion: reduce) {
        .dt-light-beam {
          display: none;
        }
      }

      .table-scroll table {
        border-collapse: separate !important;
        border-spacing: 0 4px !important;
      }

      .table-scroll tbody tr:not(.empty-row) {
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border-radius: 20px;
        box-shadow: 0 4px 16px -4px rgba(100, 140, 220, 0.08), 0 1px 3px rgba(100, 140, 220, 0.04);
        transition:
          transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.22s ease,
          background 0.22s ease;
      }

      .dark .table-scroll tbody tr:not(.empty-row),
      [data-theme='dark'] .table-scroll tbody tr:not(.empty-row),
      body.dark-mode .table-scroll tbody tr:not(.empty-row) {
        background: rgba(25, 35, 58, 0.85);
        box-shadow: 0 4px 16px -4px rgba(4, 8, 20, 0.4);
      }

      .table-scroll tbody tr:not(.empty-row):hover {
        transform: translateY(-2px);
        background: rgba(255, 255, 255, 0.98);
        box-shadow: 0 10px 28px -6px rgba(123, 169, 255, 0.24), inset 0 0 0 1px rgba(143, 184, 255, 0.35);
      }

      .dark .table-scroll tbody tr:not(.empty-row):hover,
      [data-theme='dark'] .table-scroll tbody tr:not(.empty-row):hover,
      body.dark-mode .table-scroll tbody tr:not(.empty-row):hover {
        background: rgba(32, 44, 72, 0.96);
        box-shadow: 0 10px 28px -6px rgba(143, 184, 255, 0.18), inset 0 0 0 1px rgba(143, 184, 255, 0.28);
      }

      .table-scroll tbody td {
        padding: 6px 12px !important;
        height: auto !important;
        text-align: left;
        background: transparent;
        border: none;
        color: var(--color-text-secondary);
        vertical-align: middle;
        transition: color 0.2s ease;
      }

      .table-scroll tbody tr:not(.empty-row) td:first-child {
        border-top-left-radius: 20px;
        border-bottom-left-radius: 20px;
      }

      .table-scroll tbody tr:not(.empty-row) td:last-child {
        border-top-right-radius: 20px;
        border-bottom-right-radius: 20px;
      }

      .table-scroll tbody tr:not(.empty-row).is-active,
      .table-scroll tbody tr:not(.empty-row):focus-within {
        position: relative;
        z-index: 5;
      }

      .table-scroll tbody tr:not(.empty-row).is-active {
        background: rgba(143, 184, 255, 0.14) !important;
        box-shadow: 0 8px 24px -6px rgba(123, 169, 255, 0.25), inset 0 0 0 1px rgba(143, 184, 255, 0.45) !important;
      }

      .table-scroll tbody tr:not(.empty-row).is-active td {
        background: transparent !important;
        border-color: transparent !important;
      }

      .actions-cell {
        text-align: right !important;
        white-space: nowrap;
      }

      .empty-row td.empty-cell {
        border-bottom: none;
        padding: 3rem 1.5rem;
        text-align: center;
      }

      .empty-state {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }

      .empty-icon {
        width: 42px;
        height: 42px;
        border-radius: var(--radius-pill);
        background: var(--color-surface-muted);
        color: var(--color-text-faint);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .empty-icon svg {
        width: 20px;
        height: 20px;
      }

      .empty-text {
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--color-text-muted);
      }

      .table-pagination {
        position: sticky;
        bottom: 0;
        z-index: 20;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 18px;
        background: var(--color-surface-subtle);
        border-top: 1px solid var(--color-border);
        font-size: 0.82rem;
        color: var(--color-text-muted);
      }

      .pagination-summary strong {
        color: var(--color-text);
        font-weight: 600;
      }

      .pagination-controls {
        display: flex;
        align-items: center;
        gap: 5px;
      }

      .page-btn {
        min-width: 32px;
        height: 32px;
        padding: 0 10px;
        border-radius: var(--radius-sm);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-secondary);
        font-size: 0.8rem;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition:
          background-color 0.16s ease,
          border-color 0.16s ease,
          color 0.16s ease,
          transform 0.14s ease,
          box-shadow 0.16s ease;
      }

      .page-btn:hover:not(:disabled):not(.active-page) {
        background: var(--color-surface-muted);
        border-color: var(--color-border-hover);
        color: var(--color-text);
        transform: translateY(-1px);
      }

      .page-btn.active-page {
        background: var(--color-primary);
        border-color: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 600;
        box-shadow: 0 2px 8px var(--color-primary-ring);
      }

      .page-btn.active-page:hover {
        background: var(--color-primary-hover);
        border-color: var(--color-primary-hover);
      }

      .page-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ],
})
export class DataTableComponent implements AfterViewInit, OnDestroy {
  @ViewChild('lightBeam') lightBeam?: ElementRef<HTMLDivElement>;
  @ViewChild('tableContainer') tableContainer?: ElementRef<HTMLDivElement>;
  private beamTween?: gsap.core.Tween;

  @Input() selectable = false;
  @Output() selectionChange = new EventEmitter<any[]>();
  @Output() bulkDelete = new EventEmitter<any[]>();

  selectedIndices = new Set<number>();
  private isDraggingSelection = false;
  private dragSelectMode: 'select' | 'deselect' = 'select';

  density: 'compact' | 'normal' | 'comfortable' = 'compact';
  columnsMenuOpen = false;
  discoveredColumns: { originalIndex: number; domIndex: number; label: string; visible: boolean; pinned: boolean }[] = [];

  private resizingTh: HTMLElement | null = null;
  private resizeStartX = 0;
  private resizeStartWidth = 0;
  private docPointerMove?: (e: PointerEvent) => void;
  private docPointerUp?: () => void;
  private docClick?: () => void;

  ngAfterViewInit(): void {
    const tbody = this.tableContainer?.nativeElement.querySelector('tbody');
    if (tbody) {
      autoAnimate(tbody, { duration: 240, easing: 'ease-out' });
    }

    setTimeout(() => this.initColumnsAndResizer());

    this.docClick = () => {
      this.columnsMenuOpen = false;
    };
    document.addEventListener('click', this.docClick);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced && tbody) {
      const rows = tbody.querySelectorAll('tr:not(.empty-row)');
      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.36,
            stagger: 0.03,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    }

    if (!prefersReduced && this.lightBeam?.nativeElement) {
      this.beamTween = gsap.fromTo(
        this.lightBeam.nativeElement,
        { y: 0 },
        {
          y: 820,
          duration: 7,
          ease: 'power1.inOut',
          repeat: -1,
        }
      );
    }
  }

  private initColumnsAndResizer(): void {
    const table = this.tableContainer?.nativeElement.querySelector('table');
    if (!table) return;

    const ths = Array.from(table.querySelectorAll('thead th')) as HTMLElement[];
    this.discoveredColumns = ths
      .map((th, index) => ({
        originalIndex: index,
        domIndex: index,
        label: (th.textContent || '').trim(),
        visible: true,
        pinned: false,
      }))
      .filter((col) => col.label.length > 0);

    ths.forEach((th) => {
      if (th.querySelector('.dt-col-resizer')) return;
      const resizer = document.createElement('span');
      resizer.className = 'dt-col-resizer';
      resizer.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (table.style.tableLayout !== 'fixed') {
          ths.forEach((colTh) => {
            colTh.style.width = `${colTh.offsetWidth}px`;
          });
          table.style.tableLayout = 'fixed';
        }
        resizer.classList.add('resizing');
        this.resizingTh = th;
        this.resizeStartX = e.clientX;
        this.resizeStartWidth = th.offsetWidth;
      });
      th.appendChild(resizer);
    });

    this.docPointerMove = (e: PointerEvent) => {
      if (!this.resizingTh) return;
      const newWidth = Math.max(72, this.resizeStartWidth + (e.clientX - this.resizeStartX));
      this.resizingTh.style.width = `${newWidth}px`;
      this.resizingTh.style.minWidth = `${newWidth}px`;
    };

    this.docPointerUp = () => {
      if (this.resizingTh) {
        this.resizingTh.querySelector('.dt-col-resizer')?.classList.remove('resizing');
      }
      this.resizingTh = null;
    };

    document.addEventListener('pointermove', this.docPointerMove);
    document.addEventListener('pointerup', this.docPointerUp);
  }

  setDensity(mode: 'compact' | 'normal' | 'comfortable'): void {
    this.density = mode;
  }

  toggleColumnsMenu(event: Event): void {
    event.stopPropagation();
    this.columnsMenuOpen = !this.columnsMenuOpen;
  }

  toggleColumn(listIndex: number): void {
    const col = this.discoveredColumns[listIndex];
    if (!col) return;
    col.visible = !col.visible;
    this.applyColumnVisibility(col.domIndex, col.visible);
  }

  togglePin(listIndex: number): void {
    const col = this.discoveredColumns[listIndex];
    if (!col) return;
    col.pinned = !col.pinned;
    const table = this.tableContainer?.nativeElement.querySelector('table');
    if (!table) return;
    const cells = table.querySelectorAll(`tr > *:nth-child(${col.domIndex + 1})`);
    cells.forEach((cell) => {
      cell.classList.toggle('dt-col-pinned', col.pinned);
    });
  }

  moveColumn(listIndex: number, direction: -1 | 1): void {
    const targetIndex = listIndex + direction;
    if (targetIndex < 0 || targetIndex >= this.discoveredColumns.length) return;

    const colA = this.discoveredColumns[listIndex];
    const colB = this.discoveredColumns[targetIndex];
    const table = this.tableContainer?.nativeElement.querySelector('table');
    if (!table) return;

    const rows = Array.from(table.querySelectorAll('tr'));
    rows.forEach((row) => {
      const children = Array.from(row.children);
      const cellA = children[colA.domIndex];
      const cellB = children[colB.domIndex];
      if (!cellA || !cellB) return;
      if (direction === -1) {
        row.insertBefore(cellA, cellB);
      } else {
        row.insertBefore(cellB, cellA);
      }
    });

    const tempDom = colA.domIndex;
    colA.domIndex = colB.domIndex;
    colB.domIndex = tempDom;
    this.discoveredColumns[listIndex] = colB;
    this.discoveredColumns[targetIndex] = colA;
  }

  resetColumns(): void {
    const table = this.tableContainer?.nativeElement.querySelector('table');
    this.discoveredColumns.forEach((col) => {
      col.visible = true;
      col.pinned = false;
      this.applyColumnVisibility(col.domIndex, true);
    });
    if (table) {
      table.querySelectorAll('.dt-col-pinned').forEach((el) => el.classList.remove('dt-col-pinned'));
    }
  }

  private applyColumnVisibility(colIndex: number, visible: boolean): void {
    const table = this.tableContainer?.nativeElement.querySelector('table');
    if (!table) return;
    const nth = colIndex + 1;
    const cells = table.querySelectorAll(`tr > *:nth-child(${nth})`);
    cells.forEach((cell) => {
      (cell as HTMLElement).style.display = visible ? '' : 'none';
    });
  }

  clearSelection(): void {
    this.selectedIndices.clear();
    this.selectionChange.emit([]);
  }

  emitBulkDelete(): void {
    const selectedRows = Array.from(this.selectedIndices).map((i) => this.rows[i] ?? i);
    this.bulkDelete.emit(selectedRows);
  }

  ngOnDestroy(): void {
    this.beamTween?.kill();
    if (this.docPointerMove) document.removeEventListener('pointermove', this.docPointerMove);
    if (this.docPointerUp) document.removeEventListener('pointerup', this.docPointerUp);
    if (this.docClick) document.removeEventListener('click', this.docClick);
  }
  @ContentChild('actions') actionsTemplate?: TemplateRef<unknown>;

  @Input() columns: TableColumn[] = [];
  @Input() rows: Record<string, unknown>[] = [];
  @Input() loading = false;
  @Input() loadingText = 'Loading data...';
  @Input() emptyText = 'No records found.';
  @Input() showPagination = true;
  @Input() page = 1;
  @Input() limit = 10;
  @Input() total = 0;
  @Input() totalPages = 1;
  @Input() rowGlider = true;

  @Output() readonly pageChange = new EventEmitter<number>();
  @Output() readonly rowClick = new EventEmitter<Record<string, unknown>>();

  get showingStart(): number {
    return this.total === 0 ? 0 : (this.page - 1) * this.limit + 1;
  }

  get showingEnd(): number {
    return Math.min(this.page * this.limit, this.total);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: Math.max(1, this.totalPages) }, (_, i) => i + 1);
  }
}
