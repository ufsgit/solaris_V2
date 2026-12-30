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
  SaveUserWarehousePermissionPayload,
  UserWarehousePermission,
} from '../../../models/user-warehouse-permission.model';
import { ApiService } from '../../../services/api.service';
import { WarehouseService } from '../../../services/warehouse.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface UserOptionRaw {
  id: number;
  fullName?: string;
  username?: string;
}

@Component({
  selector: 'app-user-warehouse-permission-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="uwp-modal-backdrop" (click)="close.emit()">
        <div class="uwp-modal" (click)="$event.stopPropagation()">
          <div class="uwp-modal-head">
            <h3>
              {{ permission ? 'Edit Warehouse Permission' : 'Add Warehouse Permission' }}
            </h3>
            <button type="button" class="uwp-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="uwp-modal-body" (ngSubmit)="onSubmit()">
            <div class="uwp-grid">
              <div class="uwp-field">
                <span>User *</span>
                <app-dropdown
                  [staticOptions]="userOptions()"
                  placeholder="Select user"
                  [selectedItems]="selectedUserItems"
                  (selectionChange)="onUserChange($event)"
                />
              </div>

              <div class="uwp-field">
                <span>Warehouse *</span>
                <app-dropdown
                  [staticOptions]="warehouseOptions()"
                  placeholder="Select warehouse"
                  [selectedItems]="selectedWarehouseItems"
                  (selectionChange)="onWarehouseChange($event)"
                />
              </div>
            </div>

            <div class="uwp-checks">
              <label class="uwp-check">
                <input type="checkbox" [(ngModel)]="canView" name="canView" />
                Can View
              </label>

              <label class="uwp-check">
                <input type="checkbox" [(ngModel)]="canEdit" name="canEdit" />
                Can Edit
              </label>

              <label class="uwp-check">
                <input type="checkbox" [(ngModel)]="canApprove" name="canApprove" />
                Can Approve
              </label>

              <label class="uwp-check">
                <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
                Active
              </label>
            </div>

            <div class="uwp-modal-actions">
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
                [label]="permission ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .uwp-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .uwp-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .uwp-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .uwp-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .uwp-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .uwp-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .uwp-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .uwp-grid {
          grid-template-columns: 1fr;
        }
      }
      .uwp-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .uwp-checks {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        padding: 6px 0;
      }
      .uwp-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .uwp-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class UserWarehousePermissionModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly warehouseService = inject(WarehouseService);

  @Input() open = false;
  @Input() saving = false;
  @Input() permission: UserWarehousePermission | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveUserWarehousePermissionPayload>();

  readonly userOptions = signal<SingleDropdownOption[]>([]);
  readonly warehouseOptions = signal<SingleDropdownOption[]>([]);

  userId: number | null = null;
  warehouseId: number | null = null;
  canView = false;
  canEdit = false;
  canApprove = false;
  isActive = true;

  get selectedUserItems(): SingleDropdownOption[] {
    if (!this.userId) return [];
    const found = this.userOptions().find((o) => o.id === this.userId);
    return found ? [found] : [{ id: this.userId, label: `User #${this.userId}` }];
  }

  get selectedWarehouseItems(): SingleDropdownOption[] {
    if (!this.warehouseId) return [];
    const found = this.warehouseOptions().find((o) => o.id === this.warehouseId);
    return found
      ? [found]
      : [{ id: this.warehouseId, label: `Warehouse #${this.warehouseId}` }];
  }

  ngOnInit(): void {
    this.api.get<{ data?: UserOptionRaw[] }>('/web/users?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((u) => ({
          id: Number(u.id),
          label: u.fullName || u.username || `User #${u.id}`,
        }));
        this.userOptions.set(list);
      },
    });

    this.warehouseService.getWarehouses({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((w) => ({
          id: Number(w.id),
          label: w.code ? `${w.name} (${w.code})` : w.name,
        }));
        this.warehouseOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['permission']) {
      if (this.permission) {
        this.userId = this.permission.userId;
        this.warehouseId = this.permission.warehouseId;
        this.canView = this.permission.canView;
        this.canEdit = this.permission.canEdit;
        this.canApprove = this.permission.canApprove;
        this.isActive = this.permission.isActive;
      } else if (this.open) {
        this.userId = null;
        this.warehouseId = null;
        this.canView = true;
        this.canEdit = false;
        this.canApprove = false;
        this.isActive = true;
      }
    }
  }

  onUserChange(items: SingleDropdownOption[]): void {
    this.userId = items[0]?.id ?? null;
  }

  onWarehouseChange(items: SingleDropdownOption[]): void {
    this.warehouseId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    if (!this.userId || !this.warehouseId) return;

    const userName =
      this.userOptions().find((u) => Number(u.id) === Number(this.userId))?.label ?? null;
    const warehouseName =
      this.warehouseOptions().find((w) => Number(w.id) === Number(this.warehouseId))?.label ?? null;

    this.save.emit({
      userId: Number(this.userId),
      userName,
      warehouseId: Number(this.warehouseId),
      warehouseName,
      canView: this.canView,
      canEdit: this.canEdit,
      canApprove: this.canApprove,
      isActive: this.isActive,
    });
  }
}
