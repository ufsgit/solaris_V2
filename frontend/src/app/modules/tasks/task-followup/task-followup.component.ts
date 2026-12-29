import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../../../services/api.service';
import { AlertService } from '../../../services/alert.service';
import { DropdownComponent, SingleDropdownOption } from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-task-followup',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent],
  template: `
    @if (open && task) {
      <div class="tf-backdrop" (click)="close.emit()">
        <div class="tf-modal" (click)="$event.stopPropagation()">
          <div class="tf-head">
            <div>
              <h3>Task Follow-up</h3>
              <p class="tf-sub">
                {{ task.taskTypeName || task.taskName }}@if (task.leadName || task.lead_name) { · {{ task.leadName || task.lead_name }} }@if (task.taskStatusName) { · Current Status: <strong>{{ task.taskStatusName }}</strong> }
              </p>
            </div>
            <button type="button" class="tf-close" (click)="close.emit()">✕</button>
          </div>

          <form class="tf-body" (ngSubmit)="onSubmit()">
            <div class="tf-field">
              <label>Task Status <span class="req">*</span></label>
              @if (loadingStatuses()) {
                <div class="tf-status-empty">Loading statuses...</div>
              } @else if (taskTypeStatuses().length === 0) {
                <div class="tf-status-empty">No task statuses configured for this task type.</div>
              } @else {
                <div class="tf-status-chips" role="radiogroup" aria-label="Task Status">
                  @for (st of taskTypeStatuses(); track st.id) {
                    <button
                      type="button"
                      class="tf-status-chip"
                      [class.active]="selectedStatus.length > 0 && selectedStatus[0].id === st.id"
                      (click)="onStatusSelect([st])"
                    >
                      {{ st.label }}
                    </button>
                  }
                </div>
              }
            </div>

            @if (showFollowupDate()) {
              <div class="tf-field">
                <label for="tf_next_date">Next Follow-up Date</label>
                <input
                  id="tf_next_date"
                  name="nextFollowupDate"
                  type="date"
                  [(ngModel)]="nextFollowupDate"
                />
              </div>
            }

            @if (showRemark()) {
              <div class="tf-field">
                <label for="tf_remark">Remark</label>
                <textarea
                  id="tf_remark"
                  name="remark"
                  rows="3"
                  placeholder="Enter remark..."
                  [(ngModel)]="remark"
                ></textarea>
              </div>
            }

            @if (processFlowData(); as pf) {
              @if (visibleCustomFields().length > 0) {
                <div class="tf-pf-box">
                  <div class="tf-pf-title">Custom Fields</div>
                  @for (cf of visibleCustomFields(); track cf.id) {
                    <div class="tf-pf-row">
                      <span>{{ cf.customFieldName }}@if (cf.isMandatory) { <span class="req">*</span> }</span>
                      @if (cf.isDataEntry) {
                        @if (cf.options?.length > 0) {
                          <div class="tf-cf-dd">
                            <app-dropdown
                              [staticOptions]="getCustomFieldStaticOptions(cf)"
                              placeholder="-- Select --"
                              [clearable]="!cf.isMandatory"
                              [selectedItems]="getCustomFieldDropdownSelection(cf)"
                              (selectionChange)="onCustomFieldDropdownSelect(cf, $event)"
                            />
                          </div>
                        } @else {
                          <input
                            class="tf-cf-input"
                            [type]="cf.customFieldType === 'number' ? 'number' : (cf.customFieldType === 'date' ? 'date' : 'text')"
                            [name]="'cf_' + cf.customFieldId"
                            [(ngModel)]="customFieldValues[cf.customFieldId]"
                            (ngModelChange)="onCustomFieldChange(cf, $event)"
                            [placeholder]="cf.optionName || 'Enter value...'"
                          />
                        }
                      } @else {
                        <span>{{ cf.currentValue || cf.optionName || '—' }}</span>
                      }
                    </div>
                  }
                </div>
              }

              @if (pf.documents?.length > 0) {
                <div class="tf-pf-box">
                  <div class="tf-pf-title">Documents</div>
                  @for (doc of pf.documents; track doc.processFlowDocumentId) {
                    <div class="tf-pf-row">
                      <span>{{ doc.documentName }}@if (doc.isMandatory) { <span class="req">*</span> }</span>
                      <div class="tf-doc-actions">
                        @if (doc.isView) {
                          @if (doc.documentPath) {
                            <button type="button" class="tf-doc-btn" (click)="viewDocument(doc)">View</button>
                          } @else {
                            <span class="tf-doc-empty">No file</span>
                          }
                        }
                        @if (doc.isSelect) {
                          <input
                            type="file"
                            class="tf-doc-file"
                            (change)="onDocumentFileSelect(doc, $event)"
                          />
                        }
                      </div>
                    </div>
                  }
                </div>
              }

              @if (pf.nextTasks?.length > 0) {
                <div class="tf-pf-box">
                  <div class="tf-pf-title">Next Task</div>
                  @for (nt of pf.nextTasks; track nt.flowTaskId) {
                    <div class="tf-pf-row">
                      <strong>{{ nt.taskName }}</strong>
                      <span>
                        @if (nt.companyName) { {{ nt.companyName }} }
                        @if (nt.branchName) { @if (nt.companyName) { · }{{ nt.branchName }} }
                        @if (nt.departmentName) { @if (nt.companyName || nt.branchName) { · }{{ nt.departmentName }} }
                        @if (nt.showUser && nt.userName) { @if (nt.companyName || nt.branchName || nt.departmentName) { · }{{ nt.userName }} }
                      </span>
                    </div>
                    @if (nt.showUser && !nt.userId) {
                      <div class="tf-pf-row">
                        <span>Assign User</span>
                        <div class="tf-nt-user-dd">
                          <app-dropdown
                            type="user"
                            [parentId]="nt.departmentId || null"
                            placeholder="Select User"
                            [selectedItems]="nextTaskUserSelections[nt.flowTaskId] || []"
                            (selectionChange)="onNextTaskUserSelect(nt, $event)"
                          />
                        </div>
                      </div>
                    }
                  }
                </div>
              }
            }

            <div class="tf-actions">
              <button type="button" class="tf-btn-cancel" [disabled]="saving()" (click)="close.emit()">
                Cancel
              </button>
              <button type="submit" class="tf-btn-save" [disabled]="saving()">
                {{ saving() ? 'Saving...' : 'Save Follow-up' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .tf-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        padding: 16px;
      }
      .tf-modal {
        width: 100%;
        max-width: 760px;
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 14px;
        padding: 24px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .tf-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 16px;
      }
      .tf-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .tf-sub {
        margin: 4px 0 0;
        font-size: 0.85rem;
        color: var(--color-text-muted, #64748b);
      }
      .tf-close {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .tf-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .tf-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .tf-field label {
        font-size: 0.85rem;
        font-weight: 600;
      }
      .req {
        color: #dc2626;
      }
      .tf-field input,
      .tf-field textarea {
        padding: 8px 12px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 8px;
        font-size: 0.9rem;
        background: var(--color-surface-subtle, #ffffff);
        color: var(--color-text, inherit);
      }
      .tf-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 8px;
      }
      .tf-btn-cancel {
        padding: 8px 16px;
        border-radius: 8px;
        border: 1px solid var(--color-border, #dbe2ea);
        background: var(--color-surface-subtle, #ffffff);
        color: var(--color-text, inherit);
        cursor: pointer;
      }
      .tf-btn-save {
        padding: 8px 18px;
        border-radius: 8px;
        border: none;
        background: var(--primary-color, #2563eb);
        color: #ffffff;
        font-weight: 600;
        cursor: pointer;
      }
      .tf-pf-box {
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 10px;
        padding: 10px 12px;
        background: var(--color-surface-subtle, #f8fafc);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .tf-pf-title {
        font-size: 0.8rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--color-text-muted, #64748b);
      }
      .tf-pf-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 0.88rem;
        gap: 8px;
      }
      .tf-cf-input {
        padding: 6px 10px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 6px;
        font-size: 0.88rem;
        min-width: 180px;
      }
      .tf-doc-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .tf-doc-btn {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--color-border, #dbe2ea);
        background: #ffffff;
        font-size: 0.8rem;
        cursor: pointer;
      }
      .tf-doc-empty {
        font-size: 0.8rem;
        color: var(--color-text-muted, #64748b);
      }
      .tf-doc-file {
        font-size: 0.8rem;
        max-width: 190px;
      }
      .tf-nt-user-dd {
        min-width: 210px;
      }
      .tf-cf-dd {
        min-width: 180px;
      }
      .tf-status-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .tf-status-chip {
        display: inline-flex;
        align-items: center;
        padding: 6px 14px;
        border-radius: 999px;
        border: 1px solid var(--color-border, #dbe2ea);
        background: var(--color-surface-subtle, #f8fafc);
        color: var(--color-text, #1e293b);
        font-size: 0.85rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .tf-status-chip:hover {
        border-color: var(--primary-color, #2563eb);
        color: var(--primary-color, #2563eb);
      }
      .tf-status-chip.active {
        background: var(--primary-color, #2563eb);
        border-color: var(--primary-color, #2563eb);
        color: #ffffff;
        font-weight: 600;
      }
      .tf-status-empty {
        font-size: 0.85rem;
        color: var(--color-text-muted, #64748b);
        padding: 4px 0;
      }
    `,
  ],
})
export class TaskFollowupComponent implements OnChanges {
  private readonly api = inject(ApiService);
  private readonly alertService = inject(AlertService);

  @Input() open = false;
  @Input() task: any = null;
  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<any>();

  readonly saving = signal(false);
  readonly loadingStatuses = signal(false);
  readonly taskTypeStatuses = signal<SingleDropdownOption[]>([]);
  readonly processFlowData = signal<any>(null);
  readonly showFollowupDate = signal(false);
  readonly showRemark = signal(false);
  selectedStatus: SingleDropdownOption[] = [];
  nextFollowupDate = '';
  remark = '';
  customFieldValues: Record<number, any> = {};
  nextTaskUserSelections: Record<number, SingleDropdownOption[]> = {};

  visibleCustomFields(): any[] {
    const fields = this.processFlowData()?.customFields;
    if (!Array.isArray(fields)) return [];
    return fields.filter((cf: any) => Boolean(cf.isViewOnly || cf.isDataEntry));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['task']) && this.open && this.task) {
      this.selectedStatus = [];
      this.nextFollowupDate = '';
      this.remark = '';
      this.customFieldValues = {};
      this.nextTaskUserSelections = {};
      this.showFollowupDate.set(false);
      this.showRemark.set(false);
      this.processFlowData.set(null);
      this.loadTaskTypeStatuses();
    }
  }

  private loadTaskTypeStatuses(): void {
    const taskTypeId = Number(this.task?.taskTypeId ?? this.task?.task_type_id);
    if (!taskTypeId) {
      this.taskTypeStatuses.set([]);
      return;
    }
    this.loadingStatuses.set(true);
    this.api
      .get<{ success: boolean; data: Array<{ id: number; name: string }> }>(
        `/shared/task-type/${taskTypeId}/task-type-status`
      )
      .pipe(finalize(() => this.loadingStatuses.set(false)))
      .subscribe({
        next: (res) => {
          const list = Array.isArray(res?.data) ? res.data : [];
          this.taskTypeStatuses.set(
            list.map((s) => ({ id: Number(s.id), label: String(s.name || '') }))
          );
        },
        error: () => this.taskTypeStatuses.set([]),
      });
  }

  onStatusSelect(items: SingleDropdownOption[]): void {
    this.selectedStatus = items;
    const statusId = items[0]?.id;
    this.customFieldValues = {};
    this.nextTaskUserSelections = {};
    if (!statusId) {
      this.showFollowupDate.set(false);
      this.showRemark.set(false);
      this.nextFollowupDate = '';
      this.remark = '';
      this.processFlowData.set(null);
      return;
    }

    this.api.get<{ success: boolean; data: any }>(`/web/status/${statusId}`).subscribe({
      next: (res) => {
        const s = res?.data;
        const canFollow = Boolean(Number(s?.isFollow ?? s?.is_follow ?? 0));
        const canRemark = Boolean(Number(s?.isRemark ?? s?.is_remark ?? 0));
        this.showFollowupDate.set(canFollow);
        this.showRemark.set(canRemark);
        if (!canFollow) {
          this.nextFollowupDate = '';
        } else if (!this.nextFollowupDate && this.task?.nextFollowupDate) {
          this.nextFollowupDate = String(this.task.nextFollowupDate).slice(0, 10);
        }
        if (!canRemark) {
          this.remark = '';
        }
      },
      error: () => {
        this.showFollowupDate.set(false);
        this.showRemark.set(false);
      },
    });

    this.loadProcessFlow(statusId, 'taskStatus');
  }

  onNextTaskUserSelect(nt: any, items: SingleDropdownOption[]): void {
    this.nextTaskUserSelections[nt.flowTaskId] = items;
  }

  getCustomFieldStaticOptions(cf: any): SingleDropdownOption[] {
    if (!Array.isArray(cf._staticOptions)) {
      cf._staticOptions = (Array.isArray(cf.options) ? cf.options : []).map((opt: any) => ({
        id: Number(opt.optionId),
        label: String(opt.optionLabel ?? ''),
      }));
    }
    return cf._staticOptions;
  }

  getCustomFieldDropdownSelection(cf: any): SingleDropdownOption[] {
    const val = this.customFieldValues[cf.customFieldId];
    if (val === undefined || val === null || String(val).trim() === '') return [];
    const match = this.getCustomFieldStaticOptions(cf).find(
      (opt) => String(opt.id) === String(val) || opt.label === String(val)
    );
    return match ? [match] : [];
  }

  onCustomFieldDropdownSelect(cf: any, items: SingleDropdownOption[]): void {
    const val = items[0]?.id !== undefined ? String(items[0].id) : '';
    this.onCustomFieldChange(cf, val);
  }

  onCustomFieldChange(cf: any, value: any): void {
    this.customFieldValues[cf.customFieldId] = value;
    const shouldTrigger =
      Boolean(cf.isEvent) ||
      (Boolean(cf.isFlow) && Boolean(this.processFlowData()?.requiresEventSelection));
    if (shouldTrigger && cf.isDataEntry && this.selectedStatus[0]?.id) {
      this.loadProcessFlow(this.selectedStatus[0].id, 'customFields');
    }
  }

  viewDocument(doc: any): void {
    if (!doc?.documentPath) return;
    window.open(doc.documentPath, '_blank', 'noopener');
  }

  onDocumentFileSelect(doc: any, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const leadId = Number(this.task?.leadId ?? this.task?.lead_id);
    if (!file || !leadId) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentTypeId', String(doc.documentTypeId));
    formData.append('documentTypeName', String(doc.documentName || ''));

    this.api.post<{ success: boolean; data: any }>(`/web/lead-documents/${leadId}`, formData).subscribe({
      next: (res) => {
        if (res?.data?.documentPath) {
          doc.documentPath = res.data.documentPath;
          doc.uploadedFileName = res.data.documentName || file.name;
        }
        void this.alertService.success('Document uploaded.', 'Success');
      },
      error: () => {
        // Handled by ApiService
      },
    });
  }

  private loadProcessFlow(statusId: number, source: 'taskStatus' | 'customFields' = 'taskStatus'): void {
    const taskTypeId = Number(this.task?.taskTypeId ?? this.task?.task_type_id);
    if (!taskTypeId || !statusId) return;

    const query = new URLSearchParams();
    const leadId = Number(this.task?.leadId ?? this.task?.lead_id);
    if (leadId) query.set('leadId', String(leadId));

    const pfString = String(
      this.task?.processFlowString ?? this.task?.process_flow_string ?? ''
    ).trim();
    const rawEfId = this.task?.enquiryForId ?? this.task?.enquiry_for_id;
    const efId = Array.isArray(rawEfId)
      ? Number(rawEfId[0])
      : Number(rawEfId);

    const existingFields = Array.isArray(this.processFlowData()?.customFields)
      ? this.processFlowData()!.customFields
      : [];
    const requiresEventSel = Boolean(this.processFlowData()?.requiresEventSelection);
    const eventFieldIds = new Set(
      existingFields
        .filter((cf: any) => Boolean(cf.isEvent) || (Boolean(cf.isFlow) && requiresEventSel))
        .map((cf: any) => Number(cf.customFieldId))
    );

    const eventEntries =
      source === 'customFields'
        ? Object.entries(this.customFieldValues)
            .filter(
              ([id, val]) =>
                eventFieldIds.has(Number(id)) &&
                val !== undefined &&
                val !== null &&
                String(val).trim() !== ''
            )
            .map(([customFieldId, optionId]) => ({
              customFieldId: Number(customFieldId),
              optionId: String(optionId).trim(),
            }))
            .sort((a, b) => a.customFieldId - b.customFieldId)
        : [];

    if (efId > 0) {
      const base = `${efId}-${taskTypeId}-${statusId}`;
      const cfPart = eventEntries.map((e) => `${e.customFieldId}[${e.optionId}]`).join('-');
      query.set('processFlowString', cfPart ? `${base}-${cfPart}` : base);
    } else if (pfString) {
      query.set('processFlowString', pfString);
    }

    this.api.get<{ success: boolean; data: any }>(`/shared/task-process-flow/next-task?${query.toString()}`).subscribe({
      next: (res) => {
        const data = res?.data ?? null;
        if (!data) {
          this.processFlowData.set(null);
          return;
        }

        const incomingFields = Array.isArray(data.customFields) ? data.customFields : [];
        let mergedFields = incomingFields;

        if (source === 'customFields') {
          const seenIds = new Set(existingFields.map((cf: any) => Number(cf.customFieldId)));
          const newFields = incomingFields.filter(
            (cf: any) => !seenIds.has(Number(cf.customFieldId))
          );
          mergedFields = [...existingFields, ...newFields];
        }

        this.processFlowData.set({
          ...data,
          customFields: mergedFields,
        });

        for (const cf of mergedFields) {
          const prefill = cf.currentOptionId ?? cf.currentValue;
          if (this.customFieldValues[cf.customFieldId] === undefined && prefill !== undefined && prefill !== null && String(prefill).trim() !== '') {
            this.customFieldValues[cf.customFieldId] = prefill;
          }
        }
        console.group(`[next-task:${source}] ${query.get('processFlowString') || ''}`);
        console.log('requiresEventSelection:', data?.requiresEventSelection, 'flow:', data?.flow);
        console.table(
          mergedFields.map((cf: any) => ({
            customFieldId: cf.customFieldId,
            name: cf.customFieldName,
            isViewOnly: cf.isViewOnly,
            isEvent: cf.isEvent,
            isDataEntry: cf.isDataEntry,
            isMandatory: cf.isMandatory,
            optionId: cf.optionId,
            optionName: cf.optionName,
            currentOptionId: cf.currentOptionId ?? null,
            currentValue: cf.currentValue ?? null,
            value: this.customFieldValues[cf.customFieldId] ?? cf.currentValue ?? null,
          }))
        );
        console.log('documents:', data?.documents, 'nextTasks:', data?.nextTasks);
        console.groupEnd();

        // Auto-trigger next-task for hidden isEvent fields (isEvent=1, isDataEntry=0, isViewOnly=0) that have a saved lead value
        const sentPf = query.get('processFlowString') || '';
        const hasPendingHiddenEvent = incomingFields.some((cf: any) => {
          if (!cf.isEvent || cf.isDataEntry || cf.isViewOnly) return false;
          const val = this.customFieldValues[cf.customFieldId];
          if (val === undefined || val === null || String(val).trim() === '') return false;
          return !sentPf.includes(`-${cf.customFieldId}[`);
        });
        if (hasPendingHiddenEvent) {
          this.loadProcessFlow(statusId, 'customFields');
        }
      },
      error: () => this.processFlowData.set(null),
    });
  }

  onSubmit(): void {
    if (!this.task?.taskId || this.selectedStatus.length === 0) {
      void this.alertService.warning('Validation', 'Please select a task status.');
      return;
    }

    const pf = this.processFlowData();
    const dataEntryFields = (Array.isArray(pf?.customFields) ? pf.customFields : []).filter(
      (cf: any) => Boolean(cf.isDataEntry)
    );
    for (const cf of dataEntryFields) {
      const val = this.customFieldValues[cf.customFieldId];
      if (cf.isMandatory && (val === undefined || val === null || String(val).trim() === '')) {
        void this.alertService.warning('Validation', `${cf.customFieldName} is required.`);
        return;
      }
    }

    const docs = Array.isArray(pf?.documents) ? pf.documents : [];
    for (const doc of docs) {
      if (doc.isSelect && doc.isMandatory && !doc.documentPath) {
        void this.alertService.warning('Validation', `${doc.documentName} is required.`);
        return;
      }
    }

    const customFieldUpdates = dataEntryFields
      .filter((cf: any) => this.customFieldValues[cf.customFieldId] !== undefined)
      .map((cf: any) => ({
        customFieldId: cf.customFieldId,
        value: this.customFieldValues[cf.customFieldId],
      }));

    this.saving.set(true);
    this.api
      .post<{ success: boolean; data: any }>(`/shared/tasks/${this.task.taskId}/followup`, {
        taskStatusId: this.selectedStatus[0].id,
        taskStatusName: this.selectedStatus[0].label,
        nextFollowupDate: this.nextFollowupDate || null,
        remark: this.remark.trim(),
        customFieldUpdates,
        updateInLeadStatus: pf?.flow?.updateInLeadStatus ?? 0,
        leadStatusId: pf?.flow?.leadStatusId ?? null,
        leadStatusName: pf?.flow?.leadStatusName ?? '',
        nextTasks: (Array.isArray(pf?.nextTasks) ? pf.nextTasks : []).map((nt: any) => {
          const picked = this.nextTaskUserSelections[nt.flowTaskId]?.[0];
          if (nt.showUser && !nt.userId && picked) {
            return { ...nt, userId: picked.id, userName: picked.label };
          }
          return nt;
        }),
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          void this.alertService.success('Task follow-up saved.', 'Success');
          this.saved.emit(res.data);
          this.close.emit();
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }
}

