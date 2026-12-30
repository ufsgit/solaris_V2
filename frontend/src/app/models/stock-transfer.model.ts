export type StockTransferStatus = 'requested' | 'dispatched' | 'received';

export interface StockTransfer {
  id: number;
  fromWarehouseId: number;
  fromWarehouseName?: string | null;
  toWarehouseId: number;
  toWarehouseName?: string | null;
  transferNo: string;
  status: StockTransferStatus;
  dispatchedAt: string | null;
  dispatchedAtDisplay: string;
  receivedAt: string | null;
  receivedAtDisplay: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveStockTransferPayload {
  fromWarehouseId: number;
  fromWarehouseName?: string | null;
  toWarehouseId: number;
  toWarehouseName?: string | null;
  transferNo: string;
  status: StockTransferStatus;
  isActive: boolean;
}
