import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  CustomField,
  CustomFieldOption,
  CustomFieldSection,
  SaveFieldPayload,
  SaveOptionPayload,
  SaveSectionPayload,
} from '../models/custom-fields.model';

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
export class CustomFieldsService {
  private readonly api = inject(ApiService);

  // Sections
  getSections(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<CustomFieldSection[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<CustomFieldSection[]>>(
      `/web/custom-fields/sections${qs ? `?${qs}` : ''}`
    );
  }

  createSection(payload: SaveSectionPayload): Observable<ApiResponse<CustomFieldSection>> {
    return this.api.post<ApiResponse<CustomFieldSection>>('/web/custom-fields/sections', payload);
  }

  updateSection(
    sectionId: number,
    payload: SaveSectionPayload
  ): Observable<ApiResponse<CustomFieldSection>> {
    return this.api.put<ApiResponse<CustomFieldSection>>(
      `/web/custom-fields/sections/${sectionId}`,
      payload
    );
  }

  deleteSection(sectionId: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/custom-fields/sections/${sectionId}`);
  }

  // Fields
  getFields(params?: {
    sectionId?: number | null;
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<CustomField[]>> {
    const query = new URLSearchParams();
    if (params?.sectionId) query.set('sectionId', String(params.sectionId));
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<CustomField[]>>(
      `/web/custom-fields/fields${qs ? `?${qs}` : ''}`
    );
  }

  getFieldById(fieldId: number): Observable<ApiResponse<CustomField>> {
    return this.api.get<ApiResponse<CustomField>>(`/web/custom-fields/fields/${fieldId}`);
  }

  createField(payload: SaveFieldPayload): Observable<ApiResponse<CustomField>> {
    return this.api.post<ApiResponse<CustomField>>('/web/custom-fields/fields', payload);
  }

  updateField(
    fieldId: number,
    payload: SaveFieldPayload
  ): Observable<ApiResponse<CustomField>> {
    return this.api.put<ApiResponse<CustomField>>(
      `/web/custom-fields/fields/${fieldId}`,
      payload
    );
  }

  deleteField(fieldId: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/custom-fields/fields/${fieldId}`);
  }

  // Options
  getOptions(fieldId: number): Observable<ApiResponse<CustomFieldOption[]>> {
    return this.api.get<ApiResponse<CustomFieldOption[]>>(
      `/web/custom-fields/fields/${fieldId}/options`
    );
  }

  createOption(payload: SaveOptionPayload): Observable<ApiResponse<CustomFieldOption>> {
    return this.api.post<ApiResponse<CustomFieldOption>>(
      `/web/custom-fields/fields/${payload.fieldId}/options`,
      payload
    );
  }

  updateOption(
    optionId: number,
    payload: SaveOptionPayload
  ): Observable<ApiResponse<CustomFieldOption>> {
    return this.api.put<ApiResponse<CustomFieldOption>>(
      `/web/custom-fields/options/${optionId}`,
      payload
    );
  }

  deleteOption(optionId: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/custom-fields/options/${optionId}`);
  }
}

