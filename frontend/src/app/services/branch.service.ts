import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BranchCompanyOption,
  BranchSavePayload,
  ManagedBranch,
} from '../models/branch.model';
import { ApiService } from './api.service';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class BranchService {
  private readonly api = inject(ApiService);

  getBranches(): Observable<ApiResponse<ManagedBranch[]>> {
    return this.api.get<ApiResponse<ManagedBranch[]>>('/web/branches');
  }

  getCompanies(): Observable<ApiResponse<BranchCompanyOption[]>> {
    return this.api.get<ApiResponse<BranchCompanyOption[]>>(
      '/web/branches/companies'
    );
  }

  getBranchById(id: number): Observable<ApiResponse<ManagedBranch>> {
    return this.api.get<ApiResponse<ManagedBranch>>(`/web/branches/${id}`);
  }

  createBranch(
    payload: BranchSavePayload
  ): Observable<ApiResponse<ManagedBranch>> {
    return this.api.post<ApiResponse<ManagedBranch>>('/web/branches', payload);
  }

  updateBranch(
    id: number,
    payload: BranchSavePayload
  ): Observable<ApiResponse<ManagedBranch>> {
    return this.api.put<ApiResponse<ManagedBranch>>(
      `/web/branches/${id}`,
      payload
    );
  }

  updateBranchStatus(
    id: number,
    isActive: boolean
  ): Observable<ApiResponse<ManagedBranch>> {
    return this.api.patch<ApiResponse<ManagedBranch>>(
      `/web/branches/${id}/status`,
      { isActive }
    );
  }

  deleteBranch(id: number): Observable<{ success: boolean; message?: string }> {
    return this.api.delete<{ success: boolean; message?: string }>(
      `/web/branches/${id}`
    );
  }
}
