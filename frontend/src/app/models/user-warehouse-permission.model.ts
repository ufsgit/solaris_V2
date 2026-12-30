export interface UserWarehousePermission {
  id: number;
  userId: number;
  warehouseId: number;
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveUserWarehousePermissionPayload {
  userId: number;
  warehouseId: number;
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
  isActive: boolean;
}
