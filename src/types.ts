export type TabType = 'upi' | 'bank';

export interface PaymentData {
  upiId: string;
  payeeName: string;
  amount: string;
  note: string;
  accountNo?: string;
  ifsc?: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  iconName: string;
}

export interface QRTheme {
  id: string;
  name: string;
  bgGradient: string;
  textColor: string;
  qrColor: string;
  primaryColor: string;
  isPro?: boolean;
}

export type PaymentPurpose = 'pro' | 'support';

export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface MerchantConfig {
  upiId: string;
  payeeName: string;
  proPriceInr: number;
  updatedAt?: unknown;
}

export interface UtrStatusRecord {
  utr: string;
  requestCode: string;
  purpose: PaymentPurpose;
  amount: number;
  status: PaymentStatus;
  rejectionReason: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRequestRecord extends UtrStatusRecord {
  payerName: string;
  contact: string;
  upiIdPaidTo: string;
  reviewedBy: string;
}
