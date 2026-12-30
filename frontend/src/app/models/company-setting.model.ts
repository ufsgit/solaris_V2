export interface CompanySetting {
  id: number;
  companyId: number;
  gstNumber: string;
  stateCode: string;
  fyStartMonth: number | null;
  fyEndMonth: number | null;
  currency: string;
  logoUrl: string;
  isActive: boolean;
}

export interface SaveCompanySettingPayload {
  companyId: number;
  gstNumber: string;
  stateCode: string;
  fyStartMonth: number | null;
  fyEndMonth: number | null;
  currency: string;
  logoUrl: string;
  isActive: boolean;
}
