import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  DocumentSequence,
  SaveDocumentSequencePayload,
} from '../models/document-sequence.model';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({ providedIn: 'root' })
export class DocumentSequenceService {
  private readonly api = inject(ApiService);

  getDocumentSequences(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<DocumentSequence[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<DocumentSequence[]>>(
      `/web/document-sequences${qs ? `?${qs}` : ''}`
    );
  }

  createDocumentSequence(
    payload: SaveDocumentSequencePayload
  ): Observable<ApiResponse<DocumentSequence>> {
    return this.api.post<ApiResponse<DocumentSequence>>('/web/document-sequences', payload);
  }

  updateDocumentSequence(
    id: number,
    payload: SaveDocumentSequencePayload
  ): Observable<ApiResponse<DocumentSequence>> {
    return this.api.put<ApiResponse<DocumentSequence>>(
      `/web/document-sequences/${id}`,
      payload
    );
  }

  deleteDocumentSequence(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/document-sequences/${id}`);
  }
}
