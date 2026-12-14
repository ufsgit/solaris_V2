import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface DocumentCategoryItem {
  [key: string]: unknown;
  id: number;
  name: string;
  isActive?: number;
}

export interface DocumentCategoryApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class DocumentCategoryService {
  private readonly api = inject(ApiService);

  getCategories(search?: string): Observable<DocumentCategoryApiResponse<DocumentCategoryItem[]>> {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.api.get<DocumentCategoryApiResponse<DocumentCategoryItem[]>>(
      `/web/document-category${qs}`
    );
  }

  createCategory(name: string): Observable<DocumentCategoryApiResponse<DocumentCategoryItem>> {
    return this.api.post<DocumentCategoryApiResponse<DocumentCategoryItem>>(
      '/web/document-category',
      { name }
    );
  }

  updateCategory(id: number, name: string): Observable<DocumentCategoryApiResponse<null>> {
    return this.api.put<DocumentCategoryApiResponse<null>>(
      `/web/document-category/${id}`,
      { name }
    );
  }

  deleteCategory(id: number): Observable<DocumentCategoryApiResponse<null>> {
    return this.api.delete<DocumentCategoryApiResponse<null>>(
      `/web/document-category/${id}`
    );
  }
}
