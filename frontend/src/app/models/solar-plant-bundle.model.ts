export interface SolarPlantBundle {
  id: number;
  companyId: number;
  companyName?: string | null;
  bundleName: string;
  capacityKw: string;
  totalCost: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveSolarPlantBundlePayload {
  companyId: number;
  companyName?: string | null;
  bundleName: string;
  capacityKw: number;
  totalCost: number;
  isActive: boolean;
}
