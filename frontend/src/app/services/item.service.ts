import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ItemApiResponse,
  ItemCompanyOption,
  ItemSavePayload,
  ManagedItem,
} from '../models/item.model';

const TOKEN_STORAGE_KEY = 'solaris_auth_token';

@Injectable({
  providedIn: 'root',
})
export class ItemService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/web/items`;

  private getHeaders(): HttpHeaders {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  getItems(companyId?: number): Observable<ManagedItem[]> {
    const url = companyId ? `${this.apiUrl}?companyId=${companyId}` : this.apiUrl;
    return this.http
      .get<ItemApiResponse<ManagedItem[]>>(url, { headers: this.getHeaders() })
      .pipe(map((res) => res.data ?? []));
  }

  getCompanies(): Observable<ItemCompanyOption[]> {
    return this.http
      .get<ItemApiResponse<ItemCompanyOption[]>>(`${this.apiUrl}/companies`, {
        headers: this.getHeaders(),
      })
      .pipe(map((res) => res.data ?? []));
  }

  createItem(payload: ItemSavePayload): Observable<ItemApiResponse<ManagedItem>> {
    return this.http.post<ItemApiResponse<ManagedItem>>(this.apiUrl, payload, {
      headers: this.getHeaders(),
    });
  }

  updateItem(
    id: number,
    payload: ItemSavePayload
  ): Observable<ItemApiResponse<ManagedItem>> {
    return this.http.put<ItemApiResponse<ManagedItem>>(`${this.apiUrl}/${id}`, payload, {
      headers: this.getHeaders(),
    });
  }

  updateItemStatus(
    id: number,
    isActive: boolean
  ): Observable<ItemApiResponse<ManagedItem>> {
    return this.http.patch<ItemApiResponse<ManagedItem>>(
      `${this.apiUrl}/${id}/status`,
      { isActive },
      { headers: this.getHeaders() }
    );
  }

  deleteItem(id: number): Observable<ItemApiResponse<unknown>> {
    return this.http.delete<ItemApiResponse<unknown>>(`${this.apiUrl}/${id}`, {
      headers: this.getHeaders(),
    });
  }
}
