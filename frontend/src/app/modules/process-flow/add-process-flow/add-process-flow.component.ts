import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { CustomFieldsService } from '../../../services/custom-fields.service';
import { DocumentsService } from '../../../services/documents.service';
import { ProcessFlowService } from '../../../services/process-flow.service';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

export interface AddedProcessFlowTask {
  companyId: number | null;
  companyName: string;
  branchId: number | null;
  branchName: string;
  departmentId: number | null;
  departmentName: string;
  taskTypeId: number | null;
  taskName: string;
  showUser: boolean;
  userId: number | null;
  userName: string;
}

export interface ProcessFlowDocument {
  id?: number;
  name: string;
  selected: boolean;
  mandatory: boolean;
}

export interface SelectableCustomField {
  id: number;
  label: string;
  fieldType: string;
  hasMultiOptions: boolean;
  options: string[];
  dropdownOptions: SingleDropdownOption[];
  selectedValueItems: SingleDropdownOption[];
  selected: boolean;
  value: string;
  isViewOnly: boolean;
  isEvent: boolean;
  isDataEntry: boolean;
  isMandatory: boolean;
}

@Component({
  selector: 'app-add-process-flow',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, DropdownComponent],
  templateUrl: './add-process-flow.component.html',
  styleUrl: './add-process-flow.component.scss',
})
export class AddProcessFlowComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly customFieldsService = inject(CustomFieldsService);
  private readonly documentsService = inject(DocumentsService);
  private readonly processFlowService = inject(ProcessFlowService);

  readonly editingFlowId = signal<number | null>(null);

  selectedEnquiryForItems: SingleDropdownOption[] = [];
  selectedTaskTypeId: number | null = null;
  selectedCreateTaskTypeId: number | null = null;
  readonly taskTypeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'Site Visit' },
    { id: 2, label: 'Installation' },
    { id: 3, label: 'Documentation' },
  ];
  selectedTaskTypeItems: SingleDropdownOption[] = [];
  selectedTaskTypeStatusItems: SingleDropdownOption[] = [];
  selectedLeadStatusItems: SingleDropdownOption[] = [];
  updateInLeadCustomer = false;

  selectedCompanyItems: SingleDropdownOption[] = [];
  selectedBranchItems: SingleDropdownOption[] = [];
  selectedDepartmentItems: SingleDropdownOption[] = [];
  selectedCompanyId: number | null = null;
  selectedBranchId: number | null = null;
  selectedDepartmentId: number | null = null;
  selectedCreateTaskTypeItems: SingleDropdownOption[] = [];
  selectedUserItems: SingleDropdownOption[] = [];
  showUserField = false;

  readonly saving = signal(false);

  readonly isCustomFieldsModalOpen = signal(false);
  readonly customFields = signal<SelectableCustomField[]>([]);
  readonly committedCustomFields = signal<SelectableCustomField[]>([]);
  readonly cfLoading = signal(false);
  private cfPage = 1;
  private readonly cfLimit = 20;
  private cfTotalPages = 1;
  readonly docLoading = signal(false);
  private docPage = 1;
  private readonly docLimit = 20;
  private docTotalPages = 1;
  readonly addedTasks = signal<AddedProcessFlowTask[]>([]);
  editingTaskIndex: number | null = null;
  readonly documents = signal<ProcessFlowDocument[]>([]);

  ngOnInit(): void {
    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    if (Number.isInteger(idParam) && idParam > 0) {
      this.editingFlowId.set(idParam);
      this.loadFlowForEdit(idParam);
    }

    this.loadDocuments(false);

    this.loadCustomFields(false);
  }

  loadDocuments(append = false): void {
    if (this.docLoading()) return;
    this.docLoading.set(true);
    this.documentsService
      .getDocumentTypes(undefined, this.docPage, this.docLimit)
      .pipe(finalize(() => this.docLoading.set(false)))
      .subscribe({
        next: (res) => {
          const docs: ProcessFlowDocument[] = (res?.data ?? []).map((d) => ({
            id: d.id,
            name: d.name,
            selected: false,
            mandatory: false,
          }));
          this.documents.set(append ? [...this.documents(), ...docs] : docs);
          this.docTotalPages = res?.pagination?.totalPages ?? 1;
        },
      });
  }

  onDocumentsScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (
      !this.docLoading() &&
      this.docPage < this.docTotalPages &&
      el.scrollTop + el.clientHeight >= el.scrollHeight - 24
    ) {
      this.docPage += 1;
      this.loadDocuments(true);
    }
  }

  loadCustomFields(append = false): void {
    if (this.cfLoading()) return;
    this.cfLoading.set(true);
    this.processFlowService
      .getProcessFlowCustomFields(this.cfPage, this.cfLimit)
      .pipe(finalize(() => this.cfLoading.set(false)))
      .subscribe({
        next: (res) => {
          const list = (res?.data ?? [])
            .filter((f) =>
              Boolean((f as any).showInProcessFlow ?? (f as any).show_in_process_flow)
            )
            .map((f) => {
            const rawOpts = (f as any).options ?? (f as any).optionsText ?? [];
            const opts: string[] = Array.isArray(rawOpts)
              ? rawOpts
                  .map((o: any) =>
                    typeof o === 'string'
                      ? o
                      : (o.optionLabel ?? o.option_label ?? o.label ?? '')
                  )
                  .filter(Boolean)
              : typeof rawOpts === 'string'
              ? rawOpts
                  .split(',')
                  .map((s: string) => s.trim())
                  .filter(Boolean)
              : [];
            return {
              id: f.fieldId,
              label: f.fieldLabel ?? '',
              fieldType: (f.fieldType ?? 'text').toLowerCase(),
              hasMultiOptions: Boolean(
                (f as any).hasMultiOptions ??
                  (f as any).has_multi_options ??
                  (f as any).has_multioption
              ),
              options: opts,
              dropdownOptions: opts.map((opt, idx) => ({ id: idx + 1, label: opt })),
              selectedValueItems: [],
              selected: false,
              value: '',
              isViewOnly: false,
              isEvent: false,
              isDataEntry: false,
              isMandatory: false,
            };
          });
          this.customFields.set(append ? [...this.customFields(), ...list] : list);
          this.cfTotalPages = res?.pagination?.totalPages ?? 1;
        },
      });
  }

  onCustomFieldsScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (
      !this.cfLoading() &&
      this.cfPage < this.cfTotalPages &&
      el.scrollTop + el.clientHeight >= el.scrollHeight - 24
    ) {
      this.cfPage += 1;
      this.loadCustomFields(true);
    }
  }

  get selectedCustomFields(): SelectableCustomField[] {
    return this.committedCustomFields();
  }

  get selectedCustomFieldsCount(): number {
    return this.committedCustomFields().length;
  }

  openCustomFieldsModal(): void {
    this.isCustomFieldsModalOpen.set(true);
  }

  closeCustomFieldsModal(): void {
    this.isCustomFieldsModalOpen.set(false);
  }

  applyCustomFieldsModal(): void {
    this.committedCustomFields.set(
      this.customFields()
        .filter((f) => f.selected)
        .map((f) => ({ ...f }))
    );
    this.isCustomFieldsModalOpen.set(false);
  }

  onFieldDropdownSelect(
    field: SelectableCustomField,
    items: SingleDropdownOption[]
  ): void {
    field.selectedValueItems = items;
    field.value = items[0]?.label ?? '';
    this.onFieldControlChange(field);
  }

  onFieldControlChange(
    field: SelectableCustomField,
    changed?: 'viewOnly' | 'dataEntry'
  ): void {
    if (changed === 'viewOnly' && field.isViewOnly) {
      field.isDataEntry = false;
    } else if (changed === 'dataEntry' && field.isDataEntry) {
      field.isViewOnly = false;
    }
    field.selected = Boolean(
      (field.value && field.value.trim() !== '') ||
        field.isViewOnly ||
        field.isEvent ||
        field.isDataEntry ||
        field.isMandatory
    );
  }

  toggleCustomField(field: SelectableCustomField): void {
    const willSelect = !field.selected;
    this.customFields.update((list) =>
      list.map((item) =>
        item.id === field.id
          ? {
              ...item,
              selected: willSelect,
              value: willSelect ? item.value : '',
              isViewOnly: willSelect ? item.isViewOnly : false,
              isEvent: willSelect ? item.isEvent : false,
              isDataEntry: willSelect ? item.isDataEntry : false,
              isMandatory: willSelect ? item.isMandatory : false,
            }
          : item
      )
    );

    if (
      willSelect &&
      field.options.length === 0 &&
      (field.fieldType === 'dropdown' ||
        field.fieldType === 'select' ||
        field.fieldType === 'radio' ||
        field.fieldType === 'multiselect')
    ) {
      this.customFieldsService.getOptions(field.id).subscribe({
        next: (res) => {
          const opts = (res?.data ?? [])
            .map((o: any) => o.optionLabel ?? o.option_label ?? o.label ?? '')
            .filter(Boolean);
          this.customFields.update((list) =>
            list.map((item) =>
              item.id === field.id ? { ...item, options: opts } : item
            )
          );
        },
      });
    }
  }

  onEnquiryForSelect(items: SingleDropdownOption[]): void {
    this.selectedEnquiryForItems = items;
  }

  onTaskTypeSelect(items: SingleDropdownOption[]): void {
    this.selectedTaskTypeItems = items;
  }

  onTaskTypeStatusSelect(items: SingleDropdownOption[]): void {
    this.selectedTaskTypeStatusItems = items;
  }

  onLeadStatusSelect(items: SingleDropdownOption[]): void {
    this.selectedLeadStatusItems = items;
  }

  onCompanySelect(items: SingleDropdownOption[]): void {
    this.selectedCompanyItems = items;
    this.selectedCompanyId = items[0]?.id ?? null;
    this.selectedBranchItems = [];
    this.selectedBranchId = null;
    this.selectedDepartmentItems = [];
    this.selectedDepartmentId = null;
    this.selectedUserItems = [];
  }

  onBranchSelect(items: SingleDropdownOption[]): void {
    this.selectedBranchItems = items;
    this.selectedBranchId = items[0]?.id ?? null;
    this.selectedDepartmentItems = [];
    this.selectedDepartmentId = null;
    this.selectedUserItems = [];
  }

  onDepartmentSelect(items: SingleDropdownOption[]): void {
    this.selectedDepartmentItems = items;
    this.selectedDepartmentId = items[0]?.id ?? null;
    this.selectedUserItems = [];
  }

  onCreateTaskTypeSelect(items: SingleDropdownOption[]): void {
    this.selectedCreateTaskTypeItems = items;
  }

  onUserSelect(items: SingleDropdownOption[]): void {
    this.selectedUserItems = items;
  }

  addTaskToFlow(): void {
    const co = this.selectedCompanyItems[0];
    const br = this.selectedBranchItems[0];
    const dp = this.selectedDepartmentItems[0];
    const ct = this.taskTypeOptions.find((o) => o.id === this.selectedCreateTaskTypeId);
    const usr = this.selectedUserItems[0];

    if (!br && !dp && !ct) return;

    const newTask: AddedProcessFlowTask = {
      companyId: co?.id ?? null,
      companyName: co?.label ?? '',
      branchId: br?.id ?? null,
      branchName: br?.label ?? '',
      departmentId: dp?.id ?? null,
      departmentName: dp?.label ?? '',
      taskTypeId: ct?.id ?? null,
      taskName: ct?.label ?? '',
      showUser: this.showUserField,
      userId: usr?.id ?? null,
      userName: usr?.label ?? '',
    };

    if (this.editingTaskIndex !== null) {
      const idx = this.editingTaskIndex;
      this.addedTasks.update((list) => list.map((t, i) => (i === idx ? newTask : t)));
      this.editingTaskIndex = null;
    } else {
      this.addedTasks.update((list) => [...list, newTask]);
    }

    this.selectedCompanyItems = [];
    this.selectedCompanyId = null;
    this.selectedBranchItems = [];
    this.selectedBranchId = null;
    this.selectedDepartmentItems = [];
    this.selectedCreateTaskTypeId = null;
    this.showUserField = false;
    this.selectedUserItems = [];
  }

  editAddedTask(index: number): void {
    const t = this.addedTasks()[index];
    if (!t) return;
    this.editingTaskIndex = index;
    this.selectedCompanyId = t.companyId;
    this.selectedCompanyItems = t.companyId ? [{ id: t.companyId, label: t.companyName }] : [];
    this.selectedBranchId = t.branchId;
    this.selectedBranchItems = t.branchId ? [{ id: t.branchId, label: t.branchName }] : [];
    this.selectedDepartmentId = t.departmentId;
    this.selectedDepartmentItems = t.departmentId ? [{ id: t.departmentId, label: t.departmentName }] : [];
    this.selectedCreateTaskTypeId = t.taskTypeId;
    this.showUserField = t.showUser;
    this.selectedUserItems = t.userId ? [{ id: t.userId, label: t.userName }] : [];
    document
      .querySelector('.apf-create-task-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  removeAddedTask(index: number): void {
    this.addedTasks.update((list) => list.filter((_, i) => i !== index));
    if (this.editingTaskIndex === index) {
      this.editingTaskIndex = null;
    }
  }

  goBack(): void {
    void this.router.navigate(['/process-flow']);
  }

  loadFlowForEdit(id: number): void {
    this.processFlowService.getProcessFlowById(id).subscribe({
      next: (res) => {
        const d = res?.data;
        if (!d) return;
        if (d.enquiryForId) {
          this.selectedEnquiryForItems = [{ id: d.enquiryForId, label: d.enquiryForName || '' }];
        }
        this.selectedTaskTypeId = d.taskTypeId ?? null;
        if (d.statusId) {
          this.selectedTaskTypeStatusItems = [{ id: d.statusId, label: d.statusName || '' }];
        }
        this.updateInLeadCustomer = Boolean(d.updateInLeadStatus);
        if (d.leadStatusId) {
          this.selectedLeadStatusItems = [{ id: d.leadStatusId, label: d.leadStatusName || '' }];
        }
        if (d.task) {
          if (d.task.branchId) {
            this.selectedBranchItems = [{ id: d.task.branchId, label: d.task.branchName || '' }];
            this.selectedBranchId = d.task.branchId;
          }
          if (d.task.departmentId) {
            this.selectedDepartmentItems = [{ id: d.task.departmentId, label: d.task.departmentName || '' }];
          }
          this.selectedCreateTaskTypeId = d.task.taskTypeId ?? null;
          this.showUserField = Boolean(d.task.showUser);
          if (d.task.userId) {
            this.selectedUserItems = [{ id: d.task.userId, label: d.task.userName || '' }];
          }
        }
        if (Array.isArray(d.customFields) && d.customFields.length > 0) {
          this.committedCustomFields.set(
            d.customFields.map((cf: any) => ({
              id: cf.id,
              label: cf.label || '',
              fieldType: cf.fieldType || 'text',
              hasMultiOptions: false,
              options: [],
              dropdownOptions: [],
              selectedValueItems: cf.value ? [{ id: 1, label: cf.value }] : [],
              selected: true,
              value: cf.value || '',
              isViewOnly: Boolean(cf.isViewOnly),
              isEvent: Boolean(cf.isEvent),
              isDataEntry: Boolean(cf.isDataEntry),
              isMandatory: Boolean(cf.isMandatory),
            }))
          );
        }
      },
    });
  }

  onSubmit(): void {
    if (this.saving()) return;
    this.saving.set(true);

    const ef = this.selectedEnquiryForItems[0];
    const tt = this.taskTypeOptions.find((o) => o.id === this.selectedTaskTypeId);
    const st = this.selectedTaskTypeStatusItems[0];
    const ls = this.selectedLeadStatusItems[0];
    const br = this.selectedBranchItems[0];
    const dp = this.selectedDepartmentItems[0];
    const ct = this.taskTypeOptions.find((o) => o.id === this.selectedCreateTaskTypeId);
    const usr = this.selectedUserItems[0];

    const payload = {
      enquiryForId: ef?.id ?? null,
      enquiryForName: ef?.label ?? '',
      taskTypeId: tt?.id ?? null,
      taskTypeName: tt?.label ?? '',
      statusId: st?.id ?? null,
      statusName: st?.label ?? '',
      updateInLeadStatus: this.updateInLeadCustomer,
      leadStatusId: ls?.id ?? null,
      leadStatusName: ls?.label ?? '',
      customFields: this.committedCustomFields().map((cf) => ({
        id: cf.id,
        label: cf.label,
        fieldType: cf.fieldType,
        value: cf.value,
        isViewOnly: cf.isViewOnly,
        isEvent: cf.isEvent,
        isDataEntry: cf.isDataEntry,
        isMandatory: cf.isMandatory,
      })),
      task:
        br || dp || ct
          ? {
              branchId: br?.id ?? null,
              branchName: br?.label ?? '',
              departmentId: dp?.id ?? null,
              departmentName: dp?.label ?? '',
              taskTypeId: ct?.id ?? null,
              taskName: ct?.label ?? '',
              showUser: this.showUserField,
              userId: usr?.id ?? null,
              userName: usr?.label ?? '',
            }
          : null,
      documents: this.documents(),
    };

    const editId = this.editingFlowId();
    const req$ = editId
      ? this.processFlowService.updateProcessFlow(editId, payload)
      : this.processFlowService.createProcessFlow(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.goBack();
      },
    });
  }
}
