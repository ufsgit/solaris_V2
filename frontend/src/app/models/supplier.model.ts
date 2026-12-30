export interface Supplier {
  id: number;
  companyId: number;
  name: string;
  gstNo: string;
  phone: string;
  email: string;
  address: string;
  openingBalance: string;
  currentBalance: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveSupplierPayload {
  companyId: number;
  name: string;
  gstNo: string;
  phone: string;
  email: string;
  address: string;
  openingBalance: number;
  currentBalance: number;
  isActive: boolean;
}
