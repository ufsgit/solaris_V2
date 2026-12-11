import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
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
    ActionButtonComponent,
    AppNavbarComponent,
    DataTableComponent,
    DropdownComponent,
  ],
  templateUrl: './process-flow.component.html',
  styleUrl: './process-flow.component.scss',
})
export class ProcessFlowComponent {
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
      if (src !== 'All' && item.source !== src) return false;
      if (eq !== 'All' && item.enquiryFor !== eq) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.enquiryFor.toLowerCase().includes(q) ||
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

  deleteItem(row: ProcessFlowItem): void {
    this.items.update((list) => list.filter((i) => i.id !== row.id));
  }
}
