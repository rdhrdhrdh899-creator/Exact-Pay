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
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  MerchantConfig,
  PaymentPurpose,
  PaymentRequestRecord,
  PaymentStatus,
  UtrStatusRecord,
} from '../types';

export const DEFAULT_MERCHANT_CONFIG: MerchantConfig = {
  upiId: 'hellodinesh@nyes',
  payeeName: 'Dinesh (Exact Pay)',
  proPriceInr: 49,
};

// Regex patterns synchronized verbatim with firebase-blueprint.json & firestore.rules
export const UTR_REGEX = /^[0-9]{12}$/;
export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
export const REQUEST_CODE_REGEX = /^EP-[A-Z0-9]{6,10}$/;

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
        upiId: typeof data.upiId === 'string' && UPI_ID_REGEX.test(data.upiId) ? data.upiId : DEFAULT_MERCHANT_CONFIG.upiId,
        payeeName: typeof data.payeeName === 'string' && data.payeeName.length >= 2 ? data.payeeName : DEFAULT_MERCHANT_CONFIG.payeeName,
        proPriceInr: typeof data.proPriceInr === 'number' && data.proPriceInr >= 1 ? data.proPriceInr : DEFAULT_MERCHANT_CONFIG.proPriceInr,
        updatedAt: data.updatedAt,
      };
    }
    return DEFAULT_MERCHANT_CONFIG;
  } catch (error) {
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
  if (purpose === 'support' && amount < 10) {
    throw new Error('Minimum support amount is ₹10.');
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      // Double-check if another submission raced on the same UTR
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

export async function checkUtrStatus(rawUtr: string): Promise<UtrStatusRecord | null> {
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
    limit(150)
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
