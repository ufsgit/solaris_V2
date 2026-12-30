export interface Customer {
  id: number;
  companyId: number;
  leadId: number | null;
  leadName?: string | null;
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

export interface SaveCustomerPayload {
  companyId: number;
  leadId: number | null;
  leadName?: string | null;
  name: string;
  gstNo: string;
  phone: string;
  email: string;
  address: string;
  openingBalance: number;
  currentBalance: number;
  isActive: boolean;
}
