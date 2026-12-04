import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface EnquiryFor {
  id: number;
  name: string;
  isActive: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class EnquiryForService {
  private readonly api = inject(ApiService);

  getEnquiryFor(): Observable<ApiResponse<EnquiryFor[]>> {
    return this.api.get<ApiResponse<EnquiryFor[]>>('/web/enquiry-for');
  }

  createEnquiryFor(
    name: string,
    isActive: boolean
  ): Observable<ApiResponse<EnquiryFor>> {
    return this.api.post<ApiResponse<EnquiryFor>>('/web/enquiry-for', {
      name,
      isActive,
    });
  }

  updateEnquiryFor(
    id: number,
    name: string,
    isActive: boolean
  ): Observable<ApiResponse<EnquiryFor>> {
    return this.api.put<ApiResponse<EnquiryFor>>(`/web/enquiry-for/${id}`, {
      name,
      isActive,
    });
  }

  deleteEnquiryFor(
    id: number
  ): Observable<{ success: boolean; message?: string }> {
    return this.api.delete<{ success: boolean; message?: string }>(
      `/web/enquiry-for/${id}`
    );
  }
}
