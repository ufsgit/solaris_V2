import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  inject,
  signal,
} from '@angular/core';

export interface ChatbotSelectOption {
  label: string;
  value: unknown;
  colorClass?: string;
}

const CHANNEL_COLOR_CLASSES = new Set(['whatsapp', 'facebook', 'instagram', 'website']);

@Component({
  selector: 'app-chatbot-select',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cb-channel-select" [class.cb-select-md]="size === 'md'" (click)="$event.stopPropagation()">
      <button
        type="button"
        [class]="'cb-channel-trigger ' + selectedColorClass()"
        [disabled]="disabled"
        [attr.aria-expanded]="open()"
        (click)="toggleOpen()"
      >
        <span class="cb-channel-label">{{ selectedLabel() }}</span>
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clip-rule="evenodd"
          />
        </svg>
      </button>

      @if (open()) {
        <div
          class="cb-channel-menu"
          [class.align-left]="menuAlign === 'left'"
          role="listbox"
        >
          @for (opt of options; track $index) {
            <button
              type="button"
              [class]="'cb-channel-option ' + optionColorClass(opt)"
              [class.active]="isSelected(opt)"
              (click)="selectOption(opt)"
            >
              {{ opt.label }}
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class ChatbotSelectComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @Input() options: ChatbotSelectOption[] = [];
  @Input() value: unknown = '';
  @Input() placeholder = 'Select...';
  @Input() size: 'sm' | 'md' = 'sm';
  @Input() menuAlign: 'left' | 'right' = 'left';
  @Input() disabled = false;

  @Output() readonly valueChange = new EventEmitter<any>();

  readonly open = signal(false);

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.open.set(false);
  }

  toggleOpen(): void {
    if (this.disabled) return;
    this.open.set(!this.open());
  }

  isSelected(opt: ChatbotSelectOption): boolean {
    return opt.value === this.value || (opt.value == null && this.value == null);
  }

  selectedLabel(): string {
    const match = this.options.find((o) => this.isSelected(o));
    return match ? match.label : this.placeholder;
  }

  optionColorClass(opt: ChatbotSelectOption): string {
    if (opt.colorClass) return opt.colorClass;
    const val = typeof opt.value === 'string' ? opt.value.toLowerCase() : '';
    return CHANNEL_COLOR_CLASSES.has(val) ? `ch-${val}` : '';
  }

  selectedColorClass(): string {
    const match = this.options.find((o) => this.isSelected(o));
    return match ? this.optionColorClass(match) : '';
  }

  selectOption(opt: ChatbotSelectOption): void {
    this.open.set(false);
    this.valueChange.emit(opt.value);
  }
}
