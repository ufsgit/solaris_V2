export interface AuditLog {
  id: number;
  companyId: number;
  userId: number | null;
  entityType: string;
  entityId: number;
  action: string;
  oldDataJson: unknown;
  newDataJson: unknown;
  isActive: boolean;
  createdAt?: string;
  createdDate?: string;
  updatedAt?: string;
}

export interface SaveAuditLogPayload {
  companyId: number;
  userId: number | null;
  entityType: string;
  entityId: number;
  action: string;
  oldDataJson: string | null;
  newDataJson: string | null;
  isActive: boolean;
}
