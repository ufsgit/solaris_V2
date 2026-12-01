import { Injectable, inject, signal } from '@angular/core';
import { Observable, delay, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { MOCK_COMPANIES, MOCK_USERS } from '../mocks/auth.mock';
import { AlertService } from './alert.service';
import { ApiService } from './api.service';

export interface CompanyInfo {
  code: string;
  name?: string;
  logoUrl?: string;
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
    companyCode: string;
  };
}

const COMPANY_STORAGE_KEY = 'solaris_company_code';
const COMPANY_NAME_STORAGE_KEY = 'solaris_company_name';
const COMPANY_LOGO_STORAGE_KEY = 'solaris_company_logo';
const TOKEN_STORAGE_KEY = 'solaris_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly alertService = inject(AlertService);

  private readonly initialCode = sessionStorage.getItem(COMPANY_STORAGE_KEY);
  private readonly initialMockCompany =
    environment.useMock && this.initialCode
      ? MOCK_COMPANIES.find((c) => c.code.toUpperCase() === this.initialCode!.toUpperCase())
      : undefined;

  readonly companyCode = signal<string | null>(this.initialCode);
  readonly companyName = signal<string | null>(
    sessionStorage.getItem(COMPANY_NAME_STORAGE_KEY) ?? this.initialMockCompany?.name ?? null
  );
  readonly companyLogo = signal<string | null>(
    sessionStorage.getItem(COMPANY_LOGO_STORAGE_KEY) ?? this.initialMockCompany?.logoUrl ?? null
  );

  verifyCompanyCode(code: string): Observable<{ data: CompanyInfo; message?: string }> {
    const normalized = code.trim().toUpperCase();

    if (environment.useMock) {
      return of(null).pipe(
        delay(350),
        switchMap(() => {
          const match = MOCK_COMPANIES.find(
            (c) => c.code.toUpperCase() === normalized
          );
          if (!match) {
            void this.alertService.error(`Invalid company code "${normalized}".`);
            return throwError(() => new Error('Invalid company code'));
          }
          return of({
            data: { code: match.code, name: match.name, logoUrl: match.logoUrl },
            message: 'Company verified',
          });
        }),
        tap((res) => {
          this.setCompanyCode(res.data.code, res.data.name ?? null, res.data.logoUrl ?? null);
        })
      );
    }

    return this.api
      .post<{ data: CompanyInfo; message?: string }>('/company/verify', {
        companyCode: normalized,
      })
      .pipe(
        tap((res) => {
          const verifiedCode = res?.data?.code || normalized;
          this.setCompanyCode(verifiedCode, res?.data?.name ?? null, res?.data?.logoUrl ?? null);
        })
      );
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
          sessionStorage.setItem(TOKEN_STORAGE_KEY, res.data.token);
        })
      );
    }

    return this.api
      .post<{ data: LoginResponse; message?: string }>('/auth/login', payload)
      .pipe(
        tap((res) => {
          if (res?.data?.token) {
            sessionStorage.setItem(TOKEN_STORAGE_KEY, res.data.token);
          }
        })
      );
  }

  setCompanyCode(code: string, name: string | null = null, logoUrl: string | null = null): void {
    sessionStorage.setItem(COMPANY_STORAGE_KEY, code);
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
    this.companyName.set(name);
    this.companyLogo.set(logoUrl);
  }

  clearCompanyCode(): void {
    sessionStorage.removeItem(COMPANY_STORAGE_KEY);
    sessionStorage.removeItem(COMPANY_NAME_STORAGE_KEY);
    sessionStorage.removeItem(COMPANY_LOGO_STORAGE_KEY);
    this.companyCode.set(null);
    this.companyName.set(null);
    this.companyLogo.set(null);
  }
}
