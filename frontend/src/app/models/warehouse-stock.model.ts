export interface WarehouseStock {
  id: number;
  warehouseId: number;
  itemId: number;
  qtyOnHand: string;
  qtyReserved: string;
  reorderLevel: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveWarehouseStockPayload {
  warehouseId: number;
  itemId: number;
  qtyOnHand: number;
  qtyReserved: number;
  reorderLevel: number;
  isActive: boolean;
}
