export interface AuditLog {
  id: number;
  companyId: number;
  companyName?: string | null;
  userId: number | null;
  userName?: string | null;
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
  companyName?: string | null;
  userId: number | null;
  userName?: string | null;
  entityType: string;
  entityId: number;
  action: string;
  oldDataJson: string | null;
  newDataJson: string | null;
  isActive: boolean;
}
