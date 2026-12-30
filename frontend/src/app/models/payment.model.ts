export type PaymentPartyType = 'customer' | 'supplier';
export type PaymentType = 'receipt' | 'payout' | 'advance';

export interface Payment {
  id: number;
  companyId: number;
  companyName?: string | null;
  partyType: PaymentPartyType;
  partyId: number;
  partyName?: string | null;
  paymentType: PaymentType;
  amount: string;
  paymentMode: string;
  paymentDate: string;
  paymentDateDisplay: string;
  referenceNo: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavePaymentPayload {
  companyId: number;
  companyName?: string | null;
  partyType: PaymentPartyType;
  partyId: number;
  partyName?: string | null;
  paymentType: PaymentType;
  amount: number;
  paymentMode: string;
  paymentDate: string;
  referenceNo: string;
  isActive: boolean;
}
