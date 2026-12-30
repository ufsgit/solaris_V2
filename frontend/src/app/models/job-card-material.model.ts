export interface JobCardMaterial {
  id: number;
  jobCardId: number;
  jobCardNo?: string;
  itemId: number;
  itemName?: string;
  itemSku?: string;
  itemUnit?: string;
  qtyUsed: string | number;
  unitPrice: string | number;
  totalCost?: string | number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveJobCardMaterialPayload {
  jobCardId: number;
  itemId: number;
  qtyUsed: number;
  unitPrice: number;
  isActive?: boolean;
}
