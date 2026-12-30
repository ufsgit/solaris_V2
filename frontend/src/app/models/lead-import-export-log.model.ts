export type LeadImportExportType = 'import' | 'export';

export interface LeadImportExportLog {
  id: number;
  companyId: number;
  type: LeadImportExportType;
  fileUrl: string;
  totalRows: number;
  duplicateCount: number;
  status: string;
  createdBy: number;
  createdAt?: string;
  createdDate?: string;
  isActive: boolean;
}

export interface SaveLeadImportExportLogPayload {
  companyId: number;
  type: LeadImportExportType;
  fileUrl: string;
  totalRows: number;
  duplicateCount: number;
  status: string;
  createdBy?: number | null;
  isActive: boolean;
}
