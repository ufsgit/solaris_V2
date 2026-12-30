export interface UserWarehousePermission {
  id: number;
  userId: number;
  userName?: string | null;
  warehouseId: number;
  warehouseName?: string | null;
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveUserWarehousePermissionPayload {
  userId: number;
  userName?: string | null;
  warehouseId: number;
  warehouseName?: string | null;
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
  isActive: boolean;
}
