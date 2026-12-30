export type PaymentPartyType = 'customer' | 'supplier';
export type PaymentType = 'receipt' | 'payout' | 'advance';

export interface Payment {
  id: number;
  companyId: number;
  partyType: PaymentPartyType;
  partyId: number;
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
  partyType: PaymentPartyType;
  partyId: number;
  paymentType: PaymentType;
  amount: number;
  paymentMode: string;
  paymentDate: string;
  referenceNo: string;
  isActive: boolean;
}
