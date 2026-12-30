export type ServiceRequestStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export interface ServiceRequest {
  id: number;
  companyId: number;
  customerId: number;
  projectId: number | null;
  ticketNo: string;
  issueDescription: string;
  scheduledDate: string;
  scheduledDateDisplay: string;
  assignedTechId: number | null;
  status: ServiceRequestStatus | string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveServiceRequestPayload {
  companyId: number;
  customerId: number;
  projectId: number | null;
  ticketNo: string;
  issueDescription: string;
  scheduledDate: string;
  assignedTechId: number | null;
  status: string;
  isActive: boolean;
}
