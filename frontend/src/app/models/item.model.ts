export interface ManagedItem {
  id: number;
  companyId: number;
  companyName: string;
  categoryId: number | null;
  categoryName?: string | null;
  sku: string;
  name: string;
  unit: string;
  hsnCode: string;
  gstRate: number;
  purchasePrice: number;
  sellingPrice: number;
  isBundle: boolean;
  isActive: boolean;
}

export interface ItemCompanyOption {
  id: number;
  name: string;
}

export interface ItemSavePayload {
  companyId: number;
  categoryId: number | null;
  categoryName?: string | null;
  sku: string;
  name: string;
  unit: string;
  hsnCode: string;
  gstRate: number;
  purchasePrice: number;
  sellingPrice: number;
  isBundle: boolean;
  isActive: boolean;
}

export interface ItemApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
