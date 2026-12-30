import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  computed,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { BRANDING } from './branding.config';
import { AuthService } from '../src/app/services/auth.service';
import { ThemeToggleComponent } from '../src/app/shared/components/theme-toggle/theme-toggle.component';

export interface AppNavItem {
  id: string;
  label: string;
  route?: string;
  children?: AppNavItem[];
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, ThemeToggleComponent],
  template: `
    <header class="dash-navbar">
      <div class="nav-left">
        <div class="nav-brand">
          <img
            [src]="companyLogo() || defaultLogo"
            [alt]="(companyName() || defaultAppName) + ' logo'"
            class="brand-logo"
          />
          <div class="brand-meta">
            <strong>{{ companyName() || defaultAppName }}</strong>
            @if (companyCode()) {
              <span>{{ companyCode() }}</span>
            }
          </div>
        </div>

        @if (navItems.length > 0) {
          <nav class="nav-links" aria-label="Primary navigation">
            @for (item of navItems; track item.id) {
              @if (item.children?.length) {
                <div class="nav-dropdown">
                  <button
                    type="button"
                    class="nav-link-btn nav-dropdown-trigger"
                    [class.active]="isItemActive(item) || openDropdownId === item.id"
                    [attr.aria-expanded]="openDropdownId === item.id"
                    aria-haspopup="menu"
                    (click)="toggleDropdown(item.id, $event)"
                  >
                    <span>{{ item.label }}</span>
                    <svg
                      class="nav-dropdown-chevron"
                      [class.rotated]="openDropdownId === item.id"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                        clip-rule="evenodd"
                      />
                    </svg>
                  </button>
                  <div
                    class="nav-dropdown-menu"
                    [class.open]="openDropdownId === item.id"
                    role="menu"
                    [inert]="openDropdownId !== item.id"
                  >
                    <div class="nav-dropdown-header">{{ item.label }}</div>
                    <div class="nav-dropdown-list">
                      @for (child of item.children; track child.id; let idx = $index) {
                        <button
                          type="button"
                          class="nav-dropdown-item"
                          role="menuitem"
                          [style.--item-index]="idx"
                          [class.active]="activeId === child.id"
                          [attr.tabindex]="openDropdownId === item.id ? 0 : -1"
                          (click)="onSelect(child)"
                        >
                          <span class="nav-dropdown-item-label">{{ child.label }}</span>
                          @if (activeId === child.id) {
                            <span class="nav-dropdown-active-dot" aria-hidden="true"></span>
                          }
                        </button>
                      }
                    </div>
                  </div>
                </div>
              } @else {
                <button
                  type="button"
                  class="nav-link-btn"
                  [class.active]="activeId === item.id"
                  (click)="onSelect(item)"
                >
                  {{ item.label }}
                </button>
              }
            }
          </nav>
        }
      </div>

      <div class="nav-right">
        <ng-content select="[navbar-actions]" />

        <button
          type="button"
          class="nav-add-lead-btn"
          (click)="navigateToAddLead()"
          title="Add New Lead"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
          </svg>
          <span>Add Lead</span>
        </button>

        <app-theme-toggle />

        <div class="nav-user-pill">
          <span
            class="nav-avatar"
            [title]="currentUser()?.userName || currentUser()?.username || 'User'"
          >
            {{ userInitials() }}
          </span>
          <button type="button" class="nav-logout-btn" (click)="logout()">Sign out</button>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .nav-add-lead-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border: none;
      border-radius: 6px;
      background: var(--color-primary, #2563eb);
      color: var(--color-on-primary, #ffffff);
      font-size: 12.5px;
      font-weight: 600;
      letter-spacing: -0.01em;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 0 2px 10px var(--color-primary-ring, rgba(37, 99, 235, 0.25));
      transition:
        background-color 0.18s ease,
        transform 0.16s ease,
        box-shadow 0.18s ease;
    }

    .nav-add-lead-btn svg {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }

    .nav-add-lead-btn:hover {
      background: var(--color-primary-hover, #1d4ed8);
      transform: translateY(-1px);
      box-shadow: 0 4px 14px var(--color-primary-ring, rgba(37, 99, 235, 0.35));
    }

    .nav-add-lead-btn:active {
      transform: translateY(0);
    }

    .nav-dropdown {
      position: relative;
      perspective: 900px;
    }

    .nav-dropdown-trigger {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .nav-dropdown-chevron {
      width: 14px;
      height: 14px;
      opacity: 0.7;
      transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
      transform-origin: center;
    }

    .nav-dropdown-chevron.rotated {
      transform: rotate(180deg);
      opacity: 1;
    }

    .nav-dropdown-menu {
      position: absolute;
      top: calc(100% + 10px);
      left: 0;
      min-width: 248px;
      background: var(--color-surface-muted, #f8fafc);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--color-border, #e2e8f0);
      border-radius: 14px;
      padding: 6px;
      box-shadow:
        0 20px 40px -10px rgba(15, 23, 42, 0.18),
        0 4px 14px -2px rgba(15, 23, 42, 0.06),
        0 0 0 1px rgba(15, 23, 42, 0.03);
      z-index: 60;
      display: flex;
      flex-direction: column;
      transform-origin: top center;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      clip-path: inset(0 0 100% 0 round 14px);
      transform: rotateX(-12deg) translateY(-8px) scaleY(0.94);
      transition:
        opacity 0.24s cubic-bezier(0.4, 0, 0.2, 1),
        transform 0.26s cubic-bezier(0.4, 0, 0.2, 1),
        clip-path 0.26s cubic-bezier(0.4, 0, 0.2, 1),
        visibility 0s linear 0.26s;
    }

    .nav-dropdown-header {
      padding: 6px 12px 6px 14px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-text-muted, #94a3b8);
      border-bottom: 1px solid var(--color-border, #e2e8f0);
      margin-bottom: 4px;
      user-select: none;
    }

    .nav-dropdown-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
      max-height: min(62vh, 380px);
      overflow-y: auto;
      overscroll-behavior: contain;
      scroll-behavior: smooth;
      padding-right: 2px;
      scrollbar-width: thin;
      scrollbar-color: #64748b transparent;
    }

    .nav-dropdown-list::-webkit-scrollbar {
      width: 5px;
    }

    .nav-dropdown-list::-webkit-scrollbar-track {
      background: transparent;
    }

    .nav-dropdown-list::-webkit-scrollbar-thumb {
      background: #64748b;
      border-radius: 999px;
    }

    .nav-dropdown-list::-webkit-scrollbar-thumb:hover {
      background: #475569;
    }

    .nav-dropdown-menu.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      clip-path: inset(0 0 0% 0 round 14px);
      transform: rotateX(0deg) translateY(0) scaleY(1);
      transition:
        opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        transform 0.48s cubic-bezier(0.22, 1, 0.36, 1),
        clip-path 0.44s cubic-bezier(0.22, 1, 0.36, 1),
        visibility 0s linear 0s;
    }

    .nav-dropdown-item {
      position: relative;
      border: none;
      background: transparent;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px 8px 15px;
      border-radius: 9px;
      font-size: 12.5px;
      font-weight: 500;
      color: var(--color-tab-text, #475569);
      text-align: left;
      cursor: pointer;
      opacity: 0;
      transform: translateY(-10px) scale(0.96);
      transition:
        opacity 0.22s ease,
        transform 0.22s ease,
        background-color 0.24s ease,
        color 0.24s ease;
    }

    .nav-dropdown-item::before {
      content: '';
      position: absolute;
      left: 5px;
      top: 50%;
      width: 3px;
      height: 55%;
      border-radius: 999px;
      background: var(--color-primary, #2563eb);
      transform: translateY(-50%) scaleY(0);
      opacity: 0;
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
    }

    .nav-dropdown-menu.open .nav-dropdown-item {
      opacity: 1;
      transform: translateY(0) scale(1);
      transition:
        opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1) calc(40ms + var(--item-index, 0) * 18ms),
        transform 0.32s cubic-bezier(0.34, 1.45, 0.64, 1) calc(40ms + var(--item-index, 0) * 18ms),
        background-color 0.2s ease,
        color 0.2s ease;
    }

    .nav-dropdown-item:hover {
      background: var(--color-surface-muted, #f1f5f9);
      color: var(--color-text, #0f172a);
    }

    .nav-dropdown-item:hover::before,
    .nav-dropdown-item.active::before {
      transform: translateY(-50%) scaleY(1);
      opacity: 1;
    }

    .nav-dropdown-item-label {
      transition: color 0.2s ease;
    }

    .nav-dropdown-item.active {
      background: var(--color-surface-muted, #f1f5f9);
      color: var(--color-text, #0f172a);
      font-weight: 600;
    }

    .nav-dropdown-active-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--color-primary, #2563eb);
      box-shadow: 0 0 8px var(--color-primary-glow, rgba(37, 99, 235, 0.45));
      flex-shrink: 0;
    }

    @media (prefers-reduced-motion: reduce) {
      .nav-dropdown-chevron,
      .nav-dropdown-menu,
      .nav-dropdown-item,
      .nav-dropdown-item-label {
        transition: none !important;
        filter: none !important;
        transform: none !important;
      }
    }
  `],
})
export class AppNavbarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @Input() navItems: AppNavItem[] = [
    { id: 'overview', label: 'Dashboard', route: '/dashboard' },
    { id: 'leads', label: 'Leads', route: '/leads' },
    { id: 'tasks', label: 'Tasks', route: '/tasks' },
    {
      id: 'settings',
      label: 'Settings',
      children: [
        { id: 'user-management', label: 'User Management', route: '/user-management' },
        { id: 'companies', label: 'Companies', route: '/companies' },
        { id: 'branches', label: 'Branches', route: '/branches' },
        { id: 'departments', label: 'Departments', route: '/departments' },
        { id: 'status', label: 'Status', route: '/status' },
        { id: 'enquiry-for', label: 'Enquiry For', route: '/enquiry-for' },
        { id: 'ef-custom-fields', label: 'Enquiry Custom Fields', route: '/ef-custom-fields' },
        { id: 'source', label: 'Source', route: '/source' },
        { id: 'campaign', label: 'Campaign', route: '/campaign' },
        { id: 'campaign-custom-fields', label: 'Campaign Custom Fields', route: '/campaign-custom-fields' },
        { id: 'integration', label: 'Integration', route: '/integration' },
        { id: 'custom-field-sections', label: 'Custom Field Sections', route: '/custom-field-sections' },
        { id: 'process-flow', label: 'Process Flow', route: '/process-flow' },
        { id: 'documents', label: 'Document Type', route: '/documents' },
        { id: 'task-type', label: 'Task Type', route: '/task-type' },
        { id: 'document-category', label: 'Document Category', route: '/document-category' },
        { id: 'chatbot', label: 'Chatbot', route: '/chatbot' },
        { id: 'lead-import', label: 'Import Leads', route: '/leads/import' },
      ],
    },
    {
      id: 'reports',
      label: 'Reports',
      children: [
        { id: 'reports-pending', label: 'Pending', route: '/reports/pending' },
        { id: 'reports-today', label: 'Today', route: '/reports/today' },
        { id: 'reports-upcoming', label: 'Upcoming', route: '/reports/upcoming' },
        { id: 'reports-source', label: 'Source Report', route: '/reports/source' },
        { id: 'reports-lead-creation', label: 'Lead Creation Report', route: '/reports/lead-creation' },
        { id: 'reports-status', label: 'Status Report', route: '/reports/status' },
      ],
    },
    {
      id: 'crm-setting',
      label: 'CRM Setting',
      children: [
        { id: 'item-categories', label: 'Item Categories', route: '/item-categories' },
        { id: 'items', label: 'Items', route: '/items' },
        { id: 'purchase-orders', label: 'Purchase Orders', route: '/purchase-orders' },
        { id: 'goods-receipts', label: 'Goods Receipts', route: '/goods-receipts' },
        { id: 'purchase-invoices', label: 'Purchase Invoices', route: '/purchase-invoices' },
        { id: 'purchase-returns', label: 'Purchase Returns', route: '/purchase-returns' },
        // { id: 'company-setting', label: 'Company Setting', route: '/company-setting' },
        { id: 'lead-import-export-logs', label: 'Import / Export Logs', route: '/lead-import-export-logs' },
        { id: 'warehouses', label: 'Warehouses', route: '/warehouses' },
        { id: 'warehouse-stock', label: 'Warehouse Stock', route: '/warehouse-stock' },
        { id: 'suppliers', label: 'Suppliers', route: '/suppliers' },
        { id: 'customers', label: 'Customers', route: '/customers' },
        { id: 'stock-transfers', label: 'Stock Transfers', route: '/stock-transfers' },
        { id: 'bom-headers', label: 'BOM Headers', route: '/bom-headers' },
        { id: 'bom-items', label: 'BOM Items', route: '/bom-items' },
        { id: 'production-orders', label: 'Production Orders', route: '/production-orders' },
        { id: 'payments', label: 'Payments', route: '/payments' },
        { id: 'user-warehouse-permissions', label: 'Warehouse Permissions', route: '/user-warehouse-permissions' },
        { id: 'document-sequences', label: 'Document Sequences', route: '/document-sequences' },
        { id: 'audit-logs', label: 'Audit Logs', route: '/audit-logs' },
        { id: 'solar-plant-bundles', label: 'Solar Plant Bundles', route: '/solar-plant-bundles' },
        { id: 'solar-bundle-items', label: 'Solar Bundle Items', route: '/solar-bundle-items' },
        { id: 'service-requests', label: 'Service Requests', route: '/service-requests' },
        { id: 'job-cards', label: 'Job Cards', route: '/job-cards' },
        { id: 'job-card-materials', label: 'Job Card Materials', route: '/job-card-materials' },
        { id: 'job-card-photos', label: 'Job Card Photos', route: '/job-card-photos' },
        { id: 'item-media', label: 'Item Media', route: '/item-media' },
        { id: 'vehicles', label: 'Vehicles', route: '/vehicles' },
        { id: 'vehicle-logs', label: 'Vehicle Logs', route: '/vehicle-logs' },
        { id: 'zoho-sync-logs', label: 'Zoho Sync Logs', route: '/zoho-sync-logs' },
      ],
    },
  ];
  @Input() activeId = '';
  @Output() readonly navSelect = new EventEmitter<AppNavItem>();

  openDropdownId: string | null = null;
  private isActionLocked = false;

  readonly defaultLogo = BRANDING.defaultLogo;
  readonly defaultAppName = BRANDING.appName;

  readonly companyLogo = this.authService.companyLogo;
  readonly companyName = this.authService.companyName;
  readonly companyCode = this.authService.companyCode;
  readonly currentUser = this.authService.currentUser;

  readonly userInitials = computed(() => {
    const u = this.currentUser();
    const name = (u?.userName || u?.username || 'U').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  });

  private readonly wheelListener = (event: WheelEvent): void => {
    if (!this.openDropdownId) return;
    const target = event.target as Element | null;
    const list = target?.closest('.nav-dropdown-list') as HTMLElement | null;
    if (list) {
      list.scrollTop += event.deltaY;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('wheel', this.wheelListener, { passive: false, capture: true });
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('wheel', this.wheelListener, { capture: true });
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.openDropdownId) return;
    const target = event.target as Element | null;
    if (!target || !target.closest('.nav-dropdown')) {
      this.openDropdownId = null;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.openDropdownId = null;
  }

  isItemActive(item: AppNavItem): boolean {
    if (this.activeId === item.id) return true;
    return !!item.children?.some((child) => child.id === this.activeId);
  }

  toggleDropdown(id: string, event?: MouseEvent): void {
    event?.stopPropagation();
    this.openDropdownId = this.openDropdownId === id ? null : id;
  }

  private lockActionBriefly(): boolean {
    if (this.isActionLocked) return false;
    this.isActionLocked = true;
    setTimeout(() => {
      this.isActionLocked = false;
    }, 350);
    return true;
  }

  onSelect(item: AppNavItem): void {
    if (!this.lockActionBriefly()) return;
    this.openDropdownId = null;
    this.navSelect.emit(item);
    if (item.route) {
      void this.router.navigate([item.route]);
    }
  }

  navigateToAddLead(): void {
    if (!this.lockActionBriefly()) return;
    this.openDropdownId = null;
    void this.router.navigate(['/leads/add']);
  }

  logout(): void {
    if (!this.lockActionBriefly()) return;
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
