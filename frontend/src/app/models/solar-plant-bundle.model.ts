export interface SolarPlantBundle {
  id: number;
  companyId: number;
  bundleName: string;
  capacityKw: string;
  totalCost: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveSolarPlantBundlePayload {
  companyId: number;
  bundleName: string;
  capacityKw: number;
  totalCost: number;
  isActive: boolean;
}
