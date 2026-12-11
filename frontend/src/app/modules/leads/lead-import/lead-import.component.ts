import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { ApiService } from '../../../services/api.service';
import {
  DuplicateLeadItem,
  LeadImportAlertModalComponent,
  MissingMasterItem,
} from '../lead-import-alert-modal/lead-import-alert-modal.component';

interface ImportSummary {
  total_rows: number;
  inserted_leads: number;
  inserted_followups: number;
  skipped_duplicates?: number;
  duplicates?: DuplicateLeadItem[];
  missingMasters?: MissingMasterItem[];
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
  imports: [CommonModule, RouterModule, AppNavbarComponent, LeadImportAlertModalComponent],
  templateUrl: './lead-import.component.html',
  styleUrl: './lead-import.component.scss',
})
export class LeadImportComponent implements AfterViewInit, OnDestroy {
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
  readonly showAlertModal = signal(false);
  readonly alertDuplicates = signal<DuplicateLeadItem[]>([]);
  readonly alertMissingMasters = signal<MissingMasterItem[]>([]);
  readonly mousePos = signal({ x: '50%', y: '35%' });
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
  @ViewChild('bgCanvas') bgCanvas?: ElementRef<HTMLCanvasElement>;

  private stepTimer: ReturnType<typeof setInterval> | null = null;
  private mouse = { x: -9999, y: -9999, active: false, lastMove: 0, blasted: false };
  private rafId: number | null = null;
  private shockwaves: Array<{ x: number; y: number; radius: number; alpha: number }> = [];
  private particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    baseAlpha: number;
  }> = [];

  ngAfterViewInit(): void {
    this.initCanvasParticles();
  }

  ngOnDestroy(): void {
    this.stopStepTimer();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
  }

  onShellMouseMove(event: MouseEvent): void {
    const canvas = this.bgCanvas?.nativeElement;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = event.clientX - rect.left;
    this.mouse.y = event.clientY - rect.top;
    this.mouse.active = true;
    this.mouse.lastMove = performance.now();
    this.mouse.blasted = false;
  }

  onShellMouseLeave(): void {
    this.mouse.active = false;
  }

  private initCanvasParticles(): void {
    const canvas = this.bgCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();

    const fiberCount = 110;
    const fibers = Array.from({ length: fiberCount }, (_, idx) => {
      const angle = (idx / fiberCount) * Math.PI * 2;
      return {
        angle,
        baseRadius: 130 + (idx % 5) * 18,
        speed: 0.002 + (idx % 7) * 0.0004,
        length: 48 + (idx % 4) * 16,
        phase: Math.random() * Math.PI * 2,
        width: 1.2 + (idx % 3) * 0.6,
      };
    });

    let tick = 0;
    let introProgress = 0;
    let ringX = canvas.width * 0.5;
    let ringY = canvas.height * 0.46;

    const render = () => {
      const primary =
        getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim() ||
        '#2563eb';

      if (introProgress < 1) {
        introProgress = Math.min(1, introProgress + 0.0045);
      }
      const introEase = 1 - Math.pow(1 - introProgress, 3);

      const targetX = this.mouse.active ? this.mouse.x : canvas.width * 0.5;
      const targetY = this.mouse.active ? this.mouse.y : canvas.height * 0.46;
      ringX += (targetX - ringX) * 0.06;
      ringY += (targetY - ringY) * 0.06;

      const cx = ringX;
      const cy = ringY;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      tick += 0.016;

      // Soft central iris glow
      const irisGlow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 320);
      irisGlow.addColorStop(0, `${primary}28`);
      irisGlow.addColorStop(0.55, `${primary}10`);
      irisGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = irisGlow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle radial iris tick marks
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = primary;
      for (let t = 0; t < 48; t++) {
        const a = (t / 48) * Math.PI * 2 + tick * 0.05;
        const r1 = 225;
        const r2 = t % 4 === 0 ? 245 : 235;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.globalAlpha = t % 4 === 0 ? 0.25 : 0.12;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // Mouse offset influence
      const mx = this.mouse.active ? (this.mouse.x - cx) * 0.08 : 0;
      const my = this.mouse.active ? (this.mouse.y - cy) * 0.08 : 0;

      // 3-second idle pulse
      if (this.mouse.active) {
        const now = performance.now();
        if (!this.mouse.blasted && now - this.mouse.lastMove >= 3000) {
          this.mouse.blasted = true;
          this.shockwaves.push({ x: this.mouse.x, y: this.mouse.y, radius: 10, alpha: 0.7 });
        }
      }

      for (let s = this.shockwaves.length - 1; s >= 0; s--) {
        const sw = this.shockwaves[s];
        sw.radius += 3.5;
        sw.alpha *= 0.965;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = primary;
        ctx.globalAlpha = sw.alpha;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (sw.alpha < 0.02) {
          this.shockwaves.splice(s, 1);
        }
      }

      // Glowing fiber-optic strands swirling around the iris ring
      ctx.save();
      for (const f of fibers) {
        f.angle += f.speed + (1 - introEase) * 0.035;
        const wave = Math.sin(tick * 1.5 + f.phase) * 18;
        const r = f.baseRadius + wave + (1 - introEase) * 190;

        const x1 = cx + mx * 0.45 + Math.cos(f.angle) * r;
        const y1 = cy + my * 0.45 + Math.sin(f.angle) * r;

        const tailAngle = f.angle - 0.34;
        const x0 = cx + mx * 1.1 + Math.cos(tailAngle) * (r + f.length);
        const y0 = cy + my * 1.1 + Math.sin(tailAngle) * (r + f.length);

        const cpx = cx + Math.cos(f.angle - 0.17) * (r + f.length * 0.65);
        const cpy = cy + Math.sin(f.angle - 0.17) * (r + f.length * 0.65);

        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.55, `${primary}66`);
        grad.addColorStop(1, primary);

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cpx, cpy, x1, y1);
        ctx.strokeStyle = grad;
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = f.width;
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Luminous fiber tip with 3D glow
        ctx.beginPath();
        ctx.arc(x1, y1, f.width + 0.8, 0, Math.PI * 2);
        ctx.fillStyle = primary;
        ctx.shadowColor = primary;
        ctx.shadowBlur = 12;
        ctx.globalAlpha = 0.95;
        ctx.fill();
      }
      ctx.restore();

      ctx.globalAlpha = 1;
      this.rafId = requestAnimationFrame(render);
    };

    this.rafId = requestAnimationFrame(render);
  }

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
          const dups = res.data.duplicates || [];
          const missing = res.data.missingMasters || [];
          if (dups.length > 0 || missing.length > 0) {
            this.alertDuplicates.set(dups);
            this.alertMissingMasters.set(missing);
            this.showAlertModal.set(true);
          }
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
