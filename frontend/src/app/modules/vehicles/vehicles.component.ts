import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { SaveVehiclePayload, Vehicle } from '../../models/vehicle.model';
import { AlertService } from '../../services/alert.service';
import { VehicleService } from '../../services/vehicle.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { VehicleModalComponent } from './vehicle-modal/vehicle-modal.component';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    VehicleModalComponent,
  ],
  templateUrl: './vehicles.component.html',
  styleUrl: './vehicles.component.scss',
})
export class VehiclesComponent implements OnInit {
  private readonly vehicleService = inject(VehicleService);
  private readonly alertService = inject(AlertService);

  readonly activeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];

  readonly vehicles = signal<Vehicle[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly activeFilter = signal('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingVehicle = signal<Vehicle | null>(null);
  readonly deletingVehicle = signal<Vehicle | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'regNumber', label: 'Reg Number' },
    { key: 'model', label: 'Model' },
    { key: 'companyDisplay', label: 'Company' },
    { key: 'techDisplay', label: 'Assigned Tech' },
    { key: 'insuranceExpiryDisplay', label: 'Insurance Expiry' },
    { key: 'activeLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.vehicles().map((v, idx) => ({
      ...v,
      rowNo: start + idx + 1,
      companyDisplay: v.companyName || `Company #${v.companyId}`,
      techDisplay: v.assignedTechName || (v.assignedTechId ? `User #${v.assignedTechId}` : '—'),
      insuranceExpiryDisplay: v.insuranceExpiryDisplay || '—',
      activeLabel: v.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: v.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedActiveItems(): SingleDropdownOption[] {
    const current = this.activeFilter();
    if (current === 'active') return [this.activeOptions[1]];
    if (current === 'inactive') return [this.activeOptions[2]];
    return [this.activeOptions[0]];
  }

  ngOnInit(): void {
    this.loadVehicles();
  }

  loadVehicles(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.vehicleService
      .getVehicles({
        search: this.search(),
        active: this.activeFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.vehicles.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load vehicles.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadVehicles();
  }

  onActiveDropdownChange(items: SingleDropdownOption[]): void {
    const selectedId = Number(items?.[0]?.id ?? 0);
    this.activeFilter.set(
      selectedId === 1 ? 'active' : selectedId === 2 ? 'inactive' : 'all'
    );
    this.page.set(1);
    this.loadVehicles();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadVehicles();
  }

  openAddModal(): void {
    this.editingVehicle.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const item = this.vehicles().find((v) => v.id === Number(row['id'])) || null;
    this.editingVehicle.set(item);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingVehicle.set(null);
  }

  saveVehicle(payload: SaveVehiclePayload): void {
    if (this.saving()) return;
    this.saving.set(true);
    const current = this.editingVehicle();
    const req$ = current
      ? this.vehicleService.updateVehicle(current.id, payload)
      : this.vehicleService.createVehicle(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current ? 'Vehicle updated successfully.' : 'Vehicle added successfully.'
        );
        this.loadVehicles();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save vehicle.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const item = this.vehicles().find((v) => v.id === Number(row['id'])) || null;
    this.deletingVehicle.set(item);
  }

  cancelDelete(): void {
    this.deletingVehicle.set(null);
  }

  executeDelete(): void {
    const target = this.deletingVehicle();
    if (!target) return;
    this.saving.set(true);
    this.vehicleService
      .deleteVehicle(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingVehicle.set(null);
          this.alertService.success('Vehicle deleted successfully.');
          this.loadVehicles();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete vehicle.');
        },
      });
  }
}
