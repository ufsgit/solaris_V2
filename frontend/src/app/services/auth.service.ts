import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, delay, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { MOCK_COMPANIES, MOCK_USERS } from '../mocks/auth.mock';
import { AlertService } from './alert.service';
import { ApiService } from './api.service';

export interface CompanyInfo {
  code: string;
  companyUrl?: string;
  name?: string;
  logoUrl?: string;
}

interface CompanyUrlApiResponse {
  success: boolean;
  message?: string;
  data: {
    companyurl_id: number;
    company_code: string;
    company_url: string;
    company_name?: string | null;
    company_logo?: string | null;
  };
}

export interface LoginPayload {
  companyCode: string;
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number | string;
    username: string;
    userName?: string;
    companyCode: string;
    companyName?: string;
    role?: string;
  };
}

const COMPANY_STORAGE_KEY = 'solaris_company_code';
const COMPANY_URL_STORAGE_KEY = 'solaris_company_url';
const COMPANY_NAME_STORAGE_KEY = 'solaris_company_name';
const COMPANY_LOGO_STORAGE_KEY = 'solaris_company_logo';
const TOKEN_STORAGE_KEY = 'solaris_auth_token';
const USER_STORAGE_KEY = 'solaris_auth_user';

export type AuthUser = LoginResponse['user'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly alertService = inject(AlertService);

  private readonly initialCode = sessionStorage.getItem(COMPANY_STORAGE_KEY);
  private readonly initialMockCompany =
    environment.useMock && this.initialCode
      ? MOCK_COMPANIES.find((c) => c.code.toUpperCase() === this.initialCode!.toUpperCase())
      : undefined;

  readonly companyCode = signal<string | null>(this.initialCode);
  readonly companyUrl = signal<string | null>(sessionStorage.getItem(COMPANY_URL_STORAGE_KEY));
  readonly companyName = signal<string | null>(
    sessionStorage.getItem(COMPANY_NAME_STORAGE_KEY) ?? this.initialMockCompany?.name ?? null
  );
  readonly companyLogo = signal<string | null>(
    sessionStorage.getItem(COMPANY_LOGO_STORAGE_KEY) ?? this.initialMockCompany?.logoUrl ?? null
  );
  readonly currentUser = signal<AuthUser | null>(this.readStoredUser());
  readonly token = signal<string | null>(sessionStorage.getItem(TOKEN_STORAGE_KEY));

  constructor() {
    this.initThemeOnStartup();
  }

  private initThemeOnStartup(): void {
    const cachedThemeRaw =
      typeof localStorage !== 'undefined' ? localStorage.getItem('solaris_app_config') : null;
    if (cachedThemeRaw) {
      try {
        this.applyThemeConfig(JSON.parse(cachedThemeRaw));
      } catch {
        // ignore invalid cached theme
      }
    }

    const storedCompanyUrl = this.companyUrl();
    if (storedCompanyUrl) {
      const baseUrl = storedCompanyUrl.replace(/\/+$/, '');
      const apiBase = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
      this.http
        .get<{
          success: boolean;
          data?: {
            primaryColor?: string;
            primaryHover?: string;
            primarySoft?: string;
            primaryBorder?: string;
            navbarBg?: string;
            navbarText?: string;
          } | null;
        }>(`${apiBase}/shared/companyconfig/app-config`)
        .subscribe({
          next: (res) => {
            const cfg = res?.data;
            if (!cfg) return;
            localStorage.setItem('solaris_app_config', JSON.stringify(cfg));
            this.applyThemeConfig(cfg);
          },
          error: () => {
            // Theme config is optional; keep cached/default CSS tokens
          },
        });
    }
  }

  verifyCompanyCode(code: string): Observable<{ data: CompanyInfo; message?: string }> {
    const trimmed = code.trim();
    const endpoint = `${environment.companyApiUrl}/company/companycode`;

    return this.http.post<CompanyUrlApiResponse>(endpoint, { companyCode: trimmed }).pipe(
      map((res) => ({
        data: {
          code: res.data.company_code,
          companyUrl: res.data.company_url,
          name: res.data.company_name ?? undefined,
          logoUrl: res.data.company_logo ?? undefined,
        },
        message: res.message || 'Company verified.',
      })),
      tap((res) => {
        this.setCompanyCode(
          res.data.code,
          res.data.name ?? null,
          res.data.logoUrl ?? null,
          res.data.companyUrl ?? null
        );
        if (res.data.companyUrl) {
          this.fetchCompanyBranding(res.data.companyUrl, res.data.code);
        }
      }),
      catchError((error: HttpErrorResponse) => {
        const message =
          error.error?.message ||
          (error.status === 0
            ? 'Unable to connect to the company service. Please check that company_backend is running.'
            : `Company verification failed (${error.status}).`);
        void this.alertService.error(message);
        return throwError(() => error);
      })
    );
  }

  fetchCompanyBranding(companyUrl: string, companyCode: string): void {
    const baseUrl = companyUrl.replace(/\/+$/, '');
    const apiBase = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
    const originBase = baseUrl.replace(/\/api$/, '');
    const endpoint = `${apiBase}/shared/companyconfig`;

    this.http
      .get<{
        success: boolean;
        data?: {
          companyName?: string;
          companyLogo?: string | null;
          company_name?: string;
          company_logo?: string | null;
        };
      }>(endpoint)
      .subscribe({
        next: (res) => {
          const name = res?.data?.companyName ?? res?.data?.company_name ?? null;
          const rawLogo = res?.data?.companyLogo ?? res?.data?.company_logo ?? null;
          const logoUrl =
            rawLogo && rawLogo.startsWith('/') ? `${originBase}${rawLogo}` : rawLogo;

          this.companyName.set(name);
          this.companyLogo.set(logoUrl);

          if (name) {
            sessionStorage.setItem(COMPANY_NAME_STORAGE_KEY, name);
          } else {
            sessionStorage.removeItem(COMPANY_NAME_STORAGE_KEY);
          }

          if (logoUrl) {
            sessionStorage.setItem(COMPANY_LOGO_STORAGE_KEY, logoUrl);
          } else {
            sessionStorage.removeItem(COMPANY_LOGO_STORAGE_KEY);
          }
        },
        error: () => {
          // Branding is optional; keep fallback UI if unavailable
        },
      });

    const isLoginPage = typeof window !== 'undefined' && window.location.pathname.includes('/login');
    const cachedThemeRaw = typeof localStorage !== 'undefined' ? localStorage.getItem('solaris_app_config') : null;

    if (cachedThemeRaw) {
      try {
        this.applyThemeConfig(JSON.parse(cachedThemeRaw));
      } catch {
        // ignore invalid cached theme
      }
    }

    if (isLoginPage || !cachedThemeRaw) {
      this.http
        .get<{
          success: boolean;
          data?: {
            primaryColor?: string;
            primaryHover?: string;
            primarySoft?: string;
            primaryBorder?: string;
            navbarBg?: string;
            navbarText?: string;
          } | null;
        }>(`${apiBase}/shared/companyconfig/app-config`)
        .subscribe({
          next: (res) => {
            const cfg = res?.data;
            if (!cfg) return;
            localStorage.setItem('solaris_app_config', JSON.stringify(cfg));
            this.applyThemeConfig(cfg);
          },
          error: () => {
            // Theme config is optional; keep default CSS tokens
          },
        });
    }
  }

  private applyThemeConfig(cfg: {
    primaryColor?: string;
    primaryHover?: string;
    primarySoft?: string;
    primaryBorder?: string;
    navbarBg?: string;
    navbarText?: string;
  }): void {
    const root = document.documentElement.style;
    if (cfg.primaryColor) {
      const grad = `linear-gradient(135deg, ${cfg.primaryColor}, ${cfg.primaryHover || cfg.primaryColor})`;
      root.setProperty('--accent', cfg.primaryColor);
      root.setProperty('--color-primary', cfg.primaryColor);
      root.setProperty('--color-auth-accent', cfg.primaryColor);
      root.setProperty('--color-auth-gradient', grad);
      root.setProperty('--color-auth-panel-gradient', grad);
    }
    if (cfg.primaryHover) root.setProperty('--color-primary-hover', cfg.primaryHover);
    if (cfg.primarySoft) root.setProperty('--color-primary-soft', cfg.primarySoft);
    if (cfg.primaryBorder) root.setProperty('--color-primary-border', cfg.primaryBorder);
    if (cfg.navbarBg) root.setProperty('--color-navbar-bg', cfg.navbarBg);
    if (cfg.navbarText) root.setProperty('--color-navbar-text', cfg.navbarText);
  }

  login(payload: LoginPayload): Observable<{ data: LoginResponse; message?: string }> {
    if (environment.useMock) {
      return of(null).pipe(
        delay(350),
        switchMap(() => {
          const user = MOCK_USERS.find(
            (u) =>
              u.companyCode.toUpperCase() === payload.companyCode.trim().toUpperCase() &&
              u.username === payload.username.trim() &&
              u.password === payload.password
          );
          if (!user) {
            void this.alertService.error('Invalid username or password.');
            return throwError(() => new Error('Invalid credentials'));
          }
          return of({
            data: {
              token: 'mock-jwt-token',
              user: {
                id: user.id,
                username: user.username,
                companyCode: user.companyCode,
              },
            },
            message: 'Login successful.',
          });
        }),
        tap((res) => {
          this.persistSession(res.data);
        })
      );
    }

    return this.api
      .post<{ data: LoginResponse; message?: string }>('/web/auth/web_login', payload)
      .pipe(
        tap((res) => {
          if (res?.data?.token) {
            this.persistSession(res.data);
          }
        })
      );
  }

  isAuthenticated(): boolean {
    return !!this.token();
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    this.token.set(null);
    this.currentUser.set(null);
  }

  private persistSession(data: LoginResponse): void {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    this.token.set(data.token);
    this.currentUser.set(data.user);
  }

  private readStoredUser(): AuthUser | null {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  setCompanyCode(
    code: string,
    name: string | null = null,
    logoUrl: string | null = null,
    companyUrl: string | null = null
  ): void {
    sessionStorage.setItem(COMPANY_STORAGE_KEY, code);
    if (companyUrl) {
      sessionStorage.setItem(COMPANY_URL_STORAGE_KEY, companyUrl);
    } else {
      sessionStorage.removeItem(COMPANY_URL_STORAGE_KEY);
    }
    if (name) {
      sessionStorage.setItem(COMPANY_NAME_STORAGE_KEY, name);
    } else {
      sessionStorage.removeItem(COMPANY_NAME_STORAGE_KEY);
    }
    if (logoUrl) {
      sessionStorage.setItem(COMPANY_LOGO_STORAGE_KEY, logoUrl);
    } else {
      sessionStorage.removeItem(COMPANY_LOGO_STORAGE_KEY);
    }
    this.companyCode.set(code);
    this.companyUrl.set(companyUrl);
    this.companyName.set(name);
    this.companyLogo.set(logoUrl);
  }

  clearCompanyCode(): void {
    sessionStorage.removeItem(COMPANY_STORAGE_KEY);
    sessionStorage.removeItem(COMPANY_URL_STORAGE_KEY);
    sessionStorage.removeItem(COMPANY_NAME_STORAGE_KEY);
    sessionStorage.removeItem(COMPANY_LOGO_STORAGE_KEY);
    this.companyCode.set(null);
    this.companyUrl.set(null);
    this.companyName.set(null);
    this.companyLogo.set(null);
  }
}
