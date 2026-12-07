import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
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
                <div class="nav-dropdown" style="position: relative;">
                  <button
                    type="button"
                    class="nav-link-btn"
                    [class.active]="isItemActive(item) || openDropdownId === item.id"
                    (click)="toggleDropdown(item.id)"
                  >
                    {{ item.label }} ▾
                  </button>
                  @if (openDropdownId === item.id) {
                    <div
                      class="nav-dropdown-menu"
                      style="position: absolute; top: calc(100% + 6px); left: 0; min-width: 190px; background: var(--surface-card, #fff); border: 1px solid var(--border-subtle, #e2e8f0); border-radius: 10px; padding: 6px; box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12); z-index: 50; display: flex; flex-direction: column; gap: 2px;"
                    >
                      @for (child of item.children; track child.id) {
                        <button
                          type="button"
                          class="nav-link-btn"
                          style="text-align: left; width: 100%; justify-content: flex-start;"
                          [class.active]="activeId === child.id"
                          (click)="onSelect(child); openDropdownId = null"
                        >
                          {{ child.label }}
                        </button>
                      }
                    </div>
                  }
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
})
export class AppNavbarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  @Input() navItems: AppNavItem[] = [
    { id: 'overview', label: 'Dashboard', route: '/dashboard' },
    { id: 'leads', label: 'Leads', route: '/leads' },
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
        { id: 'integration', label: 'Integration', route: '/integration' },
        { id: 'custom-field-sections', label: 'Custom Field Sections', route: '/custom-field-sections' },
        { id: 'chatbot', label: 'Chatbot', route: '/chatbot' },
      ],
    },
  ];
  @Input() activeId = '';
  @Output() readonly navSelect = new EventEmitter<AppNavItem>();

  openDropdownId: string | null = null;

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

  isItemActive(item: AppNavItem): boolean {
    if (this.activeId === item.id) return true;
    return !!item.children?.some((child) => child.id === this.activeId);
  }

  toggleDropdown(id: string): void {
    this.openDropdownId = this.openDropdownId === id ? null : id;
  }

  onSelect(item: AppNavItem): void {
    this.openDropdownId = null;
    this.navSelect.emit(item);
    if (item.route) {
      void this.router.navigate([item.route]);
    }
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
