export interface BomItem {
  id: number;
  bomId: number;
  bomName?: string;
  rawItemId: number;
  rawItemName?: string;
  qtyRequired: string;
  unit: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveBomItemPayload {
  bomId: number;
  bomName?: string;
  rawItemId: number;
  rawItemName?: string;
  qtyRequired: number;
  unit: string;
  isActive: boolean;
}
