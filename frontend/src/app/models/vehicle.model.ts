export interface Vehicle {
  id: number;
  companyId: number;
  companyName?: string;
  regNumber: string;
  model: string;
  insuranceExpiry: string | null;
  insuranceExpiryDisplay?: string;
  rcDocUrl: string | null;
  assignedTechId: number | null;
  assignedTechName?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveVehiclePayload {
  companyId: number;
  regNumber: string;
  model: string;
  insuranceExpiry?: string | null;
  rcDocUrl?: string | null;
  assignedTechId?: number | null;
  isActive?: boolean;
}
