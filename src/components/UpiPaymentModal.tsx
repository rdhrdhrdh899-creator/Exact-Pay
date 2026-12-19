import { FormEvent, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Crown,
  Check,
  Copy,
  Loader2,
  AlertCircle,
  Sparkles,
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
  const [showHelpTip, setShowHelpTip] = useState(false);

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

  // Dynamically generate UPI QR code for merchant with exact amount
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
        dark: '#09090b',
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
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-zinc-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-payment-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-lg max-h-[92dvh] sm:max-h-[90vh] flex flex-col bg-white dark:bg-zinc-900 rounded-t-3xl sm:rounded-3xl pop-card overflow-hidden">
        {/* Pinned Header & 2-Way Tab Switcher */}
        <div className="shrink-0 relative p-4 sm:px-6 sm:pt-5 sm:pb-4 pr-14 border-b-2 border-zinc-200 dark:border-zinc-800">
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close payment modal"
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-10 w-9 h-9 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 bg-[#FAF9F5] dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-[#d4ff00] hover:text-zinc-950 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="inline-flex p-1 rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 mb-3 gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('pro');
                setFormError(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'pro'
                  ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent'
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
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'status'
                  ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Check UTR</span>
            </button>
          </div>

          {activeTab === 'pro' && (
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2
                  id="upi-payment-modal-title"
                  className="text-lg sm:text-xl font-display font-extrabold text-zinc-950 dark:text-white"
                >
                  Exact Pay Pro
                </h2>
                <div className="flex items-baseline gap-1.5 text-sm font-extrabold tabular-nums text-violet-600 dark:text-[#d4ff00]">
                  {showStrikePrice && (
                    <span className="line-through text-xs text-zinc-400 font-semibold">
                      ₹{siteConfig.originalProPriceInr}
                    </span>
                  )}
                  <span>₹{merchantConfig.proPriceInr}</span>
                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    · One-time
                  </span>
                </div>
                {siteConfig.discountBadgeText.trim() && (
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-[#d4ff00]">
                    · {siteConfig.discountBadgeText.trim()}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                4 Pro Themes · Shop Logo · 2x HD No Watermark
              </p>
            </div>
          )}

          {activeTab === 'status' && (
            <div>
              <h2
                id="upi-payment-modal-title"
                className="text-lg sm:text-xl font-display font-extrabold text-zinc-950 dark:text-white"
              >
                Check UTR Status
              </h2>
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-1">
                Enter your 12-digit UTR to track approval or restore Pro.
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
                  placeholder="12-digit UTR number"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 text-sm font-mono font-bold text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-violet-600 dark:focus:border-[#d4ff00]"
                />
                <button
                  type="submit"
                  disabled={checkingStatus || lookupUtr.length !== 12}
                  className="pop-btn px-4 py-2.5 rounded-xl bg-[#d4ff00] text-zinc-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-500 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{statusError}</span>
                </div>
              )}

              {liveRecord ? (
                <div className="p-4 rounded-2xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {liveRecord.status === 'approved' && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#d4ff00] shrink-0" />
                      )}
                      {liveRecord.status === 'pending' && (
                        <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      {liveRecord.status === 'rejected' && (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                      <div>
                        <p className="text-sm font-display font-extrabold text-zinc-950 dark:text-white">
                          {liveRecord.status === 'approved'
                            ? 'Approved — Pro Unlocked'
                            : liveRecord.status === 'pending'
                            ? 'Pending Admin Verification'
                            : 'Request Rejected'}
                        </p>
                        <p className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                          {liveRecord.status === 'pending'
                            ? 'Live sync active — updates automatically once Admin approves.'
                            : formatFirestoreTimestamp(liveRecord.updatedAt || liveRecord.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleManualStatusLookup()}
                      title="Refresh status"
                      aria-label="Refresh UTR status"
                      className="p-2 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-[#d4ff00] hover:text-zinc-950 transition-colors cursor-pointer shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  <div className="pt-3 border-t-2 border-zinc-200 dark:border-zinc-800 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-zinc-500 dark:text-zinc-400 block text-[11px] font-bold">
                        Request ID
                      </span>
                      <span className="font-mono font-bold text-zinc-950 dark:text-zinc-100">
                        {liveRecord.requestCode}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500 dark:text-zinc-400 block text-[11px] font-bold">
                        12-Digit UTR
                      </span>
                      <span className="font-mono font-bold text-zinc-950 dark:text-zinc-100 tabular-nums">
                        {liveRecord.utr}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500 dark:text-zinc-400 block text-[11px] font-bold">
                        Plan
                      </span>
                      <span className="font-extrabold text-zinc-950 dark:text-zinc-100">
                        Exact Pay Pro
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500 dark:text-zinc-400 block text-[11px] font-bold">
                        Amount
                      </span>
                      <span className="font-extrabold tabular-nums text-violet-600 dark:text-[#d4ff00]">
                        ₹{Number(liveRecord.amount).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {liveRecord.status === 'rejected' && liveRecord.rejectionReason && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-500 text-xs text-rose-700 dark:text-rose-300">
                      <strong className="font-extrabold">Admin Note: </strong>
                      {liveRecord.rejectionReason}
                    </div>
                  )}

                  {liveRecord.status === 'approved' && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="pop-btn w-full py-2.5 rounded-xl bg-[#d4ff00] text-zinc-950 text-xs font-extrabold cursor-pointer"
                    >
                      Start Using Pro Features
                    </button>
                  )}
                </div>
              ) : (
                <div className="py-5 text-center text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Enter the 12-digit UTR from your UPI payment receipt.
                </div>
              )}
            </div>
          ) : activeTab === 'pro' && isPro ? (
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#d4ff00] border-2 border-zinc-950 text-zinc-950 flex items-center justify-center">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <div>
                <h3 className="text-base font-display font-extrabold text-zinc-950 dark:text-white">
                  Pro is Active
                </h3>
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-1">
                  Pro themes, custom logo, and 2x HD downloads are unlocked.
                </p>
                {trackedUtr && (
                  <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-2">
                    UTR: <span className="font-bold text-zinc-900 dark:text-zinc-100">{trackedUtr}</span>
                  </p>
                )}
              </div>
              <div className="flex gap-2.5 justify-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="pop-btn px-5 py-2.5 rounded-xl bg-[#d4ff00] text-zinc-950 text-xs font-extrabold cursor-pointer"
                >
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('status')}
                  className="pop-btn px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-extrabold cursor-pointer"
                >
                  UTR Status
                </button>
              </div>
            </div>
          ) : (
            /* STEP 1: DYNAMIC QR + STEP 2: UTR FORM */
            <div className="p-4 sm:p-6 space-y-4">
              {/* Step 1: Scan Dynamic UPI QR */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-xl bg-white p-2 border-2 border-zinc-950 shadow-[3px_3px_0px_0px_#09090b] flex items-center justify-center flex-shrink-0">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`Scan UPI QR to pay ₹${activeAmount} to ${merchantConfig.upiId}`}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="text-[11px] font-semibold text-zinc-500 text-center px-2">
                      Invalid amount
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
                  <p className="text-xs font-extrabold text-zinc-950 dark:text-white tabular-nums">
                    1. Scan &amp; Pay ₹{activeAmount.toLocaleString('en-IN')}
                  </p>

                  {/* Copyable Merchant UPI ID */}
                  <div className="flex items-center justify-center sm:justify-start gap-1.5">
                    <code className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border-2 border-zinc-950 dark:border-zinc-700 text-xs font-mono font-bold text-zinc-950 dark:text-[#d4ff00] truncate">
                      {merchantConfig.upiId}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUpiId}
                      aria-label="Copy merchant UPI ID"
                      className="p-1.5 rounded-lg bg-white dark:bg-zinc-900 border-2 border-zinc-950 dark:border-zinc-700 text-zinc-900 dark:text-zinc-200 hover:bg-[#d4ff00] hover:text-zinc-950 transition-colors cursor-pointer shrink-0"
                      title="Copy UPI ID"
                    >
                      {upiCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    {qrDataUrl && (
                      <button
                        type="button"
                        onClick={handleDownloadProQr}
                        disabled={savingQr}
                        className="pop-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 text-xs font-extrabold text-zinc-950 dark:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        {savingQr ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{savingQr ? 'Saving...' : 'Save QR'}</span>
                      </button>
                    )}

                    {upiUri && (
                      <a
                        href={upiUri}
                        className="pop-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 text-xs font-extrabold text-white whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open UPI App</span>
                      </a>
                    )}
                  </div>

                  {siteConfig.proInstructions.trim() && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowHelpTip((prev) => !prev)}
                        className="text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white underline underline-offset-2 cursor-pointer"
                      >
                        {showHelpTip ? 'Hide help' : 'UPI payment issue?'}
                      </button>
                      {showHelpTip && (
                        <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {siteConfig.proInstructions}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Enter UTR Form */}
              <form onSubmit={handleSubmitUtr} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-zinc-950 dark:text-zinc-100">
                    2. Confirm Payment
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('status')}
                    className="text-xs font-extrabold text-violet-600 dark:text-[#d4ff00] hover:underline cursor-pointer"
                  >
                    Already paid?
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-500 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span className="font-semibold leading-relaxed">{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="utr-payer-name"
                      className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1"
                    >
                      Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="utr-payer-name"
                      type="text"
                      required
                      maxLength={80}
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      placeholder="Amit Verma"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 text-sm font-medium text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-violet-600 dark:focus:border-[#d4ff00]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="utr-contact"
                      className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1"
                    >
                      Email or Mobile <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="utr-contact"
                      type="text"
                      required
                      maxLength={100}
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="Email or phone"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 text-sm font-medium text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-violet-600 dark:focus:border-[#d4ff00]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="utr-number-input"
                      className="block text-xs font-bold text-zinc-800 dark:text-zinc-200"
                    >
                      12-Digit UTR <span className="text-rose-500">*</span>
                    </label>
                    <span
                      className={`text-[11px] font-mono tabular-nums font-bold ${
                        utrInput.length === 12
                          ? 'text-emerald-700 dark:text-[#d4ff00]'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {utrInput.length}/12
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
                      placeholder="425618902341"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 text-sm font-mono font-bold tracking-wider text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-violet-600 dark:focus:border-[#d4ff00]"
                    />
                    {utrInput.length === 12 && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#d4ff00] absolute right-3 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || utrInput.length !== 12 || activeAmount < 1}
                  className="pop-btn w-full py-3 px-4 rounded-xl font-extrabold text-sm text-zinc-950 bg-[#d4ff00] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Unlock Pro</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
