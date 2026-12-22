import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface GoodsReceiptRecord {
  id: number;
  poId: number;
  warehouseId: number;
  grnNumber: string;
  receivedDate: string;
  receivedBy: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface GoodsReceiptPayload {
  poId: number;
  warehouseId: number;
  grnNumber: string;
  receivedDate: string;
  receivedBy: number;
}

export interface GoodsReceiptApiResponse<T> {
  data: T;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class GoodsReceiptService {
  private readonly api = inject(ApiService);
  private readonly basePath = '/web/goods-receipts';

  listGoodsReceipts(): Observable<GoodsReceiptApiResponse<GoodsReceiptRecord[]>> {
    return this.api.get<GoodsReceiptApiResponse<GoodsReceiptRecord[]>>(this.basePath);
  }

  getGoodsReceiptById(id: number): Observable<GoodsReceiptApiResponse<GoodsReceiptRecord>> {
    return this.api.get<GoodsReceiptApiResponse<GoodsReceiptRecord>>(`${this.basePath}/${id}`);
  }

  createGoodsReceipt(
    payload: GoodsReceiptPayload
  ): Observable<GoodsReceiptApiResponse<GoodsReceiptRecord>> {
    return this.api.post<GoodsReceiptApiResponse<GoodsReceiptRecord>>(this.basePath, payload);
  }

  updateGoodsReceipt(
    id: number,
    payload: GoodsReceiptPayload
  ): Observable<GoodsReceiptApiResponse<GoodsReceiptRecord>> {
    return this.api.put<GoodsReceiptApiResponse<GoodsReceiptRecord>>(
      `${this.basePath}/${id}`,
      payload
    );
  }

  deleteGoodsReceipt(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`${this.basePath}/${id}`);
  }
}
