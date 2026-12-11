import { CommonModule, Location } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { BRANDING } from '../../../../centralized/branding.config';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { TransitionService } from '../../services/transition.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ThemeToggleComponent, ActionButtonComponent],
  template: `
    <main class="auth-page">
      <div style="position: fixed; top: 18px; right: 22px; z-index: 50;">
        <app-theme-toggle />
      </div>
      <div class="auth-card" [class.active]="isCompanyMode()">
        <!-- Login Form -->
        <div class="form-box login">
          <form (ngSubmit)="onLoginSubmit()" novalidate>
            <h1>Login</h1>

            <div class="input-box">
              <input
                name="loginUsername"
                type="text"
                placeholder="Username"
                [(ngModel)]="username"
                autocomplete="username"
                [disabled]="loading()"
                required
              />
              <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z"/>
              </svg>
            </div>

            <div class="input-box">
              <input
                name="loginPassword"
                type="password"
                placeholder="Password"
                [(ngModel)]="password"
                autocomplete="current-password"
                [disabled]="loading()"
                required
              />
              <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
              </svg>
            </div>

            <app-action-button
              type="submit"
              #loginBtn
              label="Login"
              loadingText="Logging in..."
              [loading]="loading()"
              variant="primary"
              [fullWidth]="true"
              [disabled]="loading()"
            ></app-action-button>

            
            
          </form>
        </div>

        <!-- Company Code Entry Form -->
        <div class="form-box company">
          <form (ngSubmit)="onCompanySubmit()" novalidate>
            <h1>Company Code</h1>
            

            <div class="input-box">
              <input
                name="companyCodeInput"
                type="text"
                placeholder=" Company Code "
                [(ngModel)]="companyCodeInput"
                autocomplete="organization"
                [disabled]="loading()"
                required
              />
              <svg class="input-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M4 22h16v-2H4v2zm2-4h12V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14zm3-11h2v2H9V7zm4 0h2v2h-2V7zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z"/>
              </svg>
            </div>

            <app-action-button
              type="submit"
              #loginBtn
              label="Continue"
              loadingText="Verifying..."
              [loading]="loading()"
              variant="primary"
              [fullWidth]="true"
              [disabled]="loading()"
            ></app-action-button>
          </form>
        </div>

        <!-- Sliding Cyan Overlay Panel -->
        <div class="toggle-box">
          <div class="toggle-panel toggle-left">
            <div class="company-logo-box">
              @if (!isCompanyMode() && companyLogo()) {
                <img
                  [src]="companyLogo()!"
                  [alt]="(companyName() || 'Company') + ' logo'"
                  class="company-logo-img"
                />
              } @else {
                <span class="company-monogram">{{ companyInitials() }}</span>
              }
            </div>
            <h1>{{ companyName() || 'Company Workspace' }}</h1>
            @if (companyCode()) {
              <button
                type="button"
                class="company-code-label"
                (click)="setCompanyMode(true)"
                title="Switch company code"
              >
                Company Code: {{ companyCode() }} · Switch
              </button>
            }
          </div>

          <div class="toggle-panel toggle-right">
            <div class="illustration-card">
              <img
                [src]="loginIllustration"
                alt="Solar home illustration"
                class="panel-illustration"
              />
              
            </div>
          </div>
        </div>
      </div>
    </main>
  `,
  styles: [
    `
      .auth-page {
        min-height: 100vh;
        display: flex;
        padding: 0;
        background: #fff;
      }

      .auth-card {
        position: relative;
        width: 100%;
        height: 100vh;
        background: #fff;
        overflow: hidden;
      }

      .form-box {
        position: absolute;
        right: 0;
        width: 50%;
        height: 100%;
        background: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #333;
        text-align: center;
        padding: 40px;
        z-index: 1;
        transition: 0.6s ease-in-out 1.2s, visibility 0s 1s;
      }

      .auth-card.active .form-box { right: 50%; }
      .form-box.company,
      .auth-card.active .form-box.login { visibility: hidden; }
      .auth-card.active .form-box.company { visibility: visible; }
      form { width: 100%; max-width: 380px; }

      .form-box h1 {
        font-size: 32px;
        font-weight: 700;
        margin: 0 0 10px;
        color: #222;
      }

      .form-subtitle {
        font-size: 13.5px;
        color: #666;
        margin: 0 0 22px;
      }

      .input-box {
        position: relative;
        margin: 16px 0;
      }

      .input-box input {
        width: 100%;
        padding: 13px 46px 13px 18px;
        background: var(--color-auth-input-bg);
        border-radius: 8px;
        border: 1.5px solid transparent;
        outline: none;
        font-size: 14.5px;
        color: var(--color-text-secondary);
        font-weight: 500;
        transition: border-color 0.2s, background-color 0.2s;
      }

      .input-box input::placeholder { color: var(--color-text-muted); font-weight: 400; }
      .input-box input:focus { background: var(--color-auth-input-focus-bg); border-color: var(--color-auth-accent); }
      .input-box input:disabled,
      .submit-btn:disabled { opacity: 0.7; cursor: not-allowed; }

      .input-icon {
        position: absolute;
        right: 16px;
        top: 50%;
        transform: translateY(-50%);
        width: 18px;
        height: 18px;
        color: #444;
        pointer-events: none;
      }

      .submit-btn {
        width: 100%;
        height: 46px;
        border-radius: 999px;
        border: none;
        background: var(--color-auth-gradient);
        box-shadow: 0 4px 16px rgba(25, 81, 252, 0.32);
        cursor: pointer;
        font-size: 15px;
        color: var(--color-on-primary);
        font-weight: 600;
        transition: transform 0.15s, filter 0.2s;
      }

      .submit-btn:hover:not(:disabled) { filter: brightness(1.05); }
      .submit-btn:active:not(:disabled) { transform: scale(0.99); }
      .social-text { font-size: 12.5px; color: #555; margin: 18px 0 12px; }
      .social-icons { display: flex; justify-content: center; gap: 10px; }

      .social-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        background: #fff;
        border: 1.5px solid #ccc;
        border-radius: 8px;
        color: #333;
        cursor: pointer;
        transition: border-color 0.2s, color 0.2s, transform 0.15s;
      }

      .social-btn svg { width: 18px; height: 18px; }
      .social-btn:hover { border-color: #1951fc; color: #0b2cb1; transform: translateY(-1px); }

      .toggle-box {
        position: absolute;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }

      .toggle-box::before {
        content: '';
        position: absolute;
        left: -250%;
        width: 300%;
        height: 100%;
        background: var(--color-auth-panel-gradient);
        border-radius: 150px;
        z-index: 2;
        transition: 1.8s ease-in-out;
      }

      .auth-card.active .toggle-box::before { left: 50%; }

      .toggle-panel {
        position: absolute;
        width: 50%;
        height: 100%;
        color: #fff;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        text-align: center;
        padding: 0 32px;
        z-index: 2;
        pointer-events: auto;
        transition: 0.6s ease-in-out;
      }

      .illustration-card {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }

      .panel-illustration {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        filter: saturate(0.88) contrast(1.06) brightness(0.97) hue-rotate(4deg);
      }

      .quote-overlay {
        position: absolute;
        inset: 0;
        padding: 46px 32px 24px 58px;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        text-align: left;
        color: #fff;
        font-size: 22px;
        line-height: 1.25;
        font-weight: 300;
        background: linear-gradient(
          165deg,
          rgba(3, 25, 91, 0.45) 0%,
          rgba(55, 129, 252, 0.16) 55%,
          rgba(3, 25, 91, 0.28) 100%
        );
        text-shadow: 0 2px 10px rgba(3, 25, 91, 0.5);
      }

      .quote-overlay strong {
        display: block;
        font-weight: 700;
        font-size: 26px;
      }

      .company-logo-box {
        width: 120px;
        height: 120px;
        border-radius: 28px;
        background: rgba(255, 255, 255, 0.96);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 18px;
        padding: 14px;
        box-shadow: 0 14px 32px rgba(3, 25, 91, 0.26);
      }

      .company-logo-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 16px;
      }

      .company-monogram {
        font-size: 40px;
        font-weight: 800;
        color: #0b2cb1;
        letter-spacing: 0.04em;
      }

      .company-code-label {
        font-size: 13px;
        font-weight: 600;
        padding: 6px 16px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.35);
        background: rgba(255, 255, 255, 0.16);
        color: #fff;
        cursor: pointer;
        transition: background-color 0.2s, transform 0.15s;
      }

      .company-code-label:hover {
        background: rgba(255, 255, 255, 0.28);
        transform: translateY(-1px);
      }

      .toggle-panel h1 { font-size: 30px; font-weight: 700; margin: 0 0 8px; }
      .toggle-panel p { font-size: 13.5px; margin: 0 0 22px; opacity: 0.95; }
      .toggle-panel.toggle-left { left: 0; transition-delay: 1.2s; }
      .auth-card.active .toggle-panel.toggle-left { left: -50%; transition-delay: 0.6s; }
      .toggle-panel.toggle-right {
        left: -250%;
        right: auto;
        padding: 0;
        overflow: hidden;
        border-radius: 150px 0 0 150px;
        transition: left 1.8s ease-in-out;
        transition-delay: 0s;
      }
      .auth-card.active .toggle-panel.toggle-right {
        left: 50%;
        right: auto;
        transition-delay: 0s;
      }

      .outline-btn {
        width: 165px;
        height: 42px;
        background: transparent;
        border: 2px solid #fff;
        border-radius: 999px;
        color: #fff;
        font-size: 14.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.2s;
      }

      .outline-btn:hover { background: rgba(255, 255, 255, 0.16); }

      @media (max-width: 720px) {
        .auth-card { height: 100vh; }
        .form-box { bottom: 0; width: 100%; height: 70%; padding: 28px; }
        .auth-card.active .form-box { right: 0; bottom: 30%; }
        .toggle-box::before { left: 0; top: -270%; width: 100%; height: 300%; border-radius: 20vw; }
        .auth-card.active .toggle-box::before { left: 0; top: 70%; }
        .toggle-panel { width: 100%; height: 30%; }
        .toggle-panel.toggle-left { top: 0; }
        .auth-card.active .toggle-panel.toggle-left { left: 0; top: -30%; }
        .toggle-panel.toggle-right { right: 0; bottom: -30%; border-radius: 20vw 20vw 0 0; }
        .auth-card.active .toggle-panel.toggle-right { bottom: 0; }
      }
    `,
  ],
})
export class LoginComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly transitionService = inject(TransitionService);

  readonly companyCode = this.authService.companyCode;
  readonly companyName = this.authService.companyName;
  readonly companyLogo = this.authService.companyLogo;
  readonly loginIllustration = BRANDING.loginIllustration;
  readonly loading = signal(false);
  readonly isCompanyMode = signal(true);

  companyInitials(): string {
    const source = (this.companyName() || this.companyCode() || 'C').trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  @ViewChild('loginBtn', { read: ElementRef }) private loginBtnRef?: ElementRef<HTMLElement>;

  username = '';
  password = '';
  companyCodeInput = '';

  ngOnInit(): void {
    const existingCode = this.companyCode();
    const existingUrl = this.authService.companyUrl();
    if (existingCode) {
      this.companyCodeInput = existingCode;
      if (existingUrl) {
        this.authService.fetchCompanyBranding(existingUrl, existingCode);
      }
    }
    const startInLogin = this.router.url.startsWith('/login') && !!existingCode;
    this.setCompanyMode(!startInLogin);
  }

  setCompanyMode(active: boolean): void {
    this.isCompanyMode.set(active);
    this.location.replaceState(active ? '/companycode' : '/login');
  }

  onSocialClick(provider: string): void {
    void this.alertService.info(`${provider} sign-in is not configured yet.`);
  }

  onCompanySubmit(): void {
    if (this.loading()) {
      return;
    }

    const trimmed = this.companyCodeInput.trim();
    if (!trimmed) {
      void this.alertService.error('Please enter your company code.');
      return;
    }

    this.loading.set(true);
    this.authService
      .verifyCompanyCode(trimmed)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          void this.alertService.success(res?.message || 'Company verified.');
          this.setCompanyMode(false);
        },
        error: () => {
          // Global error alert is handled by ApiService / AuthService
        },
      });
  }

  onLoginSubmit(): void {
    if (this.loading()) {
      return;
    }

    const code = this.companyCode();
    if (!code) {
      void this.alertService.error('Please enter your company code first.');
      this.setCompanyMode(true);
      return;
    }

    const trimmedUser = this.username.trim();
    if (!trimmedUser || !this.password) {
      void this.alertService.error('Please enter both username and password.');
      return;
    }

    this.loading.set(true);
    this.authService
      .login({
        companyCode: code,
        username: trimmedUser,
        password: this.password,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          void this.alertService.success(res?.message || 'Login successful.');
          const rect = this.loginBtnRef?.nativeElement?.getBoundingClientRect();
          const origin = rect
            ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
            : undefined;
          this.transitionService.startLoginToDashboard(() => {
            void this.router.navigate(['/dashboard']);
          }, origin);
        },
        error: () => {
          // Global error alert is handled by ApiService
        },
      });
  }
}
