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
        <div class="dd-menu" (click)="$event.stopPropagation()">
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

          <div class="dd-list" (scroll)="onListScroll($event)">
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
      .dd-wrap {
        position: relative;
        z-index: 30;
        perspective: 900px;
      }
      .dd-wrap.is-open {
        z-index: 1000;
      }

      .shared-dropdown.is-field {
        width: 100%;
      }
      .dd-trigger {
        min-height: 40px;
        padding: 6px 12px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 10px;
        background: var(--color-surface, #ffffff);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        cursor: pointer;
      }
      .dd-trigger.disabled {
        opacity: 0.6;
        cursor: not-allowed;
        background: var(--color-surface-subtle, #f1f5f9);
      }
      .dd-placeholder {
        color: var(--color-text-muted, #64748b);
        font-size: 0.9rem;
      }
      .dd-val {
        font-size: 0.9rem;
      }
      .dd-arrow {
        font-size: 0.8rem;
        color: var(--color-text-muted, #64748b);
      }
      .dd-menu {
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
      .dd-search-row {
        padding: 8px;
        border-bottom: 1px solid var(--color-border, #e2e8f0);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .dd-search-row input {
        flex: 1;
        padding: 7px 10px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 8px;
        font-size: 0.86rem;
        background: var(--color-surface, #ffffff);
        color: inherit;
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
        display: flex;
        flex-direction: column;
      }
      .dd-option {
        padding: 8px 12px;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        font-size: 0.88rem;
        cursor: pointer;
      }
      .dd-option:hover,
      .dd-option.selected {
        background: var(--color-primary-soft, #eff6ff);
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

  @Input({ required: true }) type!: string;
  @Input() parentId: number | null = null;
  @Input() placeholder = '-- Select --';
  @Input() limit = 20;
  @Input() disabled = false;
  @Input() selectedItems: SingleDropdownOption[] = [];

  @Output() readonly selectionChange = new EventEmitter<SingleDropdownOption[]>();

  readonly open = signal(false);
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
    if (changes['parentId'] && !changes['parentId'].firstChange) {
      this.options.set([]);
      this.page.set(1);
      this.searchText = '';
    }
  }

  ngOnInit(): void {
    this.loadOptions();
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

  selectOption(opt: SingleDropdownOption): void {
    this.selectedItems = [opt];
    this.selectionChange.emit([opt]);
    this.open.set(false);
  }
}
