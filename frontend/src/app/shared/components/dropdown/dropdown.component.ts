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

export interface SingleDropdownOption {
  id: number;
  label: string;
}

export interface DropdownOption {
  label: string;
  value: unknown;
}

interface DropdownApiResponse {
  success: boolean;
  data: SingleDropdownOption[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dd-wrap" [class.is-open]="open()">
      <div class="dd-trigger" [class.disabled]="disabled" (click)="toggleOpen()">
        @if (selectedItems.length > 0) {
          <span class="dd-val">{{ selectedItems[0].label }}</span>
        } @else {
          <span class="dd-placeholder">{{ placeholder }}</span>
        }
        <span class="dd-arrow">▾</span>
      </div>

      @if (open()) {
        <div class="dd-menu" [class.open-up]="openUp || autoOpenUp()" (click)="$event.stopPropagation()">
          <div class="dd-search-row">
            <input
              #searchInput
              type="text"
              placeholder="Search..."
              [(ngModel)]="searchText"
              (ngModelChange)="onSearchInput($event)"
            />
            @if (loading()) {
              <span class="dd-spinner" aria-label="Loading"></span>
            }
          </div>

          <div class="dd-list" data-lenis-prevent (scroll)="onListScroll($event)">
            @if (loading() && options().length === 0) {
              <div class="dd-empty">Loading...</div>
            } @else if (options().length === 0) {
              <div class="dd-empty">No options found</div>
            } @else {
              @for (opt of options(); track opt.id) {
                <button
                  type="button"
                  class="dd-option"
                  [class.selected]="selectedItems.length > 0 && selectedItems[0].id === opt.id"
                  (click)="selectOption(opt)"
                >
                  {{ opt.label }}
                </button>
              }
              @if (loading()) {
                <div class="dd-empty">Loading more...</div>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 148px;
      }
      .dd-wrap {
        position: relative;
        z-index: 30;
        width: 100%;
      }
      .dd-wrap.is-open {
        z-index: 1000;
      }

      .shared-dropdown.is-field {
        width: 100%;
      }
      .dd-trigger {
        height: 34px;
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
        box-sizing: border-box;
        font-size: 0.8125rem;
        transition: border-color 0.3s ease-in-out, box-shadow 0.3s ease-in-out, background-color 0.3s ease-in-out;
      }
      .dd-trigger:hover:not(.disabled) {
        border-color: var(--color-border-strong, #cbd5e1);
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
      }
      .dd-wrap.is-open .dd-trigger:not(.disabled) {
        border-color: var(--accent, #2563eb);
        background: var(--color-surface, #ffffff);
        box-shadow:
          0 0 0 3px rgba(37, 99, 235, 0.14),
          0 8px 20px rgba(37, 99, 235, 0.12);
      }
      .dd-trigger.disabled {
        opacity: 0.6;
        cursor: not-allowed;
        background: var(--color-surface-subtle, #f1f5f9);
      }
      .dd-placeholder {
        color: var(--color-text-muted, #64748b);
        font-size: 0.9rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dd-val {
        font-size: 0.9rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dd-arrow {
        font-size: 0.8rem;
        color: var(--color-text-muted, #64748b);
        flex-shrink: 0;
        transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .dd-wrap.is-open .dd-arrow {
        transform: rotate(180deg);
        color: var(--accent, #2563eb);
      }
      .dd-menu {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        min-width: 100%;
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 32px rgba(15, 23, 42, 0.14);
        z-index: 60;
        overflow: hidden;
        transform-origin: top center;
        animation: dd-menu-enter 0.16s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .dd-menu.open-up {
        top: auto;
        bottom: calc(100% + 6px);
        transform-origin: bottom center;
      }
      @keyframes dd-menu-enter {
        from {
          opacity: 0;
          transform: translateY(-6px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }
      .dd-search-row {
        padding: 8px;
        border-bottom: 1px solid var(--color-border, #e2e8f0);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .dd-search-row input {
        flex: 1;
        min-width: 0;
        padding: 7px 10px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 8px;
        font-size: 0.86rem;
        background: var(--color-surface, #ffffff);
        color: inherit;
        outline: none;
        transition: border-color 0.16s ease, box-shadow 0.16s ease;
      }
      .dd-search-row input:focus {
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
      }
      .dd-spinner {
        width: 16px;
        height: 16px;
        border: 2px solid var(--color-border, #cbd5e1);
        border-top-color: var(--accent, #2563eb);
        border-radius: 50%;
        animation: dd-spin 0.6s linear infinite;
        flex-shrink: 0;
      }
      @keyframes dd-spin {
        to {
          transform: rotate(360deg);
        }
      }
      .dd-list {
        max-height: 220px;
        overflow-y: auto;
        overscroll-behavior: contain;
        display: flex;
        flex-direction: column;
        padding: 4px;
        gap: 2px;
        scrollbar-width: thin;
        scrollbar-color: rgba(148, 163, 184, 0.5) transparent;
      }
      .dd-list::-webkit-scrollbar {
        width: 6px;
      }
      .dd-list::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.5);
        border-radius: 999px;
      }
      .dd-option {
        flex-shrink: 0;
        padding: 8px 10px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: inherit;
        text-align: left;
        font-size: 0.88rem;
        cursor: pointer;
        transition: background-color 0.25s ease-in-out, color 0.25s ease-in-out;
      }
      .dd-option:hover,
      .dd-option.selected {
        background: var(--color-primary-soft, #eff6ff);
        color: var(--accent, #2563eb);
      }
      .dd-empty {
        padding: 14px;
        text-align: center;
        color: var(--color-text-muted, #64748b);
        font-size: 0.85rem;
      }
      .dd-pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 10px;
        border-top: 1px solid var(--color-border, #e2e8f0);
        font-size: 0.8rem;
      }
      .dd-pagination button {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--color-border, #dbe2ea);
        background: var(--color-surface, #ffffff);
        color: inherit;
        cursor: pointer;
      }
      .dd-pagination button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class DropdownComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elRef = inject(ElementRef);
  private readonly search$ = new Subject<string>();

  @Input() type = '';
  @Input() staticOptions?: SingleDropdownOption[];
  @Input() parentId: number | null = null;
  @Input() requireParent = false;
  @Input() placeholder = '-- Select --';
  @Input() limit = 20;
  @Input() disabled = false;
  @Input() defaultOptionLabel?: string;
  @Input() clearable = false;
  @Input() selectedItems: SingleDropdownOption[] = [];
  @Input() openUp = false;

  @Output() readonly selectionChange = new EventEmitter<SingleDropdownOption[]>();

  readonly open = signal(false);
  readonly autoOpenUp = signal(false);
  readonly loading = signal(false);
  readonly options = signal<SingleDropdownOption[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(1);

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  searchText = '';

  @HostListener('document:click', ['$event'])
  onDocClick(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['disabled'] && this.disabled) {
      this.open.set(false);
    }
    if (changes['type'] && !changes['type'].firstChange) {
      this.options.set([]);
      this.page.set(1);
      this.totalPages.set(1);
      this.searchText = '';
      this.open.set(false);
    }
    if (changes['parentId'] && !changes['parentId'].firstChange) {
      this.options.set([]);
      this.page.set(1);
      this.searchText = '';
      if (this.parentId) {
        this.loadOptions();
      }
    }
  }

  ngOnInit(): void {
    if (!this.requireParent || this.parentId) {
      this.loadOptions();
    }
    this.search$
      .pipe(debounceTime(1000), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.loadOptions();
      });
  }

  toggleOpen(): void {
    if (this.disabled) return;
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
    if (this.staticOptions) {
      const term = this.searchText.trim().toLowerCase();
      const filtered = term
        ? this.staticOptions.filter((o) => o.label.toLowerCase().includes(term))
        : this.staticOptions;
      this.options.set(filtered);
      this.totalPages.set(1);
      return;
    }
    if (!this.type) return;
    if (this.requireParent && !this.parentId) {
      this.options.set([]);
      this.totalPages.set(1);
      return;
    }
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
          const list =
            !append && this.defaultOptionLabel && !this.searchText.trim()
              ? [{ id: 0, label: this.defaultOptionLabel }, ...incoming]
              : incoming;
          const nextOptions = append ? [...this.options(), ...list] : list;
          this.options.set(nextOptions);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
          if (this.selectedItems.length > 0) {
            this.selectedItems = this.selectedItems.map((item) => {
              const match = nextOptions.find((o) => o.id === item.id);
              return match ?? item;
            });
          }
        },
      });
  }

  selectOption(opt: SingleDropdownOption): void {
    this.selectedItems = [opt];
    this.selectionChange.emit([opt]);
    this.open.set(false);
  }
}
