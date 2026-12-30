import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  SaveSolarPlantBundlePayload,
  SolarPlantBundle,
} from '../../../models/solar-plant-bundle.model';
import { ApiService } from '../../../services/api.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface CompanyOptionRaw {
  companyId: number;
  companyName: string;
}

@Component({
  selector: 'app-solar-plant-bundle-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="spb-modal-backdrop" (click)="close.emit()">
        <div class="spb-modal" (click)="$event.stopPropagation()">
          <div class="spb-modal-head">
            <h3>{{ bundle ? 'Edit Solar Plant Bundle' : 'Add Solar Plant Bundle' }}</h3>
            <button type="button" class="spb-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="spb-modal-body" (ngSubmit)="onSubmit()">
            <div class="spb-field">
              <span>Company *</span>
              <app-dropdown
                [staticOptions]="companyOptions()"
                placeholder="Select company"
                [selectedItems]="selectedCompanyItems"
                (selectionChange)="onCompanyChange($event)"
              />
            </div>

            <label class="spb-field">
              <span>Bundle Name *</span>
              <input
                type="text"
                [(ngModel)]="bundleName"
                name="bundleName"
                placeholder="e.g. 5 kW Residential On-Grid"
                maxlength="255"
                required
              />
            </label>

            <div class="spb-grid">
              <label class="spb-field">
                <span>Capacity (kW) *</span>
                <input
                  type="number"
                  [(ngModel)]="capacityKw"
                  name="capacityKw"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </label>

              <label class="spb-field">
                <span>Total Cost</span>
                <input
                  type="number"
                  [(ngModel)]="totalCost"
                  name="totalCost"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
            </div>

            <label class="spb-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="spb-modal-actions">
              <app-action-button
                variant="secondary"
                [fullWidth]="false"
                label="Cancel"
                (pressed)="close.emit()"
              ></app-action-button>
              <app-action-button
                type="submit"
                variant="primary"
                [fullWidth]="false"
                [disabled]="saving"
                [label]="bundle ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .spb-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .spb-modal {
        width: 100%;
        max-width: 520px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .spb-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .spb-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .spb-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .spb-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .spb-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .spb-grid {
          grid-template-columns: 1fr;
        }
      }
      .spb-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .spb-field input[type='text'],
      .spb-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .spb-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .spb-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class SolarPlantBundleModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() bundle: SolarPlantBundle | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveSolarPlantBundlePayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);

  companyId: number | null = null;
  bundleName = '';
  capacityKw: number | null = null;
  totalCost = 0;
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  ngOnInit(): void {
    this.api.get<{ data?: CompanyOptionRaw[] }>('/web/companies?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((c) => ({
          id: Number(c.companyId),
          label: c.companyName || `Company #${c.companyId}`,
        }));
        this.companyOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['bundle']) {
      if (this.bundle) {
        this.companyId = this.bundle.companyId;
        this.bundleName = this.bundle.bundleName;
        this.capacityKw = Number(this.bundle.capacityKw ?? 0);
        this.totalCost = Number(this.bundle.totalCost ?? 0);
        this.isActive = this.bundle.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.bundleName = '';
        this.capacityKw = null;
        this.totalCost = 0;
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    const trimmedName = this.bundleName.trim();
    if (!this.companyId || !trimmedName || !this.capacityKw || this.capacityKw <= 0) return;

    const companyName =
      this.companyOptions().find((c) => Number(c.id) === Number(this.companyId))?.label ?? null;

    this.save.emit({
      companyId: Number(this.companyId),
      companyName,
      bundleName: trimmedName,
      capacityKw: Number(this.capacityKw),
      totalCost: Number(this.totalCost || 0),
      isActive: this.isActive,
    });
  }
}
