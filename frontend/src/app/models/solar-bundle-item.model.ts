export interface SolarBundleItem {
  id: number;
  bundleId: number;
  itemId: number;
  qty: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveSolarBundleItemPayload {
  bundleId: number;
  itemId: number;
  qty: number;
  isActive: boolean;
}
