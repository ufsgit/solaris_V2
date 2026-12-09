import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface DropdownOption {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DropdownComponent),
      multi: true,
    },
  ],
  template: `
    <div
      class="shared-dropdown"
      [class.is-open]="isOpen()"
      [class.is-field]="variant === 'field'"
      [class.is-disabled]="disabled"
    >
      <button
        type="button"
        class="dropdown-trigger"
        [class.open]="isOpen()"
        [class.has-value]="hasActiveValue"
        [disabled]="disabled"
        [attr.aria-label]="ariaLabel || placeholder"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="listbox"
        (click)="toggleMenu($event)"
      >
        <span class="dropdown-trigger-label">{{ displayLabel }}</span>
        <svg
          class="dropdown-chevron"
          [class.rotated]="isOpen()"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fill-rule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clip-rule="evenodd"
          />
        </svg>
      </button>

      <div
        class="dropdown-menu"
        [class.open]="isOpen()"
        [class.align-left]="align === 'left'"
        role="listbox"
        [attr.aria-hidden]="!isOpen()"
        (click)="$event.stopPropagation()"
      >
        @if (searchable) {
          <div class="dropdown-search-row">
            <svg class="dropdown-search-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                clip-rule="evenodd"
              />
            </svg>
            <input
              #searchInput
              type="text"
              class="dropdown-search-input"
              [placeholder]="searchPlaceholder"
              [ngModel]="searchTerm()"
              (ngModelChange)="searchTerm.set($event)"
              (keydown)="$event.stopPropagation()"
              aria-label="Search options"
            />
            @if (searchTerm()) {
              <button
                type="button"
                class="dropdown-search-clear"
                (click)="searchTerm.set('')"
                aria-label="Clear search"
              >
                ×
              </button>
            }
          </div>
        }

        <div class="dropdown-options-list">
          @if (allOptionLabel !== null && allOptionLabel !== undefined && !searchTerm().trim()) {
            <button
              type="button"
              class="dropdown-option"
              role="option"
              [style.--item-index]="0"
              [class.active]="isOptionSelected(allOptionValue)"
              [attr.aria-selected]="isOptionSelected(allOptionValue)"
              (click)="selectOption(allOptionValue)"
            >
              <span>{{ allOptionLabel }}</span>
              @if (isOptionSelected(allOptionValue)) {
                <span class="dropdown-active-dot" aria-hidden="true"></span>
              }
            </button>
          }

          @for (opt of filteredOptions; track opt.value; let idx = $index) {
            <button
              type="button"
              class="dropdown-option"
              role="option"
              [style.--item-index]="idx + (allOptionLabel && !searchTerm().trim() ? 1 : 0)"
              [class.active]="isOptionSelected(opt.value)"
              [attr.aria-selected]="isOptionSelected(opt.value)"
              (click)="selectOption(opt.value)"
            >
              <span>{{ opt.label }}</span>
              @if (isOptionSelected(opt.value)) {
                <span class="dropdown-active-dot" aria-hidden="true"></span>
              }
            </button>
          } @empty {
            <div class="dropdown-empty">No matching options</div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }

      :host(.full-width) {
        display: block;
        width: 100%;
      }

      .shared-dropdown {
        position: relative;
        z-index: 30;
        perspective: 900px;
      }

      .shared-dropdown.is-open {
        z-index: 100;
      }

      .shared-dropdown.is-field {
        width: 100%;
      }

      .dropdown-trigger {
        height: 34px;
        padding: 0 12px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text-secondary);
        font-size: 12.5px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        white-space: nowrap;
        transition:
          border-color 0.18s ease,
          background-color 0.18s ease,
          color 0.18s ease,
          box-shadow 0.18s ease;
      }

      .shared-dropdown.is-field .dropdown-trigger {
        width: 100%;
        height: 40px;
        padding: 0 14px;
        border-radius: var(--radius-md);
        font-size: 13.5px;
      }

      .dropdown-trigger-label {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .dropdown-trigger:hover:not(:disabled) {
        border-color: var(--color-border-hover);
        background: var(--color-surface);
      }

      .dropdown-trigger.open {
        background: var(--color-surface);
        border-color: var(--color-primary);
        box-shadow: 0 0 0 3px var(--color-primary-ring);
        color: var(--color-text);
      }

      .dropdown-trigger.has-value {
        background: var(--color-primary-soft);
        border-color: var(--color-primary-border);
        color: var(--color-primary);
        font-weight: 600;
      }

      .shared-dropdown.is-field .dropdown-trigger.has-value {
        background: var(--color-surface);
        border-color: var(--color-border);
        color: var(--color-text);
        font-weight: 500;
      }

      .dropdown-trigger:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      .dropdown-chevron {
        width: 14px;
        height: 14px;
        opacity: 0.7;
        flex-shrink: 0;
        transition: transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease;
      }

      .dropdown-chevron.rotated {
        transform: rotate(180deg);
        opacity: 1;
      }

      .dropdown-menu {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        min-width: 210px;
        background: var(--color-surface);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid var(--color-border);
        border-radius: 14px;
        padding: 6px;
        box-shadow: var(--shadow-popover);
        z-index: 80;
        display: flex;
        flex-direction: column;
        gap: 4px;
        transform-origin: top center;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        clip-path: inset(0 0 100% 0 round 14px);
        transform: rotateX(-14deg) translateY(-8px) scaleY(0.92);
        transition:
          opacity 0.26s cubic-bezier(0.4, 0, 0.2, 1),
          transform 0.28s cubic-bezier(0.4, 0, 0.2, 1),
          clip-path 0.28s cubic-bezier(0.4, 0, 0.2, 1),
          visibility 0s linear 0.28s;
      }

      .dropdown-menu.align-left {
        right: auto;
        left: 0;
      }

      .shared-dropdown.is-field .dropdown-menu {
        width: 100%;
        left: 0;
        right: 0;
      }

      .dropdown-menu.open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
        clip-path: inset(0 0 0% 0 round 14px);
        transform: rotateX(0deg) translateY(0) scaleY(1);
        transition:
          opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.44s cubic-bezier(0.22, 1, 0.36, 1),
          clip-path 0.4s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0s linear 0s;
      }

      .dropdown-search-row {
        position: relative;
        display: flex;
        align-items: center;
        padding: 2px 2px 4px;
        border-bottom: 1px solid var(--color-border);
      }

      .dropdown-search-icon {
        position: absolute;
        left: 10px;
        width: 13px;
        height: 13px;
        color: var(--color-text-faint);
        pointer-events: none;
      }

      .dropdown-search-input {
        width: 100%;
        height: 30px;
        padding: 0 26px 0 28px;
        border-radius: 8px;
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text);
        font-size: 12px;
        outline: none;
        transition: border-color 0.16s ease, background-color 0.16s ease;
      }

      .dropdown-search-input::placeholder {
        color: var(--color-text-faint);
      }

      .dropdown-search-input:focus {
        background: var(--color-surface);
        border-color: var(--color-primary);
      }

      .dropdown-search-clear {
        position: absolute;
        right: 8px;
        border: none;
        background: transparent;
        color: var(--color-text-muted);
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
        padding: 2px;
      }

      .dropdown-options-list {
        max-height: 220px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 2px;
        scrollbar-width: thin;
        scrollbar-color: var(--color-border-hover) transparent;
      }

      .dropdown-option {
        position: relative;
        border: none;
        background: transparent;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 12px 7px 15px;
        border-radius: 9px;
        font-size: 12.5px;
        font-weight: 500;
        color: var(--color-tab-text);
        text-align: left;
        cursor: pointer;
        opacity: 0;
        transform: translateY(-8px) scale(0.96);
        transition:
          opacity 0.2s ease,
          transform 0.2s ease,
          background-color 0.2s ease,
          color 0.2s ease;
      }

      .dropdown-option::before {
        content: '';
        position: absolute;
        left: 5px;
        top: 50%;
        width: 3px;
        height: 55%;
        border-radius: 999px;
        background: var(--color-primary);
        transform: translateY(-50%) scaleY(0);
        opacity: 0;
        transition: transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.18s ease;
      }

      .dropdown-menu.open .dropdown-option {
        opacity: 1;
        transform: translateY(0) scale(1);
        transition:
          opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1) calc(40ms + var(--item-index, 0) * 28ms),
          transform 0.4s cubic-bezier(0.34, 1.45, 0.64, 1) calc(40ms + var(--item-index, 0) * 28ms),
          background-color 0.2s ease,
          color 0.2s ease;
      }

      .dropdown-option:hover,
      .dropdown-option.active {
        background: var(--color-surface-muted);
        color: var(--color-text);
      }

      .dropdown-option.active {
        font-weight: 600;
      }

      .dropdown-option:hover::before,
      .dropdown-option.active::before {
        transform: translateY(-50%) scaleY(1);
        opacity: 1;
      }

      .dropdown-active-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: var(--color-primary);
        box-shadow: 0 0 8px var(--color-primary-ring);
        flex-shrink: 0;
      }

      .dropdown-empty {
        padding: 12px 10px;
        text-align: center;
        font-size: 12px;
        color: var(--color-text-muted);
      }

      @media (prefers-reduced-motion: reduce) {
        .dropdown-chevron,
        .dropdown-menu,
        .dropdown-option {
          transition: none !important;
          transform: none !important;
          clip-path: none !important;
        }
      }
    `,
  ],
})
export class DropdownComponent implements ControlValueAccessor {
  private static activeInstance: DropdownComponent | null = null;
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  @Input() options: Array<string | DropdownOption> = [];
  @Input() value: string | number = '';
  @Input() placeholder = 'Select...';
  @Input() allOptionLabel: string | null = null;
  @Input() allOptionValue: string | number = '';
  @Input() searchable = true;
  @Input() searchPlaceholder = 'Search...';
  @Input() ariaLabel = '';
  @Input() variant: 'pill' | 'field' = 'pill';
  @Input() align: 'left' | 'right' = 'right';
  @Input() disabled = false;

  @Output() readonly valueChange = new EventEmitter<string | number>();

  readonly isOpen = signal(false);
  readonly searchTerm = signal('');

  private onChange: (value: string | number) => void = () => {};
  private onTouched: () => void = () => {};

  get normalizedOptions(): DropdownOption[] {
    return this.options.map((opt) =>
      typeof opt === 'string' ? { label: opt, value: opt } : opt
    );
  }

  get filteredOptions(): DropdownOption[] {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) return this.normalizedOptions;
    return this.normalizedOptions.filter((opt) =>
      opt.label.toLowerCase().includes(query)
    );
  }

  get hasActiveValue(): boolean {
    return (
      this.value !== '' &&
      this.value !== null &&
      this.value !== undefined &&
      this.value !== this.allOptionValue
    );
  }

  get displayLabel(): string {
    if (
      this.allOptionLabel !== null &&
      this.allOptionLabel !== undefined &&
      (this.value === this.allOptionValue || this.value === '' || this.value === null || this.value === undefined)
    ) {
      return this.allOptionLabel;
    }
    const matched = this.normalizedOptions.find(
      (opt) => String(opt.value) === String(this.value)
    );
    if (matched) return matched.label;
    if (this.value !== '' && this.value !== null && this.value !== undefined) {
      return String(this.value);
    }
    return this.placeholder;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.closeMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.closeMenu();
    }
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    if (this.disabled) return;
    if (this.isOpen()) {
      this.closeMenu();
    } else {
      if (DropdownComponent.activeInstance && DropdownComponent.activeInstance !== this) {
        DropdownComponent.activeInstance.closeMenu();
      }
      DropdownComponent.activeInstance = this;
      this.searchTerm.set('');
      this.isOpen.set(true);
      if (this.searchable) {
        setTimeout(() => this.searchInput?.nativeElement.focus(), 60);
      }
    }
  }

  closeMenu(): void {
    if (DropdownComponent.activeInstance === this) {
      DropdownComponent.activeInstance = null;
    }
    this.isOpen.set(false);
    this.searchTerm.set('');
    this.onTouched();
  }

  isOptionSelected(optionValue: string | number): boolean {
    return String(this.value ?? '') === String(optionValue);
  }

  selectOption(optionValue: string | number): void {
    this.value = optionValue;
    this.onChange(optionValue);
    this.valueChange.emit(optionValue);
    this.closeMenu();
  }

  writeValue(value: string | number | null): void {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string | number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }
}
