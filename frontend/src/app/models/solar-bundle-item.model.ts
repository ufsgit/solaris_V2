export interface SolarBundleItem {
  id: number;
  bundleId: number;
  bundleName?: string | null;
  itemId: number;
  itemName?: string | null;
  qty: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveSolarBundleItemPayload {
  bundleId: number;
  bundleName?: string | null;
  itemId: number;
  itemName?: string | null;
  qty: number;
  isActive: boolean;
}
