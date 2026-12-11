import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { ApiService } from '../../../services/api.service';

interface ImportSummary {
  total_rows: number;
  inserted_leads: number;
  inserted_followups: number;
}

interface ImportApiResponse {
  success: boolean;
  message: string;
  data?: ImportSummary;
}

type ImportState = 'idle' | 'importing' | 'success' | 'error';

@Component({
  selector: 'app-lead-import',
  standalone: true,
  imports: [CommonModule, RouterModule, AppNavbarComponent],
  templateUrl: './lead-import.component.html',
  styleUrl: './lead-import.component.scss',
})
export class LeadImportComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly state = signal<ImportState>('idle');
  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly errorMessage = signal('');
  readonly resultSummary = signal<ImportSummary | null>(null);
  readonly activeStep = signal(0);
  readonly showExample = signal(false);
  readonly isClosingExample = signal(false);
  readonly revealOrigin = signal({ x: '50%', y: '0%' });

  readonly exampleColumns = [
    'lead_name',
    'country_code',
    'phone',
    'email',
    'source_name',
    'address',
    'assigned_to_name',
    'branch_name',
    'department_name',
    'status_name',
    'status_type_name',
    'priority_name',
    'follow_up_date',
    'next_follow_up_date',
    'follow_up_time',
    'remarks',
  ];

  readonly exampleRows = [
    [
      'Aarav Sharma',
      '+91',
      '9876543210',
      'aarav@example.com',
      'Website',
      '12 MG Road',
      'Admin',
      'Main Branch',
      'Sales',
      'New',
      'Open',
      'High',
      '2026-12-15',
      '2026-12-15 10:30:00',
      '10:30:00',
      'Interested in CRM demo',
    ],
    [
      'Priya Nair',
      '+91',
      '9876543211',
      'priya@example.com',
      'Referral',
      '45 Marine Drive',
      'Admin',
      'Main Branch',
      'Sales',
      'Contacted',
      'Open',
      'Medium',
      '2026-12-16',
      '2026-12-16 11:00:00',
      '11:00:00',
      'Requested pricing brochure',
    ],
  ];

  toggleExample(event?: MouseEvent): void {
    if (event) {
      this.revealOrigin.set({
        x: `${event.clientX}px`,
        y: `${event.clientY}px`,
      });
    }
    if (this.showExample()) {
      this.isClosingExample.set(true);
      setTimeout(() => {
        this.showExample.set(false);
        this.isClosingExample.set(false);
      }, 700);
    } else {
      this.isClosingExample.set(false);
      this.showExample.set(true);
      setTimeout(() => this.autoScrollExampleTable(), 850);
    }
  }

  onTableWheel(event: WheelEvent): void {
    const el = this.exampleTableWrap?.nativeElement;
    if (!el || el.scrollWidth <= el.clientWidth) return;

    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    el.scrollLeft += delta;
  }

  private autoScrollExampleTable(): void {
    const el = this.exampleTableWrap?.nativeElement;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;

    el.scrollTo({ left: maxScroll, behavior: 'smooth' });
    setTimeout(() => {
      if (this.showExample() && !this.isClosingExample()) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      }
    }, 1800);
  }

  @ViewChild('exampleTableWrap') exampleTableWrap?: ElementRef<HTMLDivElement>;

  private stepTimer: ReturnType<typeof setInterval> | null = null;

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.state() !== 'importing') {
      this.isDragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (this.state() === 'importing') return;

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleFileSelection(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleFileSelection(file);
    }
    input.value = '';
  }

  private handleFileSelection(file: File): void {
    const allowed = ['.xlsx', '.xls', '.csv'];
    const lower = file.name.toLowerCase();
    if (!allowed.some((ext) => lower.endsWith(ext))) {
      this.errorMessage.set('Please select a valid Excel or CSV file (.xlsx, .xls, .csv).');
      this.state.set('error');
      return;
    }
    this.selectedFile.set(file);
    this.errorMessage.set('');
    this.state.set('idle');
  }

  clearFile(): void {
    this.selectedFile.set(null);
    this.errorMessage.set('');
    this.resultSummary.set(null);
    this.state.set('idle');
  }

  startImport(): void {
    const file = this.selectedFile();
    if (!file || this.state() === 'importing') return;

    this.state.set('importing');
    this.errorMessage.set('');
    this.activeStep.set(1);

    this.stepTimer = setInterval(() => {
      const current = this.activeStep();
      if (current < 4) {
        this.activeStep.set(current + 1);
      }
    }, 650);

    const formData = new FormData();
    formData.append('file', file);

    this.api.post<ImportApiResponse>('/shared/lead-import', formData).subscribe({
      next: (res) => {
        this.stopStepTimer();
        this.activeStep.set(4);
        if (res?.success && res.data) {
          this.resultSummary.set(res.data);
          this.state.set('success');
        } else {
          this.errorMessage.set(res?.message || 'Import failed.');
          this.state.set('error');
        }
      },
      error: (err) => {
        this.stopStepTimer();
        this.errorMessage.set(err?.error?.message || err?.message || 'Failed to import leads.');
        this.state.set('error');
      },
    });
  }

  downloadTemplate(): void {
    const headers = [
      'lead_name',
      'country_code',
      'phone',
      'email',
      'source_name',
      'address',
      'assigned_to_name',
      'branch_name',
      'department_name',
      'status_name',
      'status_type_name',
      'priority_name',
      'follow_up_date',
      'next_follow_up_date',
      'follow_up_time',
      'remarks',
    ];
    const sampleRow = [
      'John Doe',
      '+91',
      '9876543210',
      'john@example.com',
      'Website',
      '123 Main Street',
      'Admin',
      'Main Branch',
      'Sales',
      'New',
      'Open',
      'High',
      '2026-12-15',
      '2026-12-15 10:30:00',
      '10:30:00',
      'Interested in solaris CRM demo',
    ];
    const csv = `${headers.join(',')}\n${sampleRow.map((v) => `"${v}"`).join(',')}\n`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'leads_import_template.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  goToLeads(): void {
    this.router.navigate(['/leads']);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  private stopStepTimer(): void {
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }
}
