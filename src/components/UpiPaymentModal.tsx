import { FormEvent, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Crown,
  ShieldCheck,
  Check,
  Copy,
  Loader2,
  AlertCircle,
  Sparkles,
  Image as ImageIcon,
  Printer,
  Palette,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Download,
} from 'lucide-react';
import { MerchantConfig, SiteConfig, UtrStatusRecord } from '../types';
import {
  buildMerchantUpiUri,
  checkUtrStatus,
  formatFirestoreTimestamp,
  submitUtrPaymentRequest,
  subscribeUtrStatus,
  UTR_REGEX,
} from '../services/paymentService';
import { downloadStyledQR } from '../utils';

export type ModalTab = 'pro' | 'status';

interface UpiPaymentModalProps {
  isOpen: boolean;
  initialTab: ModalTab;
  isPro: boolean;
  merchantConfig: MerchantConfig;
  siteConfig: SiteConfig;
  trackedUtr: string;
  onClose: () => void;
  onUtrTracked: (utr: string) => void;
  onProApproved: (record: UtrStatusRecord) => void;
}

export default function UpiPaymentModal({
  isOpen,
  initialTab,
  isPro,
  merchantConfig,
  siteConfig,
  trackedUtr,
  onClose,
  onUtrTracked,
  onProApproved,
}: UpiPaymentModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [upiCopied, setUpiCopied] = useState(false);
  const [savingQr, setSavingQr] = useState(false);

  // Payment submission form fields (NO screenshot upload — UTR only)
  const [payerName, setPayerName] = useState('');
  const [contact, setContact] = useState('');
  const [utrInput, setUtrInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Status check / live tracker state
  const [lookupUtr, setLookupUtr] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [liveRecord, setLiveRecord] = useState<UtrStatusRecord | null>(null);
  const [watchingUtr, setWatchingUtr] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setFormError(null);
      setStatusError(null);
      if (trackedUtr && UTR_REGEX.test(trackedUtr)) {
        setLookupUtr(trackedUtr);
        setWatchingUtr(trackedUtr);
      }
    }
  }, [isOpen, initialTab, trackedUtr]);

  // Prevent background page scroll when modal is open on mobile
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, submitting, onClose]);

  const activeAmount = merchantConfig.proPriceInr;
  const upiNote = siteConfig.proPaymentNote.trim() || 'Exact Pay Pro Unlock';
  const proQrThemeId = siteConfig.proQrThemeId || 'emerald';
  const showStrikePrice = siteConfig.originalProPriceInr > activeAmount;
  const upiUri =
    activeAmount >= 1
      ? buildMerchantUpiUri(merchantConfig, activeAmount, upiNote)
      : '';

  // Dynamically generate UPI QR code for hellodinesh@nyes with exact amount
  useEffect(() => {
    if (!isOpen || activeTab === 'status' || !upiUri) {
      setQrDataUrl('');
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, upiUri]);

  // Live Firestore listener on the active UTR so Pro unlocks instantly when Admin clicks Approve
  useEffect(() => {
    if (!isOpen || !watchingUtr || !UTR_REGEX.test(watchingUtr)) return;

    const unsubscribe = subscribeUtrStatus(
      watchingUtr,
      (record) => {
        setLiveRecord(record);
        if (record && record.status === 'approved' && record.purpose === 'pro') {
          onProApproved(record);
        }
      },
      () => {
        setStatusError('Could not sync status right now. Please try clicking Refresh.');
      }
    );

    return unsubscribe;
  }, [isOpen, watchingUtr, onProApproved]);

  if (!isOpen) return null;

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(merchantConfig.upiId);
      setUpiCopied(true);
      setTimeout(() => setUpiCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadProQr = async () => {
    if (!qrDataUrl || savingQr) return;
    setSavingQr(true);
    try {
      await downloadStyledQR(
        'upi',
        {
          upiId: merchantConfig.upiId.trim(),
          payeeName: merchantConfig.payeeName.trim() || 'Exact Pay',
          amount: activeAmount > 0 ? activeAmount.toFixed(2) : '',
          note: upiNote,
        },
        proQrThemeId
      );
    } catch (err) {
      console.error('Branded QR download failed', err);
    } finally {
      setSavingQr(false);
    }
  };

  const handleSubmitUtr = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanUtr = utrInput.replace(/\D/g, '');
    if (payerName.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (contact.trim().length < 5) {
      setFormError('Please enter a valid email address or 10-digit mobile number.');
      return;
    }
    if (!UTR_REGEX.test(cleanUtr)) {
      setFormError('Please enter the exact 12-digit UTR / UPI Reference Number.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitUtrPaymentRequest({
        utr: cleanUtr,
        payerName: payerName.trim(),
        contact: contact.trim(),
        purpose: 'pro',
        amount: activeAmount,
        upiIdPaidTo: merchantConfig.upiId,
      });

      onUtrTracked(created.utr);
      setLiveRecord(created);
      setLookupUtr(created.utr);
      setWatchingUtr(created.utr);
      setUtrInput('');
      setActiveTab('status');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not submit payment request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualStatusLookup = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setStatusError(null);

    const cleanUtr = lookupUtr.replace(/\D/g, '');
    if (!UTR_REGEX.test(cleanUtr)) {
      setStatusError('Please enter a valid 12-digit UTR number.');
      return;
    }

    setCheckingStatus(true);
    try {
      const record = await checkUtrStatus(cleanUtr);
      if (!record) {
        setLiveRecord(null);
        setWatchingUtr('');
        setStatusError('No payment request found for this 12-digit UTR number.');
        return;
      }
      setLiveRecord(record);
      setWatchingUtr(record.utr);
      onUtrTracked(record.utr);
      if (record.status === 'approved' && record.purpose === 'pro') {
        onProApproved(record);
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Unable to check status. Please try again.'
      );
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/65 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-payment-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-lg max-h-[92dvh] sm:max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Pinned Header & 2-Way Tab Switcher */}
        <div className="shrink-0 relative p-4 sm:p-6 pb-3.5 sm:pb-4 pr-12 bg-gradient-to-b from-emerald-50/70 to-transparent dark:from-emerald-950/25 dark:to-transparent border-b border-slate-100 dark:border-slate-800/80">
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close payment modal"
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-10 p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex flex-wrap p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 mb-3 gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('pro');
                setFormError(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'pro'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Unlock Pro</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('status');
                setStatusError(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'status'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Restore Pro / Check UTR</span>
            </button>
          </div>

          {activeTab === 'pro' && (
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="upi-payment-modal-title"
                  className="text-lg sm:text-xl font-display font-extrabold text-slate-900 dark:text-white"
                >
                  Exact Pay Pro
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold">
                  {showStrikePrice && (
                    <span className="line-through opacity-65 font-semibold">
                      ₹{siteConfig.originalProPriceInr}
                    </span>
                  )}
                  <span>₹{merchantConfig.proPriceInr} One-Time UPI</span>
                </span>
                {siteConfig.discountBadgeText.trim() && (
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-[10px] font-extrabold uppercase tracking-wide">
                    {siteConfig.discountBadgeText.trim()}
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5 sm:grid sm:grid-cols-3 sm:gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-800/60 px-2.5 py-1 sm:py-1.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <Palette className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  <span>4 Pro Themes</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-800/60 px-2.5 py-1 sm:py-1.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                  <span>Shop Logo in QR</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-800/60 px-2.5 py-1 sm:py-1.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <Printer className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
                  <span>2x HD No Watermark</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'status' && (
            <div>
              <h2
                id="upi-payment-modal-title"
                className="text-lg sm:text-xl font-display font-extrabold text-slate-900 dark:text-white"
              >
                Check Payment Status / Restore Pro
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter your 12-digit UTR number to check live admin approval status and unlock Pro instantly.
              </p>
            </div>
          )}
        </div>

        {/* SCROLLABLE BODY CONTENT */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
        {activeTab === 'status' ? (
          <div className="p-5 sm:p-6 space-y-4">
            <form onSubmit={handleManualStatusLookup} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={lookupUtr}
                onChange={(e) => {
                  setLookupUtr(e.target.value.replace(/\D/g, '').slice(0, 12));
                  setStatusError(null);
                }}
                placeholder="Enter 12-digit UTR number"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-mono font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                disabled={checkingStatus || lookupUtr.length !== 12}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkingStatus ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Check</span>
              </button>
            </form>

            {statusError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{statusError}</span>
              </div>
            )}

            {liveRecord ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {liveRecord.status === 'approved' && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    )}
                    {liveRecord.status === 'pending' && (
                      <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
                    )}
                    {liveRecord.status === 'rejected' && (
                      <XCircle className="w-5 h-5 text-red-500" />
                    )}
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {liveRecord.status === 'approved'
                          ? liveRecord.purpose === 'pro'
                            ? 'Approved — Pro Unlocked!'
                            : 'Approved — Thank You!'
                          : liveRecord.status === 'pending'
                          ? 'Pending Admin Verification'
                          : 'Request Rejected'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {liveRecord.status === 'pending'
                          ? 'Live sync active — this screen updates automatically once Admin approves.'
                          : formatFirestoreTimestamp(liveRecord.updatedAt || liveRecord.createdAt)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleManualStatusLookup()}
                    title="Refresh status"
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Request ID
                    </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                      {liveRecord.requestCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      12-Digit UTR
                    </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                      {liveRecord.utr}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Type
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-100 uppercase">
                      {liveRecord.purpose === 'pro' ? 'Exact Pay Pro' : 'Support Tip'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Amount
                    </span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                      ₹{Number(liveRecord.amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {liveRecord.status === 'rejected' && liveRecord.rejectionReason && (
                  <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400">
                    <strong className="font-bold">Admin Note: </strong>
                    {liveRecord.rejectionReason}
                  </div>
                )}

                {liveRecord.status === 'approved' && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold cursor-pointer shadow-md shadow-emerald-500/20"
                  >
                    {liveRecord.purpose === 'pro'
                      ? 'Start Using Pro Features →'
                      : 'Done'}
                  </button>
                )}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                Enter the 12-digit UTR number from your UPI app to track verification or restore Pro access on any browser.
              </div>
            )}
          </div>
        ) : activeTab === 'pro' && isPro ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Check className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Exact Pay Pro is Active!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                All Pro themes, custom business logo embedding, and 2x HD watermark-free downloads are unlocked.
              </p>
              {trackedUtr && (
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-2">
                  Active UTR: <span className="font-bold text-slate-700 dark:text-slate-200">{trackedUtr}</span>
                </p>
              )}
            </div>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Continue Creating
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('status')}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                View UTR Status
              </button>
            </div>
          </div>
        ) : (
          /* STEP 1: DYNAMIC QR + STEP 2: UTR FORM (NO SCREENSHOT) */
          <div className="p-5 sm:p-6 pt-4 space-y-4">
            {/* Step 1: Scan Dynamic UPI QR */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-36 h-36 rounded-2xl bg-white p-2.5 shadow-md border border-slate-200 flex items-center justify-center flex-shrink-0">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`Scan UPI QR to pay ₹${activeAmount} to ${merchantConfig.upiId}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-[11px] text-slate-400 text-center px-2">
                    Enter valid amount (₹10+)
                  </div>
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider">
                  Step 1 • Scan & Pay ₹{activeAmount.toLocaleString('en-IN')}
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Pay using GPay, PhonePe, Paytm, or BHIM
                </p>

                {/* Copyable Merchant UPI ID */}
                <div className="flex items-center justify-center sm:justify-start gap-1.5">
                  <code className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-800 dark:text-emerald-300 truncate">
                    {merchantConfig.upiId}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUpiId}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors cursor-pointer"
                    title="Copy UPI ID"
                  >
                    {upiCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
                  {qrDataUrl && (
                    <button
                      type="button"
                      onClick={handleDownloadProQr}
                      disabled={savingQr}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {savingQr ? (
                        <Loader2 className="w-3.5 h-3.5 text-emerald-500 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-emerald-500" />
                      )}
                      <span>{savingQr ? 'Saving...' : 'Save QR'}</span>
                    </button>
                  )}

                  {upiUri && (
                    <a
                      href={upiUri}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-[11px] font-bold text-white transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open UPI App</span>
                    </a>
                  )}
                </div>

                {siteConfig.proInstructions.trim() && (
                  <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                    {siteConfig.proInstructions}
                  </p>
                )}
              </div>
            </div>

            {/* Step 2: Enter UTR Form */}
            <form onSubmit={handleSubmitUtr} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Step 2 • Enter Payment Details & 12-Digit UTR
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('status')}
                  className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Already paid?
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="utr-payer-name"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
                  >
                    Your Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="utr-payer-name"
                    type="text"
                    required
                    maxLength={80}
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="e.g. Amit Verma"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="utr-contact"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
                  >
                    Email or Mobile <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="utr-contact"
                    type="text"
                    required
                    maxLength={100}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Email or 10-digit phone"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="utr-number-input"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    12-Digit UTR / UPI Ref No. <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      utrInput.length === 12
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {utrInput.length}/12 digits
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="utr-number-input"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={12}
                    value={utrInput}
                    onChange={(e) => {
                      setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12));
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. 425618902341"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold tracking-wider text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                  {utrInput.length === 12 && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Copy the 12-digit UTR / Ref ID from your UPI payment receipt. No screenshot needed.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || utrInput.length !== 12 || activeAmount < 1}
                className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/25"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting UTR...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      Submit UTR for ₹{activeAmount.toLocaleString('en-IN')} Pro Approval
                    </span>
                  </>
                )}
              </button>

              <div className="pt-1 pb-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 text-center">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Direct UPI • Verified manually by Admin • Instant live unlock upon approval</span>
              </div>
            </form>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
