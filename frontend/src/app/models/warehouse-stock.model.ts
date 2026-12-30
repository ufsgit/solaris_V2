export interface WarehouseStock {
  id: number;
  warehouseId: number;
  warehouseName?: string | null;
  itemId: number;
  itemName?: string | null;
  qtyOnHand: string;
  qtyReserved: string;
  reorderLevel: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveWarehouseStockPayload {
  warehouseId: number;
  warehouseName?: string | null;
  itemId: number;
  itemName?: string | null;
  qtyOnHand: number;
  qtyReserved: number;
  reorderLevel: number;
  isActive: boolean;
}
