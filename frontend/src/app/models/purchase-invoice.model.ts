export type PurchaseInvoiceStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';

export interface PurchaseInvoice {
  id: number;
  companyId: number;
  companyName?: string | null;
  supplierId: number;
  supplierName?: string | null;
  grnId: number | null;
  invoiceNo: string;
  invoiceDate: string;
  invoiceDateDisplay: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  status: PurchaseInvoiceStatus | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavePurchaseInvoicePayload {
  companyId: number;
  companyName?: string | null;
  supplierId: number;
  supplierName?: string | null;
  grnId: number | null;
  invoiceNo: string;
  invoiceDate: string;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: string;
}
