import { FormEvent, useEffect, useState } from 'react';
import {
  X,
  Crown,
  Heart,
  ShieldCheck,
  Check,
  Loader2,
  AlertCircle,
  Lock,
  Sparkles,
  Image as ImageIcon,
  Printer,
  Palette,
} from 'lucide-react';
import { PayUConfig, PayUPurpose } from '../types';

interface PayUCheckoutModalProps {
  isOpen: boolean;
  initialPurpose: PayUPurpose;
  isPro: boolean;
  payuConfig: PayUConfig | null;
  onClose: () => void;
}

const SUPPORT_PRESETS = [10, 50, 100, 500];

const ALLOWED_PAYU_ORIGINS = [
  'https://test.payu.in/_payment',
  'https://secure.payu.in/_payment',
];

export default function PayUCheckoutModal({
  isOpen,
  initialPurpose,
  isPro,
  payuConfig,
  onClose,
}: PayUCheckoutModalProps) {
  const [purpose, setPurpose] = useState<PayUPurpose>(initialPurpose);
  const [supportAmount, setSupportAmount] = useState<string>('50');
  const [firstname, setFirstname] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notConfiguredNotice, setNotConfiguredNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPurpose(initialPurpose);
      setError(null);
      setNotConfiguredNotice(false);
    }
  }, [isOpen, initialPurpose]);

  if (!isOpen) return null;

  const proPrice = payuConfig?.proPriceInr ?? 49;
  const activeAmount = purpose === 'pro' ? proPrice : Number(supportAmount) || 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotConfiguredNotice(false);

    const trimmedName = firstname.trim();
    const trimmedEmail = email.trim();
    const cleanPhone = phone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address for your PayU receipt.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (purpose === 'support') {
      const amt = Number(supportAmount);
      if (!Number.isFinite(amt) || amt < 10 || amt > 50000) {
        setError('Please enter a support amount between ₹10 and ₹50,000.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/payu/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose,
          amount: purpose === 'support' ? Number(supportAmount) : undefined,
          firstname: trimmedName,
          email: trimmedEmail,
          phone: cleanPhone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data?.code === 'PAYU_NOT_CONFIGURED') {
          setNotConfiguredNotice(true);
          setError(data.error || 'PayU credentials are not configured on the server.');
        } else {
          setError(data?.error || 'Could not initiate PayU checkout. Please try again.');
        }
        setSubmitting(false);
        return;
      }

      if (!ALLOWED_PAYU_ORIGINS.includes(data.actionUrl) || !data.fields) {
        setError('Unexpected PayU gateway endpoint returned by server.');
        setSubmitting(false);
        return;
      }

      // Submit official PayU Hosted Checkout form via DOM elements (no innerHTML / no window.open)
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = data.actionUrl;
      form.style.display = 'none';

      Object.entries(data.fields as Record<string, string>).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = String(value ?? '');
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();
    } catch {
      setError('Network error while contacting server. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fadeIn overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payu-modal-title"
    >
      <div className="relative w-full max-w-md my-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close payment modal"
          className="absolute top-4 right-4 z-10 p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Mode Switcher */}
        <div className="p-6 pb-4 bg-gradient-to-b from-emerald-50/70 to-transparent dark:from-emerald-950/25 dark:to-transparent border-b border-slate-100 dark:border-slate-800/80">
          <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 mb-4">
            <button
              type="button"
              onClick={() => {
                setPurpose('pro');
                setError(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                purpose === 'pro'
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
                setPurpose('support');
                setError(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                purpose === 'support'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Support Exact Pay</span>
            </button>
          </div>

          {purpose === 'pro' ? (
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="payu-modal-title"
                  className="text-xl font-display font-extrabold text-slate-900 dark:text-white"
                >
                  Exact Pay Pro
                </h2>
                <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold">
                  ₹{proPrice} One-Time
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Upgrade your business payment badge with studio-grade branding tools.
              </p>

              {/* Pro Perks */}
              <div className="mt-4 grid grid-cols-1 gap-2">
                <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <span className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
                    <Palette className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <strong className="font-semibold">4 Exclusive Pro Themes</strong> (Gold Luxe, Midnight Royal, Emerald Carbon, Crimson)
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <ImageIcon className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <strong className="font-semibold">Custom Shop / Brand Logo</strong> centered inside your scannable QR code
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <span className="w-6 h-6 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center flex-shrink-0">
                    <Printer className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    <strong className="font-semibold">2x Ultra-HD Print Standee PNG</strong> with zero watermark
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <h2
                id="payu-modal-title"
                className="text-xl font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2"
              >
                <span>Support Exact Pay</span>
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Exact Pay is free and ad-free for everyone. Leave a small tip via PayU to help keep it running!
              </p>

              {/* Preset Amount Buttons */}
              <div className="mt-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                  Choose Support Amount (INR)
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2.5">
                  {SUPPORT_PRESETS.map((preset) => {
                    const selected = Number(supportAmount) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSupportAmount(String(preset))}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        ₹{preset}
                      </button>
                    );
                  })}
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    step="1"
                    value={supportAmount}
                    onChange={(e) => setSupportAmount(e.target.value)}
                    placeholder="Custom amount (min ₹10)"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Already Pro notice */}
        {purpose === 'pro' && isPro ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Check className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Exact Pay Pro is Active!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                All Pro themes, custom business logo upload, and Ultra-HD watermark-free exports are already unlocked.
              </p>
            </div>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Start Creating
              </button>
              <button
                type="button"
                onClick={() => setPurpose('support')}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Leave a Tip
              </button>
            </div>
          </div>
        ) : (
          /* Payer Details Form for PayU */
          <form onSubmit={handleSubmit} className="p-6 pt-5 space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="font-medium leading-relaxed">{error}</p>
                  {notConfiguredNotice && (
                    <div className="p-2 rounded-lg bg-red-100/70 dark:bg-red-900/40 font-mono text-[11px] text-red-800 dark:text-red-200 space-y-0.5">
                      <div>PAYU_MERCHANT_KEY=your_payu_key</div>
                      <div>PAYU_MERCHANT_SALT=your_payu_salt</div>
                      <div>PAYU_ENV=test</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="payu-firstname"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="payu-firstname"
                type="text"
                required
                maxLength={60}
                value={firstname}
                onChange={(e) => setFirstname(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="payu-email"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
                >
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  id="payu-email"
                  type="email"
                  required
                  maxLength={100}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="payu-phone"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
                >
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="payu-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || activeAmount < 10}
              className={`w-full py-3 px-4 rounded-xl font-bold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                purpose === 'pro'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/25'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-emerald-500/25'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Redirecting to PayU...</span>
                </>
              ) : (
                <>
                  {purpose === 'pro' ? (
                    <Sparkles className="w-4 h-4" />
                  ) : (
                    <Heart className="w-4 h-4" />
                  )}
                  <span>
                    Pay ₹{activeAmount.toLocaleString('en-IN')} securely via PayU
                  </span>
                </>
              )}
            </button>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-500" />
                <span>UPI, Cards & Netbanking via PayU</span>
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  {payuConfig?.mode === 'live' ? 'PayU Live' : 'PayU Sandbox'}
                </span>
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
