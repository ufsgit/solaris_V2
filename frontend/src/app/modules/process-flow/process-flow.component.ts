import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ProcessFlowService } from '../../services/process-flow.service';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';

export interface ProcessFlowItem {
  [key: string]: unknown;
  id: number;
  order: number;
  name: string;
  source: string;
  enquiryFor: string;
  status: string;
}

@Component({
  selector: 'app-process-flow',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DropdownComponent,
  ],
  templateUrl: './process-flow.component.html',
  styleUrl: './process-flow.component.scss',
})
export class ProcessFlowComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly processFlowService = inject(ProcessFlowService);

  readonly columns: TableColumn[] = [
    { key: 'order', label: '#' },
    { key: 'name', label: 'Process Flow' },
    { key: 'enquiryFor', label: 'Enquiry For' },
    { key: 'status', label: 'Status' },
  ];

  readonly items = signal<ProcessFlowItem[]>([]);
  readonly loading = signal(false);
  readonly searchQuery = signal('');
  readonly selectedSource = signal('All');
  readonly selectedEnquiryFor = signal('All');
  readonly page = signal(1);
  readonly limit = 10;
  selectedSourceItems: SingleDropdownOption[] = [];
  selectedEnquiryForItems: SingleDropdownOption[] = [];

  readonly sourceOptions = computed(() =>
    Array.from(new Set(this.items().map((i) => i.source).filter(Boolean)))
  );

  readonly enquiryForOptions = computed(() =>
    Array.from(new Set(this.items().map((i) => i.enquiryFor).filter(Boolean)))
  );

  readonly searchDropdownItems = computed(() =>
    Array.from(new Set(this.items().map((i) => i.name).filter(Boolean)))
  );

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const src = this.selectedSource();
    const eq = this.selectedEnquiryFor();
    return this.items().filter((item) => {
      const eqLabel = Array.isArray(item.enquiryFor)
        ? item.enquiryFor.map((e: any) => e.name).join(', ')
        : item.enquiryFor || '';
      if (src !== 'All' && item.source !== src) return false;
      if (eq !== 'All' && !eqLabel.split(', ').includes(eq)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        eqLabel.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
      );
    });
  });

  onSourceSelect(items: SingleDropdownOption[]): void {
    this.selectedSourceItems = items;
    this.selectedSource.set(items[0]?.label || 'All');
  }

  onEnquiryForSelect(items: SingleDropdownOption[]): void {
    this.selectedEnquiryForItems = items;
    this.selectedEnquiryFor.set(items[0]?.label || 'All');
  }

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / this.limit))
  );

  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.limit;
    return this.filteredItems().slice(start, start + this.limit);
  });

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
  }

  ngOnInit(): void {
    this.loadProcessFlows();
  }

  loadProcessFlows(): void {
    this.loading.set(true);
    this.processFlowService
      .getProcessFlows({ page: this.page(), limit: this.limit })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.items.set(res?.data ?? []);
        },
      });
  }

  goToAdd(): void {
    void this.router.navigate(['/process-flow/add']);
  }

  editItem(row: ProcessFlowItem): void {
    void this.router.navigate(['/process-flow/edit', row.id]);
  }

  deleteItem(row: ProcessFlowItem): void {
    this.processFlowService.deleteProcessFlow(row.id).subscribe({
      next: () => {
        this.items.update((list) => list.filter((i) => i.id !== row.id));
      },
    });
  }
}
