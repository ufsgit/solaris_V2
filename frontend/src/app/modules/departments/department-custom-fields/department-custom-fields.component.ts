import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import {
  CustomFieldOption,
  DepartmentCustomFieldSelection,
  DepartmentItem,
  EnquiryForOption,
} from '../../../models/department.model';
import { AlertService } from '../../../services/alert.service';
import { DepartmentService } from '../../../services/department.service';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-department-custom-fields',
  standalone: true,
  imports: [CommonModule, FormsModule, LoaderComponent, AppNavbarComponent, ActionButtonComponent],
  templateUrl: './department-custom-fields.component.html',
})
export class DepartmentCustomFieldsComponent implements OnInit, OnChanges {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly departmentService = inject(DepartmentService);
  private readonly alertService = inject(AlertService);

  @Input() departmentId: number | null = null;
  @Input() embedded = false;

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<void>();

  readonly department = signal<DepartmentItem | null>(null);
  readonly enquiryFors = signal<EnquiryForOption[]>([]);
  readonly availableFields = signal<CustomFieldOption[]>([]);
  readonly selectionsMap = signal<Record<number, number[]>>({});

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly activePickerEfId = signal<number | null>(null);
  readonly fieldSearchQuery = signal('');

  readonly departmentName = computed(
    () => this.department()?.departmentName || 'Department'
  );

  readonly filteredAvailableFields = computed(() => {
    const query = this.fieldSearchQuery().trim().toLowerCase();
    const fields = this.availableFields();
    if (!query) return fields;
    return fields.filter(
      (f) =>
        f.fieldLabel.toLowerCase().includes(query) ||
        f.fieldName.toLowerCase().includes(query)
    );
  });

  private resolvedDepartmentId: number | null = null;

  ngOnInit(): void {
    if (this.departmentId) {
      this.resolvedDepartmentId = this.departmentId;
      this.loadCustomFields(this.departmentId);
      return;
    }

    const routeId = Number(this.route.snapshot.paramMap.get('id'));
    if (Number.isInteger(routeId) && routeId > 0) {
      this.resolvedDepartmentId = routeId;
      this.loadCustomFields(routeId);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['departmentId'] && this.departmentId) {
      this.resolvedDepartmentId = this.departmentId;
      this.loadCustomFields(this.departmentId);
    }
  }

  loadCustomFields(deptId: number): void {
    this.loading.set(true);
    this.departmentService
      .getDepartmentCustomFields(deptId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.department.set(res.data.department);
            this.enquiryFors.set(res.data.enquiryFors || []);
            this.availableFields.set(res.data.availableFields || []);

            const map: Record<number, number[]> = {};
            for (const ef of res.data.enquiryFors || []) {
              map[ef.id] = [];
            }
            for (const sel of res.data.selections || []) {
              if (!map[sel.efId]) {
                map[sel.efId] = [];
              }
              if (!map[sel.efId].includes(sel.fieldId)) {
                map[sel.efId].push(sel.fieldId);
              }
            }
            this.selectionsMap.set(map);
          }
        },
        error: () => {
          this.alertService.error('Error', 'Failed to load custom fields.');
        },
      });
  }

  getSelectedFields(efId: number): CustomFieldOption[] {
    const selectedIds = this.selectionsMap()[efId] || [];
    const byId = new Map(this.availableFields().map((f) => [f.id, f]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((f): f is CustomFieldOption => Boolean(f));
  }

  isFieldSelected(efId: number, fieldId: number): boolean {
    return (this.selectionsMap()[efId] || []).includes(fieldId);
  }

  toggleFieldPicker(efId: number): void {
    if (this.activePickerEfId() === efId) {
      this.activePickerEfId.set(null);
    } else {
      this.fieldSearchQuery.set('');
      this.activePickerEfId.set(efId);
    }
  }

  closeFieldPicker(): void {
    this.activePickerEfId.set(null);
  }

  toggleField(efId: number, fieldId: number): void {
    this.selectionsMap.update((current) => {
      const existing = current[efId] || [];
      const next = existing.includes(fieldId)
        ? existing.filter((id) => id !== fieldId)
        : [...existing, fieldId];
      return { ...current, [efId]: next };
    });
  }

  removeField(efId: number, fieldId: number): void {
    this.selectionsMap.update((current) => {
      const existing = current[efId] || [];
      return {
        ...current,
        [efId]: existing.filter((id) => id !== fieldId),
      };
    });
  }

  onCancel(): void {
    if (this.embedded) {
      this.closed.emit();
    } else {
      this.router.navigate(['/departments']);
    }
  }

  saveChanges(): void {
    if (!this.resolvedDepartmentId) return;

    const payload: DepartmentCustomFieldSelection[] = [];
    const map = this.selectionsMap();
    for (const [efIdStr, fieldIds] of Object.entries(map)) {
      const efId = Number(efIdStr);
      for (const fieldId of fieldIds) {
        payload.push({ efId, fieldId });
      }
    }

    this.saving.set(true);
    this.departmentService
      .saveDepartmentCustomFields(this.resolvedDepartmentId, payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.alertService.success(
              'Saved',
              res.message || 'Custom fields updated successfully.'
            );
            if (this.embedded) {
              this.saved.emit();
            } else {
              this.router.navigate(['/departments']);
            }
          }
        },
        error: () => {
          this.alertService.error('Error', 'Failed to save custom fields.');
        },
      });
  }
}
