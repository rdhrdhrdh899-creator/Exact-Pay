import { CheckCircle2, XCircle, Crown, Heart, X, RotateCcw, ShieldCheck } from 'lucide-react';
import { PayUReceipt, PayUPurpose } from '../types';

interface PaymentReceiptModalProps {
  receipt: PayUReceipt | null;
  onClose: () => void;
  onRetry: (purpose: PayUPurpose) => void;
}

export default function PaymentReceiptModal({
  receipt,
  onClose,
  onRetry,
}: PaymentReceiptModalProps) {
  if (!receipt) return null;

  const isSuccess = receipt.verified && receipt.status === 'success';
  const isPro = receipt.purpose === 'pro';

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-receipt-title"
    >
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close receipt"
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 ${
            isSuccess
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'bg-red-500/15 text-red-500'
          }`}
        >
          {isSuccess ? (
            isPro ? (
              <Crown className="w-8 h-8 text-amber-500" />
            ) : (
              <CheckCircle2 className="w-8 h-8" />
            )
          ) : (
            <XCircle className="w-8 h-8" />
          )}
        </div>

        <h2
          id="payment-receipt-title"
          className="text-xl font-display font-extrabold text-slate-900 dark:text-white"
        >
          {isSuccess
            ? isPro
              ? 'Exact Pay Pro Unlocked!'
              : 'Thank You for Supporting!'
            : 'Payment Not Completed'}
        </h2>

        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          {isSuccess
            ? isPro
              ? 'All Pro QR themes, custom business logo embedding, and watermark-free HD Standee downloads are now active.'
              : 'Your contribution helps keep Exact Pay fast, private, and free for merchants across India.'
            : receipt.errorMessage || 'Your PayU payment was cancelled or could not be verified.'}
        </p>

        {/* Verified Receipt Details */}
        <div className="mt-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-left space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Amount</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm">
              ₹{Number(receipt.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Order ID</span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              {receipt.txnid}
            </span>
          </div>
          {receipt.mihpayid && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">PayU Ref ID</span>
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                {receipt.mihpayid}
              </span>
            </div>
          )}
          {receipt.mode && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Payment Mode</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200 uppercase">
                {receipt.mode}
              </span>
            </div>
          )}
          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Verification</span>
            <span
              className={`inline-flex items-center gap-1 font-bold ${
                isSuccess ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isSuccess ? 'Verified via PayU' : 'Failed / Unverified'}</span>
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          {!isSuccess && (
            <button
              type="button"
              onClick={() => onRetry(receipt.purpose)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
              isSuccess
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20'
                : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {isSuccess && !isPro && <Heart className="w-3.5 h-3.5 fill-current" />}
            <span>{isSuccess ? 'Continue to Exact Pay' : 'Close'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
