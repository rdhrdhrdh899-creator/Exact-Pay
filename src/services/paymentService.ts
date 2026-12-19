import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isFirestoreOfflineError } from '../utils';
import {
  BannerCtaAction,
  BannerTone,
  MerchantConfig,
  PaymentPurpose,
  PaymentRequestRecord,
  PaymentStatus,
  SiteConfig,
  UtrStatusRecord,
} from '../types';

export const DEFAULT_MERCHANT_CONFIG: MerchantConfig = {
  upiId: 'hellodinesh@nyes',
  payeeName: 'Dinesh (Exact Pay)',
  proPriceInr: 49,
};

export const VALID_QR_THEME_IDS = [
  'emerald',
  'blue',
  'rose',
  'amber',
  'dark',
  'minimal',
  'gold-luxe',
  'midnight-royal',
  'emerald-carbon',
  'crimson-velvet',
] as const;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  bannerEnabled: false,
  bannerText: 'Launch Offer: Lifetime Exact Pay Pro features available via instant UPI.',
  bannerTone: 'emerald',
  bannerCtaText: 'Unlock Pro →',
  bannerCtaAction: 'pro',
  bannerCtaUrl: '',
  originalProPriceInr: 0,
  discountBadgeText: '',
  proQrThemeId: 'emerald',
  proPaymentNote: 'Exact Pay Pro Unlock',
  proInstructions:
    'Agar app security error dikhaye, toh upar se UPI ID copy karke ya Save QR karke gallery se scan karein.',
  footerDescription:
    'Free, fast, and secure client-side UPI QR code and payment link generator. Powering merchants, creators, and freelancers with custom offline-first pay templates.',
  githubUrl: 'https://github.com/rdhrdhrdh899-creator',
  supportEmail: 'rdhrdhrdh89.9@gmail.com',
  copyrightBrand: 'Exact Pay',
  footerBadgeText: 'Built for India UPI Payments',
  bankTabEnabled: true,
  defaultQrThemeId: 'emerald',
  proLockedThemeIds: ['gold-luxe', 'midnight-royal', 'emerald-carbon', 'crimson-velvet'],
  maintenanceMode: false,
  maintenanceTitle: 'Scheduled Maintenance in Progress',
  maintenanceMessage:
    'We are upgrading Exact Pay right now to serve you better. Please check back in a few minutes.',
  seoTitle: 'Exact Pay — Free UPI QR Code & Payment Link Generator',
  seoDescription:
    'Create free, scannable UPI QR codes and shareable payment links in seconds. Works with GPay, PhonePe, Paytm & BHIM — 100% private and browser-based.',
};

// Regex patterns synchronized verbatim with firebase-blueprint.json & firestore.rules
export const UTR_REGEX = /^[0-9]{12}$/;
export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
export const REQUEST_CODE_REGEX = /^EP-[A-Z0-9]{6,10}$/;

function isSafeHttpUrl(raw: string): boolean {
  if (!raw) return true;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidThemeId(id: unknown): id is string {
  return typeof id === 'string' && (VALID_QR_THEME_IDS as readonly string[]).includes(id);
}

function generateRequestCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 6; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `EP-${suffix}`;
}

export function generateManualPassUtr(): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let digits = '99'; // Distinct prefix for admin-issued Pro passes
  for (let i = 0; i < 10; i++) {
    digits += String(bytes[i] % 10);
  }
  return digits;
}

export function buildMerchantUpiUri(
  config: MerchantConfig,
  amount: number,
  note: string
): string {
  const pa = config.upiId.trim();
  const pn = encodeURIComponent(config.payeeName.trim() || 'Exact Pay');
  const am = amount.toFixed(2);
  const tn = encodeURIComponent(note.trim().slice(0, 60));
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&tn=${tn}&cu=INR`;
}

export function formatFirestoreTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  if (value instanceof Timestamp) {
    return value.toDate().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const secs = Number((value as { seconds: number }).seconds);
    if (Number.isFinite(secs)) {
      return new Date(secs * 1000).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }
  return 'Just now';
}

export async function fetchMerchantConfig(): Promise<MerchantConfig> {
  const path = 'config/merchant';
  try {
    const snap = await getDoc(doc(db, 'config', 'merchant'));
    if (snap.exists()) {
      const data = snap.data();
      return {
        upiId:
          typeof data.upiId === 'string' && UPI_ID_REGEX.test(data.upiId)
            ? data.upiId
            : DEFAULT_MERCHANT_CONFIG.upiId,
        payeeName:
          typeof data.payeeName === 'string' && data.payeeName.length >= 2
            ? data.payeeName
            : DEFAULT_MERCHANT_CONFIG.payeeName,
        proPriceInr:
          typeof data.proPriceInr === 'number' && data.proPriceInr >= 1
            ? data.proPriceInr
            : DEFAULT_MERCHANT_CONFIG.proPriceInr,
        updatedAt: data.updatedAt,
      };
    }
    return DEFAULT_MERCHANT_CONFIG;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return DEFAULT_MERCHANT_CONFIG;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMerchantConfig(config: {
  upiId: string;
  payeeName: string;
  proPriceInr: number;
}): Promise<void> {
  const upiId = config.upiId.trim();
  const payeeName = config.payeeName.trim().slice(0, 80);
  const proPriceInr = Math.round(Number(config.proPriceInr));

  if (!UPI_ID_REGEX.test(upiId) || upiId.length < 5 || upiId.length > 80) {
    throw new Error('Please enter a valid UPI ID (e.g. hellodinesh@nyes).');
  }
  if (payeeName.length < 2) {
    throw new Error('Payee name must be at least 2 characters.');
  }
  if (!Number.isFinite(proPriceInr) || proPriceInr < 1 || proPriceInr > 10000) {
    throw new Error('Pro price must be between ₹1 and ₹10,000.');
  }

  const path = 'config/merchant';
  try {
    await setDoc(doc(db, 'config', 'merchant'), {
      upiId,
      payeeName,
      proPriceInr,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function normalizeSiteConfig(data: Record<string, unknown>): SiteConfig {
  const validTones: BannerTone[] = ['emerald', 'amber', 'rose', 'slate'];
  const validActions: BannerCtaAction[] = ['none', 'pro', 'generator', 'url'];

  const lockedList = Array.isArray(data.proLockedThemeIds)
    ? data.proLockedThemeIds.filter((id): id is string => isValidThemeId(id)).slice(0, 10)
    : DEFAULT_SITE_CONFIG.proLockedThemeIds;

  return {
    bannerEnabled:
      typeof data.bannerEnabled === 'boolean'
        ? data.bannerEnabled
        : DEFAULT_SITE_CONFIG.bannerEnabled,
    bannerText:
      typeof data.bannerText === 'string'
        ? data.bannerText.slice(0, 160)
        : DEFAULT_SITE_CONFIG.bannerText,
    bannerTone: validTones.includes(data.bannerTone as BannerTone)
      ? (data.bannerTone as BannerTone)
      : DEFAULT_SITE_CONFIG.bannerTone,
    bannerCtaText:
      typeof data.bannerCtaText === 'string'
        ? data.bannerCtaText.slice(0, 40)
        : DEFAULT_SITE_CONFIG.bannerCtaText,
    bannerCtaAction: validActions.includes(data.bannerCtaAction as BannerCtaAction)
      ? (data.bannerCtaAction as BannerCtaAction)
      : DEFAULT_SITE_CONFIG.bannerCtaAction,
    bannerCtaUrl:
      typeof data.bannerCtaUrl === 'string' && isSafeHttpUrl(data.bannerCtaUrl)
        ? data.bannerCtaUrl.slice(0, 200)
        : DEFAULT_SITE_CONFIG.bannerCtaUrl,
    originalProPriceInr:
      typeof data.originalProPriceInr === 'number' &&
      Number.isFinite(data.originalProPriceInr) &&
      data.originalProPriceInr >= 0 &&
      data.originalProPriceInr <= 50000
        ? Math.round(data.originalProPriceInr)
        : DEFAULT_SITE_CONFIG.originalProPriceInr,
    discountBadgeText:
      typeof data.discountBadgeText === 'string'
        ? data.discountBadgeText.slice(0, 40)
        : DEFAULT_SITE_CONFIG.discountBadgeText,
    proQrThemeId: isValidThemeId(data.proQrThemeId)
      ? data.proQrThemeId
      : DEFAULT_SITE_CONFIG.proQrThemeId,
    proPaymentNote:
      typeof data.proPaymentNote === 'string' && data.proPaymentNote.trim().length >= 2
        ? data.proPaymentNote.trim().slice(0, 60)
        : DEFAULT_SITE_CONFIG.proPaymentNote,
    proInstructions:
      typeof data.proInstructions === 'string'
        ? data.proInstructions.slice(0, 200)
        : DEFAULT_SITE_CONFIG.proInstructions,
    footerDescription:
      typeof data.footerDescription === 'string' && data.footerDescription.trim().length >= 10
        ? data.footerDescription.trim().slice(0, 300)
        : DEFAULT_SITE_CONFIG.footerDescription,
    githubUrl:
      typeof data.githubUrl === 'string' && isSafeHttpUrl(data.githubUrl)
        ? data.githubUrl.slice(0, 200)
        : DEFAULT_SITE_CONFIG.githubUrl,
    supportEmail:
      typeof data.supportEmail === 'string' && data.supportEmail.trim().length >= 5
        ? data.supportEmail.trim().slice(0, 100)
        : DEFAULT_SITE_CONFIG.supportEmail,
    copyrightBrand:
      typeof data.copyrightBrand === 'string' && data.copyrightBrand.trim().length >= 2
        ? data.copyrightBrand.trim().slice(0, 60)
        : DEFAULT_SITE_CONFIG.copyrightBrand,
    footerBadgeText:
      typeof data.footerBadgeText === 'string'
        ? data.footerBadgeText.slice(0, 60)
        : DEFAULT_SITE_CONFIG.footerBadgeText,
    bankTabEnabled:
      typeof data.bankTabEnabled === 'boolean'
        ? data.bankTabEnabled
        : DEFAULT_SITE_CONFIG.bankTabEnabled,
    defaultQrThemeId: isValidThemeId(data.defaultQrThemeId)
      ? data.defaultQrThemeId
      : DEFAULT_SITE_CONFIG.defaultQrThemeId,
    proLockedThemeIds: lockedList,
    maintenanceMode:
      typeof data.maintenanceMode === 'boolean'
        ? data.maintenanceMode
        : DEFAULT_SITE_CONFIG.maintenanceMode,
    maintenanceTitle:
      typeof data.maintenanceTitle === 'string'
        ? data.maintenanceTitle.slice(0, 100)
        : DEFAULT_SITE_CONFIG.maintenanceTitle,
    maintenanceMessage:
      typeof data.maintenanceMessage === 'string'
        ? data.maintenanceMessage.slice(0, 300)
        : DEFAULT_SITE_CONFIG.maintenanceMessage,
    seoTitle:
      typeof data.seoTitle === 'string' && data.seoTitle.trim().length >= 2
        ? data.seoTitle.trim().slice(0, 70)
        : DEFAULT_SITE_CONFIG.seoTitle,
    seoDescription:
      typeof data.seoDescription === 'string' && data.seoDescription.trim().length >= 10
        ? data.seoDescription.trim().slice(0, 160)
        : DEFAULT_SITE_CONFIG.seoDescription,
    updatedAt: data.updatedAt,
  };
}

export async function fetchSiteConfig(): Promise<SiteConfig> {
  const path = 'config/site';
  try {
    const snap = await getDoc(doc(db, 'config', 'site'));
    if (snap.exists()) {
      return normalizeSiteConfig(snap.data() as Record<string, unknown>);
    }
    return DEFAULT_SITE_CONFIG;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return DEFAULT_SITE_CONFIG;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteConfig(input: SiteConfig): Promise<SiteConfig> {
  const bannerText = input.bannerText.trim().slice(0, 160);
  const bannerCtaText = input.bannerCtaText.trim().slice(0, 40);
  const bannerCtaUrl = input.bannerCtaUrl.trim().slice(0, 200);
  const originalProPriceInr = Math.round(Number(input.originalProPriceInr) || 0);
  const discountBadgeText = input.discountBadgeText.trim().slice(0, 40);
  const proPaymentNote = input.proPaymentNote.trim().slice(0, 60);
  const proInstructions = input.proInstructions.trim().slice(0, 200);
  const footerDescription = input.footerDescription.trim().slice(0, 300);
  const githubUrl = input.githubUrl.trim().slice(0, 200);
  const supportEmail = input.supportEmail.trim().slice(0, 100);
  const copyrightBrand = input.copyrightBrand.trim().slice(0, 60);
  const footerBadgeText = input.footerBadgeText.trim().slice(0, 60);
  const maintenanceTitle = input.maintenanceTitle.trim().slice(0, 100);
  const maintenanceMessage = input.maintenanceMessage.trim().slice(0, 300);
  const seoTitle = input.seoTitle.trim().slice(0, 70);
  const seoDescription = input.seoDescription.trim().slice(0, 160);

  if (input.bannerEnabled && bannerText.length < 3) {
    throw new Error('Banner text must be at least 3 characters when banner is enabled.');
  }
  if (input.bannerCtaAction === 'url' && bannerCtaUrl && !isSafeHttpUrl(bannerCtaUrl)) {
    throw new Error('Banner CTA URL must start with https:// or http://');
  }
  if (originalProPriceInr < 0 || originalProPriceInr > 50000) {
    throw new Error('Strike-through price must be between ₹0 and ₹50,000.');
  }
  if (!isValidThemeId(input.proQrThemeId)) {
    throw new Error('Please choose a valid Pro QR theme.');
  }
  if (proPaymentNote.length < 2) {
    throw new Error('Pro payment note must be at least 2 characters.');
  }
  if (footerDescription.length < 10) {
    throw new Error('Footer description must be at least 10 characters.');
  }
  if (githubUrl && !isSafeHttpUrl(githubUrl)) {
    throw new Error('GitHub / Social link must start with https:// or http://');
  }
  if (supportEmail.length < 5 || !supportEmail.includes('@')) {
    throw new Error('Please enter a valid support email address.');
  }
  if (copyrightBrand.length < 2) {
    throw new Error('Copyright brand name must be at least 2 characters.');
  }
  if (!isValidThemeId(input.defaultQrThemeId)) {
    throw new Error('Please choose a valid default generator QR theme.');
  }
  if (input.maintenanceMode && maintenanceTitle.length < 3) {
    throw new Error('Maintenance title must be at least 3 characters.');
  }
  if (seoTitle.length < 2) {
    throw new Error('SEO title must be at least 2 characters.');
  }
  if (seoDescription.length < 10) {
    throw new Error('SEO description must be at least 10 characters.');
  }

  const proLockedThemeIds = Array.from(
    new Set(input.proLockedThemeIds.filter((id) => isValidThemeId(id)))
  ).slice(0, 10);

  const payload = {
    bannerEnabled: Boolean(input.bannerEnabled),
    bannerText,
    bannerTone: input.bannerTone,
    bannerCtaText,
    bannerCtaAction: input.bannerCtaAction,
    bannerCtaUrl,
    originalProPriceInr,
    discountBadgeText,
    proQrThemeId: input.proQrThemeId,
    proPaymentNote,
    proInstructions,
    footerDescription,
    githubUrl,
    supportEmail,
    copyrightBrand,
    footerBadgeText,
    bankTabEnabled: Boolean(input.bankTabEnabled),
    defaultQrThemeId: input.defaultQrThemeId,
    proLockedThemeIds,
    maintenanceMode: Boolean(input.maintenanceMode),
    maintenanceTitle: maintenanceTitle || DEFAULT_SITE_CONFIG.maintenanceTitle,
    maintenanceMessage: maintenanceMessage || DEFAULT_SITE_CONFIG.maintenanceMessage,
    seoTitle,
    seoDescription,
    updatedAt: serverTimestamp(),
  };

  const path = 'config/site';
  try {
    await setDoc(doc(db, 'config', 'site'), payload);
    return {
      ...payload,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SubmitUtrInput {
  utr: string;
  payerName: string;
  contact: string;
  purpose: PaymentPurpose;
  amount: number;
  upiIdPaidTo: string;
}

export async function submitUtrPaymentRequest(
  input: SubmitUtrInput
): Promise<UtrStatusRecord> {
  const utr = input.utr.replace(/\D/g, '');
  const payerName = input.payerName.trim().slice(0, 80);
  const contact = input.contact.trim().slice(0, 100);
  const purpose = input.purpose;
  const amount = Math.round(Number(input.amount) * 100) / 100;
  const upiIdPaidTo = input.upiIdPaidTo.trim().slice(0, 80);

  if (!UTR_REGEX.test(utr)) {
    throw new Error('Please enter a valid 12-digit numeric UTR / UPI Reference number.');
  }
  if (payerName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (contact.length < 5) {
    throw new Error('Please enter a valid email address or 10-digit mobile number.');
  }
  if (!Number.isFinite(amount) || amount < 1 || amount > 50000) {
    throw new Error('Please enter a valid payment amount.');
  }
  if (!UPI_ID_REGEX.test(upiIdPaidTo)) {
    throw new Error('Invalid merchant UPI ID.');
  }

  // Check duplicate UTR first so we show a clear user-friendly message
  const statusRef = doc(db, 'utr_status', utr);
  const existingSnap = await getDoc(statusRef).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `utr_status/${utr}`)
  );

  if (existingSnap.exists()) {
    throw new Error(
      'This 12-digit UTR number has already been submitted. Switch to "Check Status" to view its approval status.'
    );
  }

  const requestCode = generateRequestCode();
  const requestRef = doc(db, 'payment_requests', utr);

  const batch = writeBatch(db);
  batch.set(statusRef, {
    utr,
    requestCode,
    purpose,
    amount,
    status: 'pending' as PaymentStatus,
    rejectionReason: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(requestRef, {
    utr,
    requestCode,
    payerName,
    contact,
    purpose,
    amount,
    upiIdPaidTo,
    status: 'pending' as PaymentStatus,
    rejectionReason: '',
    reviewedBy: '',
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      const raceCheck = await getDoc(statusRef).catch(() => null);
      if (raceCheck?.exists()) {
        throw new Error(
          'This 12-digit UTR number has already been submitted. Switch to "Check Status" to view its status.'
        );
      }
    }
    handleFirestoreError(error, OperationType.CREATE, `payment_requests/${utr}`);
  }

  return {
    utr,
    requestCode,
    purpose,
    amount,
    status: 'pending',
    rejectionReason: '',
  };
}

export async function grantManualProPass(input: {
  payerName: string;
  contact: string;
  utr?: string;
  amount?: number;
  adminEmail: string;
  upiIdPaidTo: string;
  adminNote?: string;
}): Promise<{ utr: string; requestCode: string }> {
  const payerName = input.payerName.trim().slice(0, 80);
  const contact = (input.contact.trim() || input.adminEmail.trim()).slice(0, 100);
  const utr = (input.utr ? input.utr.replace(/\D/g, '') : '') || generateManualPassUtr();
  const amount = Math.max(0, Math.min(50000, Math.round((Number(input.amount) || 0) * 100) / 100));
  const reviewedBy = input.adminEmail.trim().slice(0, 100);
  const upiIdPaidTo = input.upiIdPaidTo.trim().slice(0, 80);
  const adminNote = (input.adminNote || 'Manual Pro pass issued by Admin').trim().slice(0, 300);

  if (payerName.length < 2) {
    throw new Error('Recipient name must be at least 2 characters.');
  }
  if (contact.length < 5) {
    throw new Error('Contact email/phone must be at least 5 characters.');
  }
  if (!UTR_REGEX.test(utr)) {
    throw new Error('Manual Pro Pass UTR must be exactly 12 digits.');
  }
  if (!UPI_ID_REGEX.test(upiIdPaidTo)) {
    throw new Error('Merchant UPI ID is invalid.');
  }

  const statusRef = doc(db, 'utr_status', utr);
  const existingSnap = await getDoc(statusRef).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `utr_status/${utr}`)
  );
  if (existingSnap.exists()) {
    throw new Error(`UTR ${utr} already exists. Please use a different 12-digit pass code.`);
  }

  const requestCode = generateRequestCode();
  const requestRef = doc(db, 'payment_requests', utr);

  const batch = writeBatch(db);
  batch.set(statusRef, {
    utr,
    requestCode,
    purpose: 'pro' as PaymentPurpose,
    amount,
    status: 'approved' as PaymentStatus,
    rejectionReason: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(requestRef, {
    utr,
    requestCode,
    payerName,
    contact,
    purpose: 'pro' as PaymentPurpose,
    amount,
    upiIdPaidTo,
    status: 'approved' as PaymentStatus,
    rejectionReason: '',
    reviewedBy,
    adminNote,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { utr, requestCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payment_requests/${utr}`);
  }
}

export async function checkUtrStatus(
  rawUtr: string,
  options?: { silentOffline?: boolean }
): Promise<UtrStatusRecord | null> {
  const utr = rawUtr.replace(/\D/g, '');
  if (!UTR_REGEX.test(utr)) {
    throw new Error('Please enter a valid 12-digit UTR number.');
  }

  const path = `utr_status/${utr}`;
  try {
    const snap = await getDoc(doc(db, 'utr_status', utr));
    if (!snap.exists()) return null;
    return snap.data() as UtrStatusRecord;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      if (options?.silentOffline) {
        return null;
      }
      throw new Error(
        'Could not reach server while offline. Please check your internet connection and try again.'
      );
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeUtrStatus(
  rawUtr: string,
  onData: (record: UtrStatusRecord | null) => void,
  onError?: (err: Error) => void
): () => void {
  const utr = rawUtr.replace(/\D/g, '');
  if (!UTR_REGEX.test(utr)) {
    return () => {};
  }

  const path = `utr_status/${utr}`;
  return onSnapshot(
    doc(db, 'utr_status', utr),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UtrStatusRecord) : null);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.GET, path);
      }
    }
  );
}

export function subscribeAdminPaymentRequests(
  onData: (records: PaymentRequestRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'payment_requests';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: PaymentRequestRecord[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as PaymentRequestRecord);
      });
      onData(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function reviewPaymentRequest(params: {
  utr: string;
  decision: 'approved' | 'rejected';
  adminEmail: string;
  rejectionReason?: string;
}): Promise<void> {
  const utr = params.utr.replace(/\D/g, '');
  if (!UTR_REGEX.test(utr)) {
    throw new Error('Invalid UTR number.');
  }

  const rejectionReason =
    params.decision === 'rejected'
      ? (params.rejectionReason || 'Payment UTR could not be verified.').trim().slice(0, 200)
      : '';
  const reviewedBy = params.adminEmail.trim().slice(0, 100);

  const batch = writeBatch(db);
  batch.update(doc(db, 'payment_requests', utr), {
    status: params.decision,
    rejectionReason,
    reviewedBy,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'utr_status', utr), {
    status: params.decision,
    rejectionReason,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payment_requests/${utr}`);
  }
}

export async function savePaymentAdminNote(utrRaw: string, note: string): Promise<void> {
  const utr = utrRaw.replace(/\D/g, '');
  if (!UTR_REGEX.test(utr)) {
    throw new Error('Invalid UTR number.');
  }
  const adminNote = note.trim().slice(0, 300);
  try {
    await updateDoc(doc(db, 'payment_requests', utr), {
      adminNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payment_requests/${utr}`);
  }
}

export async function deletePaymentRequest(utrRaw: string): Promise<void> {
  const utr = utrRaw.replace(/\D/g, '');
  if (!UTR_REGEX.test(utr)) {
    throw new Error('Invalid UTR number.');
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'payment_requests', utr));
  batch.delete(doc(db, 'utr_status', utr));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `payment_requests/${utr}`);
  }
}
