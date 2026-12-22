export type PurchaseOrderStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'APPROVED'
  | 'ORDERED'
  | 'RECEIVED'
  | 'CANCELLED';

export interface PurchaseOrder {
  id: number;
  companyId: number;
  warehouseId: number;
  supplierId: number;
  poNumber: string;
  orderDate: string;
  orderDateDisplay: string;
  totalAmount: string;
  status: PurchaseOrderStatus | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavePurchaseOrderPayload {
  companyId: number;
  warehouseId: number;
  supplierId: number;
  poNumber: string;
  orderDate: string;
  totalAmount: number;
  status: string;
}
