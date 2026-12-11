import { CommonModule } from '@angular/common';
import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-debounced-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <input
      type="text"
      class="debounced-search-input"
      [placeholder]="placeholder"
      [(ngModel)]="value"
      (ngModelChange)="onInputChange($event)"
    />
  `,
  styles: [
    `
      .debounced-search-input {
        height: 34px;
        min-height: 34px;
        padding: 4px 14px;
        border: 1px solid rgba(203, 213, 225, 0.85);
        border-radius: 999px;
        background: rgba(226, 232, 240, 0.55);
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        box-shadow:
          inset 0 1px 1px rgba(255, 255, 255, 0.8),
          0 4px 16px rgba(15, 23, 42, 0.06);
        color: var(--color-text, inherit);
        font-size: 0.8125rem;
        min-width: 200px;
        outline: none;
        transition:
          border-color 0.18s ease,
          box-shadow 0.18s ease,
          background-color 0.18s ease;
      }
      .debounced-search-input::placeholder {
        color: var(--color-text-muted, #64748b);
      }
      .debounced-search-input:hover {
        border-color: var(--color-border-strong, #cbd5e1);
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
      }
      .debounced-search-input:focus {
        border-color: var(--accent, #2563eb);
        background: var(--color-surface, #ffffff);
        box-shadow:
          0 0 0 3px rgba(37, 99, 235, 0.14),
          0 6px 18px rgba(37, 99, 235, 0.1);
      }
    `,
  ],
})
export class DebouncedSearchComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  @Input() placeholder = 'Search...';
  @Input() debounceMs = 300;
  @Input() value = '';

  @Output() readonly searchChange = new EventEmitter<string>();

  ngOnInit(): void {
    this.search$
      .pipe(
        debounceTime(this.debounceMs),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((val) => this.searchChange.emit(val));
  }

  onInputChange(val: string): void {
    this.search$.next(val);
  }
}

