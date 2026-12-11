import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

export interface DuplicateLeadItem {
  rowNumber: number;
  leadName: string;
  phone: string;
}

export interface MissingMasterItem {
  rowNumber: number;
  field: string;
  value: string;
}

@Component({
  selector: 'app-lead-import-alert-modal',
  standalone: true,
  imports: [CommonModule, ActionButtonComponent],
  templateUrl: './lead-import-alert-modal.component.html',
  styleUrl: './lead-import-alert-modal.component.scss',
})
export class LeadImportAlertModalComponent {
  @Input() duplicates: DuplicateLeadItem[] = [];
  @Input() missingMasters: MissingMasterItem[] = [];
  @Output() readonly closed = new EventEmitter<void>();

  readonly copiedKey = signal<string | null>(null);

  copyText(text: string, key: string): void {
    navigator.clipboard?.writeText(text).then(() => {
      this.copiedKey.set(key);
      setTimeout(() => {
        if (this.copiedKey() === key) {
          this.copiedKey.set(null);
        }
      }, 1600);
    });
  }

  copyAllDuplicates(): void {
    const text = this.duplicates
      .map((d) => `Row ${d.rowNumber}: ${d.leadName} (${d.phone})`)
      .join('\n');
    this.copyText(text, 'all-dups');
  }

  copyAllMissing(): void {
    const text = this.missingMasters
      .map((m) => `Row ${m.rowNumber}: ${m.field} = "${m.value}"`)
      .join('\n');
    this.copyText(text, 'all-missing');
  }

  close(): void {
    this.closed.emit();
  }
}
