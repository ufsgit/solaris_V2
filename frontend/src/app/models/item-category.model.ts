export interface ItemCategory {
  id: number;
  name: string;
  companyId?: number | null;
  isActive: boolean;
}

export interface SaveItemCategoryPayload {
  name: string;
  isActive?: boolean;
}
