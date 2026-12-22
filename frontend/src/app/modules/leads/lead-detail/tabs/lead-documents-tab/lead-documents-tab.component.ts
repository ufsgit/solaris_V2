import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AlertService } from '../../../../../services/alert.service';
import { DocumentTypeOption, Lead, LeadDocument } from '../../../lead.model';
import { LeadService } from '../../../lead.service';

@Component({
  selector: 'app-lead-documents-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="tab-card">
      <div class="section-head">
        <div class="head-left">
          <div class="head-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div>
            <h2>Lead Documents</h2>
            <p>Uploaded files, verification documents, and attachments for {{ lead.leadName }}</p>
          </div>
        </div>

        <span class="doc-count-pill">{{ documents().length }} {{ documents().length === 1 ? 'file' : 'files' }}</span>
      </div>

      <!-- Upload Form -->
      <div class="upload-box">
        <div class="upload-grid">
          <div class="field-col">
            <label for="docTypeSelect">Document Type</label>
            <select id="docTypeSelect" [(ngModel)]="selectedDocumentTypeId" [disabled]="uploading()">
              @for (dt of documentTypes(); track dt.id) {
                <option [ngValue]="dt.id">{{ dt.name }}</option>
              }
              @if (documentTypes().length === 0) {
                <option [ngValue]="null">Default Document</option>
              }
            </select>
          </div>

          <div class="field-col">
            <label for="docNameInput">Document Name (optional)</label>
            <input
              id="docNameInput"
              type="text"
              [(ngModel)]="customDocumentName"
              placeholder="Defaults to selected file name"
              [disabled]="uploading()"
            />
          </div>

          <div class="field-col">
            <label for="docFileInput">Select File</label>
            <input
              #fileInput
              id="docFileInput"
              type="file"
              (change)="onFileSelected($event)"
              [disabled]="uploading()"
            />
          </div>
        </div>

        <div class="upload-actions">
          @if (selectedFile(); as file) {
            <span class="selected-file-meta">{{ file.name }} ({{ formatSize(file.size) }})</span>
          } @else {
            <span class="selected-file-meta muted">Supported: PDF, Word, Excel, CSV, TXT, Images, Audio, Video (max 16 MB)</span>
          }

          <button
            type="button"
            class="upload-btn"
            [disabled]="!selectedFile() || uploading()"
            (click)="uploadDocument()"
          >
            {{ uploading() ? 'Uploading...' : 'Upload Document' }}
          </button>
        </div>
      </div>

      <!-- Documents List / Empty State -->
      @if (loading()) {
        <div class="state-box">Loading documents...</div>
      } @else if (documents().length === 0) {
        <div class="empty-box">
          <div class="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
            </svg>
          </div>
          <p class="empty-title">No documents uploaded yet</p>
          <p class="empty-sub">Documents associated with {{ lead.leadName }} ({{ lead.leadCode }}) will appear here.</p>
        </div>
      } @else {
        <div class="doc-list">
          @for (doc of documents(); track doc.leadDocumentId) {
            <div class="doc-row">
              <div class="doc-main">
                <div class="doc-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <path d="M14 2v6h6" />
                  </svg>
                </div>
                <div class="doc-info">
                  <div class="doc-title-row">
                    <span class="doc-name">{{ doc.documentName }}</span>
                    <span class="doc-type-badge">{{ doc.documentTypeName }}</span>
                  </div>
                  <div class="doc-meta">
                    <span>Uploaded by {{ doc.uploadedByUserName }}</span>
                    <span>•</span>
                    <span>{{ doc.uploadedAt | date: 'medium' }}</span>
                  </div>
                </div>
              </div>

              <div class="doc-actions">
                <a
                  class="action-btn view"
                  [href]="getDocumentUrl(doc.documentPath)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View
                </a>
                <button type="button" class="action-btn download" (click)="downloadDocument(doc)">
                  Download
                </button>
                <button
                  type="button"
                  class="action-btn delete"
                  [disabled]="deletingId() === doc.leadDocumentId"
                  (click)="deleteDocument(doc)"
                >
                  {{ deletingId() === doc.leadDocumentId ? 'Deleting...' : 'Delete' }}
                </button>
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .tab-card { background: var(--color-surface, #fff); border: 1px solid var(--color-border, #e2e8f0); border-radius: 10px; padding: 1.35rem 1.5rem; }
      .section-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.1rem; }
      .head-left { display: flex; align-items: center; gap: 0.85rem; }
      .head-icon { width: 34px; height: 34px; border-radius: 8px; background: var(--color-primary-soft, #eef2ff); color: var(--color-primary, #4f46e5); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .head-icon svg, .doc-icon svg, .empty-icon svg { width: 18px; height: 18px; }
      .section-head h2 { margin: 0; font-size: 0.92rem; font-weight: 700; color: var(--color-text, #0f172a); }
      .section-head p { margin: 0.15rem 0 0; font-size: 0.76rem; color: var(--color-text-muted, #64748b); }
      .doc-count-pill { font-size: 0.75rem; font-weight: 600; padding: 0.25rem 0.65rem; border-radius: 999px; background: var(--color-primary-soft, #eef2ff); color: var(--color-primary, #4338ca); }
      .upload-box { border: 1px solid var(--color-border, #e2e8f0); border-radius: 8px; background: var(--color-surface-subtle, #f8fafc); padding: 1rem; margin-bottom: 1.15rem; }
      .upload-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.85rem; }
      .field-col { display: flex; flex-direction: column; gap: 0.35rem; }
      .field-col label { font-size: 0.75rem; font-weight: 600; color: var(--color-text, #334155); }
      .field-col select, .field-col input[type='text'], .field-col input[type='file'] { width: 100%; font-size: 0.82rem; padding: 0.45rem 0.6rem; border: 1px solid var(--color-border-hover, #cbd5e1); border-radius: 6px; background: var(--color-surface-subtle, #fff); color: var(--color-text, #0f172a); }
      .upload-actions { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: 0.85rem; flex-wrap: wrap; }
      .selected-file-meta { font-size: 0.76rem; color: var(--color-text, #334155); font-weight: 500; }
      .selected-file-meta.muted { color: var(--color-text-muted, #64748b); font-weight: 400; }
      .upload-btn { height: 34px; padding: 0 1rem; border: none; border-radius: 6px; background: var(--color-primary, #4f46e5); color: #fff; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
      .upload-btn:hover:not(:disabled) { background: var(--color-primary-hover, #4338ca); }
      .upload-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      .empty-box, .state-box { border: 1px dashed var(--color-border-hover, #cbd5e1); border-radius: 8px; background: var(--color-surface-subtle, #f8fafc); padding: 2.25rem 1rem; text-align: center; font-size: 0.84rem; color: var(--color-text-muted, #64748b); }
      .empty-icon { width: 38px; height: 38px; margin: 0 auto 0.6rem; border-radius: 9999px; background: var(--color-primary-soft, #e0e7ff); color: var(--color-primary, #4f46e5); display: flex; align-items: center; justify-content: center; }
      .empty-title { margin: 0; font-size: 0.84rem; font-weight: 600; color: var(--color-text, #1e293b); }
      .empty-sub { margin: 0.25rem 0 0; font-size: 0.75rem; color: var(--color-text-muted, #64748b); }
      .doc-list { display: flex; flex-direction: column; gap: 0.65rem; }
      .doc-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.8rem 1rem; border: 1px solid var(--color-border, #e2e8f0); border-radius: 8px; background: var(--color-surface, #fff); flex-wrap: wrap; }
      .doc-main { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
      .doc-icon { width: 36px; height: 36px; border-radius: 8px; background: var(--color-primary-soft, #eff6ff); color: var(--color-primary, #2563eb); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .doc-title-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
      .doc-name { font-size: 0.86rem; font-weight: 600; color: var(--color-text, #0f172a); }
      .doc-type-badge { font-size: 0.72rem; font-weight: 600; padding: 0.15rem 0.5rem; border-radius: 999px; background: var(--color-surface-muted, #f1f5f9); color: var(--color-text, #334155); }
      .doc-meta { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.2rem; font-size: 0.74rem; color: var(--color-text-muted, #64748b); flex-wrap: wrap; }
      .doc-actions { display: flex; align-items: center; gap: 0.45rem; }
      .action-btn { height: 30px; padding: 0 0.7rem; border-radius: 6px; border: 1px solid var(--color-border-hover, #cbd5e1); background: var(--color-surface-subtle, #fff); color: var(--color-text, #334155); font-size: 0.76rem; font-weight: 600; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; }
      .action-btn.view:hover { border-color: var(--color-primary, #93c5fd); color: var(--color-primary, #2563eb); background: var(--color-primary-soft, #eff6ff); }
      .action-btn.download:hover { border-color: var(--color-primary, #a5b4fc); color: var(--color-primary, #4f46e5); background: var(--color-primary-soft, #eef2ff); }
      .action-btn.delete { color: var(--color-error-text, #dc2626); border-color: rgba(239, 68, 68, 0.35); }
      .action-btn.delete:hover:not(:disabled) { background: var(--color-error-soft, #fef2f2); }
      @media (max-width: 820px) { .upload-grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class LeadDocumentsTabComponent implements OnInit, OnChanges {
  private readonly leadService = inject(LeadService);
  private readonly alertService = inject(AlertService);

  @Input({ required: true }) lead!: Lead;
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly documents = signal<LeadDocument[]>([]);
  readonly documentTypes = signal<DocumentTypeOption[]>([]);
  readonly selectedFile = signal<File | null>(null);
  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly deletingId = signal<number | null>(null);

  selectedDocumentTypeId: number | null = null;
  customDocumentName = '';

  ngOnInit(): void {
    this.loadDocumentTypes();
    if (this.lead?.id) {
      this.loadDocuments();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['lead'] && !changes['lead'].firstChange && this.lead?.id) {
      this.loadDocuments();
    }
  }

  loadDocumentTypes(): void {
    this.leadService.getDocumentTypes().subscribe({
      next: (types) => {
        this.documentTypes.set(types);
        if (!this.selectedDocumentTypeId && types.length > 0) {
          this.selectedDocumentTypeId = types[0].id;
        }
      },
    });
  }

  loadDocuments(): void {
    if (!this.lead?.id) return;
    this.loading.set(true);
    this.leadService
      .getLeadDocuments(this.lead.id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (docs) => this.documents.set(docs),
      });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.selectedFile.set(file);
  }

  uploadDocument(): void {
    const file = this.selectedFile();
    if (!file || !this.lead?.id) return;

    this.uploading.set(true);
    this.leadService
      .uploadLeadDocument(
        this.lead.id,
        file,
        this.selectedDocumentTypeId,
        this.customDocumentName
      )
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: (created) => {
          this.documents.update((list) => [created, ...list]);
          this.selectedFile.set(null);
          this.customDocumentName = '';
          if (this.fileInput?.nativeElement) {
            this.fileInput.nativeElement.value = '';
          }
          void this.alertService.success('Document uploaded successfully.');
        },
      });
  }

  getDocumentUrl(documentPath: string): string {
    return this.leadService.getDocumentUrl(documentPath);
  }

  downloadDocument(doc: LeadDocument): void {
    this.leadService.downloadLeadDocument(this.lead.id, doc.leadDocumentId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.documentName || 'document';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      },
    });
  }

  deleteDocument(doc: LeadDocument): void {
    this.deletingId.set(doc.leadDocumentId);
    this.leadService
      .deleteLeadDocument(this.lead.id, doc.leadDocumentId)
      .pipe(finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => {
          this.documents.update((list) =>
            list.filter((item) => item.leadDocumentId !== doc.leadDocumentId)
          );
          void this.alertService.success('Document deleted.');
        },
      });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
