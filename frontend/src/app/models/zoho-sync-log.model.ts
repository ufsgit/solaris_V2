export type ZohoSyncStatus = 'PENDING' | 'IN_PROGRESS' | 'SYNCED' | 'FAILED';

export interface ZohoSyncLog {
  id: number;
  companyId: number;
  companyName?: string;
  entityType: string;
  localId: number;
  zohoId: string | null;
  syncStatus: ZohoSyncStatus;
  lastSyncedAt: string | null;
  lastSyncedAtDisplay?: string;
  errorMessage: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveZohoSyncLogPayload {
  companyId: number;
  entityType: string;
  localId: number;
  zohoId?: string | null;
  syncStatus?: ZohoSyncStatus;
  lastSyncedAt?: string | null;
  errorMessage?: string | null;
  isActive?: boolean;
}
