export interface Warehouse {
  id: number;
  companyId: number;
  companyName?: string | null;
  name: string;
  code: string;
  address: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveWarehousePayload {
  companyId: number;
  companyName?: string | null;
  name: string;
  code: string;
  address: string;
  isActive: boolean;
}
