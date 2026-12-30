import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { ApiService } from '../../../services/api.service';

export interface DropdownOption {
  id: number;
  label: string;
}

interface DropdownApiResponse {
  success: boolean;
  data: DropdownOption[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Component({
  selector: 'app-dropdown-select',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="ds-wrap">
      <div class="ds-trigger" (click)="toggleOpen()">
        @if (multiSelect && selectedItems.length > 0) {
          <div class="ds-chips">
            @for (item of selectedItems; track item.id) {
              <span class="ds-chip">
                {{ item.label }}
                <button
                  type="button"
                  class="ds-chip-remove"
                  (click)="$event.stopPropagation(); removeItem(item)"
                >
                  ✕
                </button>
              </span>
            }
          </div>
        } @else if (!multiSelect && selectedItems.length > 0) {
          <span class="ds-single-val">{{ selectedItems[0].label }}</span>
        } @else {
          <span class="ds-placeholder">{{ placeholder }}</span>
        }
        <span class="ds-arrow">▾</span>
      </div>

      @if (open()) {
        <div class="ds-menu" [class.open-up]="autoOpenUp()" (click)="$event.stopPropagation()">
          <div class="ds-search-row">
            <input
              #searchInput
              type="text"
              placeholder="Search..."
              [(ngModel)]="searchText"
              (ngModelChange)="onSearchInput($event)"
            />
            @if (loading()) {
              <span class="ds-spinner" aria-label="Loading"></span>
            }
          </div>

          @if (multiSelect && options().length > 0) {
            <div class="ds-bulk-actions">
              <button type="button" (click)="selectAll()">Select All</button>
              <button type="button" (click)="clearAll()">Clear All</button>
            </div>
          }

          <div class="ds-list" data-lenis-prevent (scroll)="onListScroll($event)">
            @if (loading() && options().length === 0) {
              <div class="ds-empty">Loading...</div>
            } @else if (options().length === 0) {
              <div class="ds-empty">No options found</div>
            } @else {
              @for (opt of options(); track opt.id) {
                <button
                  type="button"
                  class="ds-option"
                  [class.selected]="isSelected(opt.id)"
                  (click)="selectOption(opt)"
                >
                  @if (multiSelect) {
                    <input type="checkbox" [checked]="isSelected(opt.id)" readonly />
                  }
                  <span>{{ opt.label }}</span>
                </button>
              }
              @if (loading()) {
                <div class="ds-empty">Loading more...</div>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .ds-wrap {
        position: relative;
        width: 100%;
      }
      .ds-trigger {
        min-height: 34px;
        padding: 4px 12px;
        border: 1px solid rgba(203, 213, 225, 0.85);
        border-radius: 999px;
        background: rgba(226, 232, 240, 0.55);
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        box-shadow:
          inset 0 1px 1px rgba(255, 255, 255, 0.8),
          0 4px 16px rgba(15, 23, 42, 0.06);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        cursor: pointer;
        font-size: 0.8125rem;
        transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
      }
      .ds-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        flex: 1;
      }
      .ds-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 999px;
        background: var(--color-primary-soft, #eff6ff);
        color: var(--accent, #2563eb);
        font-size: 0.8rem;
        font-weight: 500;
      }
      .ds-chip-remove {
        border: none;
        background: transparent;
        color: inherit;
        cursor: pointer;
        padding: 0 2px;
        font-size: 0.75rem;
      }
      .ds-placeholder {
        color: var(--color-text-muted, #64748b);
        font-size: 0.9rem;
      }
      .ds-single-val {
        font-size: 0.9rem;
      }
      .ds-arrow {
        font-size: 0.8rem;
        color: var(--color-text-muted, #64748b);
      }
      .ds-menu {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        right: 0;
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 10px;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
        z-index: 60;
        overflow: hidden;
      }
      .ds-menu.open-up {
        top: auto;
        bottom: calc(100% + 4px);
      }
      .ds-search-row {
        padding: 8px;
        border-bottom: 1px solid var(--color-border, #e2e8f0);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ds-search-row input {
        flex: 1;
        padding: 7px 10px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 8px;
        font-size: 0.86rem;
        background: var(--color-surface, #ffffff);
        color: inherit;
      }
      .ds-spinner {
        width: 16px;
        height: 16px;
        border: 2px solid var(--color-border, #cbd5e1);
        border-top-color: var(--accent, #2563eb);
        border-radius: 50%;
        animation: ds-spin 0.6s linear infinite;
        flex-shrink: 0;
      }
      @keyframes ds-spin {
        to {
          transform: rotate(360deg);
        }
      }
      .ds-bulk-actions {
        display: flex;
        justify-content: space-between;
        padding: 6px 10px;
        border-bottom: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface-subtle, #f8fafc);
      }
      .ds-bulk-actions button {
        border: none;
        background: transparent;
        color: var(--accent, #2563eb);
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        padding: 2px 4px;
      }
      .ds-list {
        max-height: 220px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
      }
      .ds-option {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        font-size: 0.88rem;
        cursor: pointer;
      }
      .ds-option:hover,
      .ds-option.selected {
        background: var(--color-primary-soft, #eff6ff);
      }
      .ds-empty {
        padding: 14px;
        text-align: center;
        color: var(--color-text-muted, #64748b);
        font-size: 0.85rem;
      }
      .ds-pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 10px;
        border-top: 1px solid var(--color-border, #e2e8f0);
        font-size: 0.8rem;
      }
      .ds-pagination button {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--color-border, #dbe2ea);
        background: var(--color-surface, #ffffff);
        color: inherit;
        cursor: pointer;
      }
      .ds-pagination button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class DropdownSelectComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elRef = inject(ElementRef);
  private readonly search$ = new Subject<string>();

  @Input({ required: true }) type!: string;
  @Input() parentId: number | null = null;
  @Input() multiSelect = false;
  @Input() placeholder = '-- Select --';
  @Input() limit = 20;
  @Input() selectedItems: DropdownOption[] = [];

  @Output() readonly selectionChange = new EventEmitter<DropdownOption[]>();
  @Output() readonly dropdownClose = new EventEmitter<DropdownOption[]>();

  readonly open = signal(false);
  readonly autoOpenUp = signal(false);
  readonly loading = signal(false);
  readonly options = signal<DropdownOption[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(1);

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  searchText = '';

  @HostListener('document:click', ['$event'])
  onDocClick(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target) && this.open()) {
      this.open.set(false);
      this.dropdownClose.emit(this.selectedItems);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['parentId'] && !changes['parentId'].firstChange) {
      this.options.set([]);
      this.page.set(1);
      this.searchText = '';
    }
  }

  ngOnInit(): void {
    this.loadOptions();
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.loadOptions();
      });
  }

  toggleOpen(): void {
    const next = !this.open();
    if (next) {
      const rect = this.elRef.nativeElement.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      this.autoOpenUp.set(spaceBelow < 280 && spaceAbove > spaceBelow);
    }
    this.open.set(next);
    if (next) {
      setTimeout(() => this.searchInput?.nativeElement?.focus(), 0);
      if (this.options().length === 0) {
        this.loadOptions();
      }
    } else {
      this.dropdownClose.emit(this.selectedItems);
    }
  }

  onSearchInput(val: string): void {
    this.search$.next(val);
  }

  onListScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (
      !this.loading() &&
      this.page() < this.totalPages() &&
      el.scrollTop + el.clientHeight >= el.scrollHeight - 24
    ) {
      this.page.set(this.page() + 1);
      this.loadOptions(true);
    }
  }

  loadOptions(append = false): void {
    if (!this.type) return;
    this.loading.set(true);

    const query = new URLSearchParams();
    query.set('type', this.type);
    if (this.parentId) query.set('parentId', String(this.parentId));
    if (this.searchText.trim()) query.set('search', this.searchText.trim());
    query.set('page', String(this.page()));
    query.set('limit', String(this.limit));

    this.api
      .get<DropdownApiResponse>(`/shared/dropdown?${query.toString()}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const incoming = res?.data ?? [];
          this.options.set(append ? [...this.options(), ...incoming] : incoming);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
      });
  }

  isSelected(id: number): boolean {
    return this.selectedItems.some((item) => item.id === id);
  }

  selectOption(opt: DropdownOption): void {
    if (this.multiSelect) {
      const exists = this.isSelected(opt.id);
      const next = exists
        ? this.selectedItems.filter((item) => item.id !== opt.id)
        : [...this.selectedItems, opt];
      this.selectedItems = next;
      this.selectionChange.emit(next);
    } else {
      this.selectedItems = [opt];
      this.selectionChange.emit([opt]);
      this.open.set(false);
    }
  }

  removeItem(opt: DropdownOption): void {
    const next = this.selectedItems.filter((item) => item.id !== opt.id);
    this.selectedItems = next;
    this.selectionChange.emit(next);
  }

  selectAll(): void {
    const existingIds = new Set(this.selectedItems.map((i) => i.id));
    const merged = [
      ...this.selectedItems,
      ...this.options().filter((o) => !existingIds.has(o.id)),
    ];
    this.selectedItems = merged;
    this.selectionChange.emit(merged);
  }

  clearAll(): void {
    this.selectedItems = [];
    this.selectionChange.emit([]);
  }
}

