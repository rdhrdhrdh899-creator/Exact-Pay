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

export type PaymentPurpose = 'pro';

export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface MerchantConfig {
  upiId: string;
  payeeName: string;
  proPriceInr: number;
  updatedAt?: unknown;
}

export type BannerTone = 'emerald' | 'amber' | 'rose' | 'slate';
export type BannerCtaAction = 'none' | 'pro' | 'generator' | 'url';

export interface SiteConfig {
  // 1. Top Offer / Notice Banner
  bannerEnabled: boolean;
  bannerText: string;
  bannerTone: BannerTone;
  bannerCtaText: string;
  bannerCtaAction: BannerCtaAction;
  bannerCtaUrl: string;
  // 2. Discount & Strike-Through Price
  originalProPriceInr: number;
  discountBadgeText: string;
  // 4. Pro Payment Card Settings
  proQrThemeId: string;
  proPaymentNote: string;
  proInstructions: string;
  // 6. Footer, Social Link & Support Contact
  footerDescription: string;
  githubUrl: string;
  supportEmail: string;
  copyrightBrand: string;
  footerBadgeText: string;
  // 8. Tab & Theme Access Control
  bankTabEnabled: boolean;
  defaultQrThemeId: string;
  proLockedThemeIds: string[];
  // 12. Site Maintenance Mode
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  // 15. Live SEO Meta Control
  seoTitle: string;
  seoDescription: string;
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
  adminNote?: string;
}
