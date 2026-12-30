export interface DocumentSequence {
  id: number;
  companyId: number;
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
  docType: string;
  prefix: string;
  nextNumber: number;
  fyCode: string;
  isActive: boolean;
}
