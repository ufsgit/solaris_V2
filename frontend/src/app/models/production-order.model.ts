export type ProductionOrderStatus =
  | 'DRAFT'
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ProductionOrder {
  id: number;
  companyId: number;
  companyName?: string;
  warehouseId: number;
  warehouseName?: string;
  bomId: number;
  bomName?: string;
  orderNo: string;
  qtyPlanned: string;
  qtyProduced: string;
  productionCost: string;
  status: ProductionOrderStatus | string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveProductionOrderPayload {
  companyId: number;
  companyName?: string;
  warehouseId: number;
  warehouseName?: string;
  bomId: number;
  bomName?: string;
  orderNo: string;
  qtyPlanned: number;
  qtyProduced: number;
  productionCost: number;
  status: string;
  isActive: boolean;
}
