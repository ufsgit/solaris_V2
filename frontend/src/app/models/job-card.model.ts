export type JobCardStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface JobCard {
  id: number;
  serviceRequestId: number;
  serviceRequestTicketNo?: string;
  jobCardNo: string;
  technicianId: number;
  technicianName?: string;
  startedAt: string | null;
  startedAtDisplay?: string;
  completedAt: string | null;
  completedAtDisplay?: string;
  labourCharges: number;
  customerSignatureUrl: string | null;
  feedback: string | null;
  status: JobCardStatus;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveJobCardPayload {
  serviceRequestId: number;
  jobCardNo: string;
  technicianId: number;
  startedAt?: string | null;
  completedAt?: string | null;
  labourCharges?: number;
  customerSignatureUrl?: string | null;
  feedback?: string | null;
  status?: JobCardStatus;
  isActive?: boolean;
}
