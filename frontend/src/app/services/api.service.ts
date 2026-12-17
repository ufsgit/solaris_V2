import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AlertService } from './alert.service';

const COMPANY_URL_STORAGE_KEY = 'solaris_company_url';
const TOKEN_STORAGE_KEY = 'solaris_auth_token';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly alertService = inject(AlertService);

  private getBaseUrl(): string {
    const companyUrl = sessionStorage.getItem(COMPANY_URL_STORAGE_KEY)?.trim();
    const raw = companyUrl || environment.apiUrl;
    return raw.replace(/\/+$/, '');
  }

  private getHeaders(): HttpHeaders {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  get<T>(endpoint: string, params?: Record<string, string | number | boolean>): Observable<T> {
    let httpParams = new HttpParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return this.http
      .get<T>(`${this.getBaseUrl()}${endpoint}`, {
        params: httpParams,
        headers: this.getHeaders(),
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  post<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http
      .post<T>(`${this.getBaseUrl()}${endpoint}`, body, {
        headers: this.getHeaders(),
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  put<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http
      .put<T>(`${this.getBaseUrl()}${endpoint}`, body, {
        headers: this.getHeaders(),
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  patch<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http
      .patch<T>(`${this.getBaseUrl()}${endpoint}`, body, {
        headers: this.getHeaders(),
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  delete<T>(endpoint: string): Observable<T> {
    return this.http
      .delete<T>(`${this.getBaseUrl()}${endpoint}`, {
        headers: this.getHeaders(),
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  getBlob(endpoint: string): Observable<Blob> {
    return this.http
      .get(`${this.getBaseUrl()}${endpoint}`, {
        headers: this.getHeaders(),
        responseType: 'blob',
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  getApiOrigin(): string {
    const companyUrl = sessionStorage.getItem(COMPANY_URL_STORAGE_KEY)?.trim();
    if (companyUrl) {
      return companyUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
    }
    const envBase = (environment as { baseUrl?: string }).baseUrl?.trim();
    if (envBase) {
      return envBase.replace(/\/+$/, '');
    }
    return this.getBaseUrl().replace(/\/api$/i, '');
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      error.error?.message ||
      (error.status === 0
        ? 'Unable to connect to the server. Please check your connection.'
        : `Request failed (${error.status}). Please try again.`);

    void this.alertService.error(message);
    return throwError(() => error);
  }
}
