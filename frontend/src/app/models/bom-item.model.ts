export interface BomItem {
  id: number;
  bomId: number;
  rawItemId: number;
  qtyRequired: string;
  unit: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveBomItemPayload {
  bomId: number;
  rawItemId: number;
  qtyRequired: number;
  unit: string;
  isActive: boolean;
}
