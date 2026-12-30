export type VehicleLogType = 'maintenance' | 'fuel' | 'trip';

export interface VehicleLog {
  id: number;
  vehicleId: number;
  vehicleRegNumber?: string;
  vehicleModel?: string;
  serviceRequestId: number | null;
  serviceRequestTicketNo?: string;
  logType: VehicleLogType;
  cost: string | number;
  logDate: string;
  logDateDisplay?: string;
  notes: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveVehicleLogPayload {
  vehicleId: number;
  serviceRequestId?: number | null;
  logType: VehicleLogType;
  cost: number;
  logDate: string;
  notes?: string | null;
  isActive?: boolean;
}
