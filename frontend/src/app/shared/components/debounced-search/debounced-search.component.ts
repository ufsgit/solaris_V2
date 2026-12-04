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
        padding: 8px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.88rem;
        min-width: 220px;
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

