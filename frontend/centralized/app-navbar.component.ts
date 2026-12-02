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
              <button
                type="button"
                class="nav-link-btn"
                [class.active]="activeId === item.id"
                (click)="onSelect(item)"
              >
                {{ item.label }}
              </button>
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

  @Input() navItems: AppNavItem[] = [];
  @Input() activeId = '';
  @Output() readonly navSelect = new EventEmitter<AppNavItem>();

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

  onSelect(item: AppNavItem): void {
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
