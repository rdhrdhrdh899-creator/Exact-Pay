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

export type PayUPurpose = 'pro' | 'support';

export interface PayUConfig {
  configured: boolean;
  mode: 'test' | 'live';
  proPriceInr: number;
  minSupportInr: number;
  maxSupportInr: number;
}

export interface PayUReceipt {
  txnid: string;
  purpose: PayUPurpose;
  amount: string;
  productinfo: string;
  firstname: string;
  status: 'pending' | 'success' | 'failure' | 'tampered';
  verified: boolean;
  mihpayid?: string;
  mode?: string;
  bankRefNum?: string;
  errorMessage?: string;
  completedAt?: number;
  proToken?: string;
}
