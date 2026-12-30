export interface DocumentSequence {
  id: number;
  companyId: number;
  companyName?: string | null;
  docType: string;
  prefix: string;
  nextNumber: number;
  fyCode: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveDocumentSequencePayload {
  companyId: number;
  companyName?: string | null;
  docType: string;
  prefix: string;
  nextNumber: number;
  fyCode: string;
  isActive: boolean;
}
