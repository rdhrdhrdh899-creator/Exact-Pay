import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Smartphone,
  AlertCircle,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { downloadStyledQR, qrThemes } from '../utils';

interface PayPageProps {
  onBackHome: () => void;
}

const VALID_PA_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]{2,}$/;

export default function PayPage({ onBackHome }: PayPageProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [savingQr, setSavingQr] = useState(false);

  const parsed = useMemo(() => {
    if (typeof window === 'undefined') {
      return { valid: false, pa: '', pn: '', am: '', tn: '', themeId: 'emerald', upiUri: '' };
    }
    const sp = new URLSearchParams(window.location.search);
    const pa = (sp.get('pa') || '').trim();
    const pn = (sp.get('pn') || '').trim().slice(0, 80);
    const rawAm = (sp.get('am') || '').trim();
    const tn = (sp.get('tn') || '').trim().slice(0, 50);
    const t = (sp.get('t') || 'emerald').trim();

    const valid = VALID_PA_REGEX.test(pa);
    const numAm = rawAm ? parseFloat(rawAm) : NaN;
    const validAm = !isNaN(numAm) && numAm > 0 && numAm <= 100000 ? numAm.toFixed(2) : '';

    const params: string[] = [`pa=${pa}`];
    if (pn) params.push(`pn=${encodeURIComponent(pn)}`);
    if (validAm) params.push(`am=${validAm}`);
    if (tn) params.push(`tn=${encodeURIComponent(tn)}`);
    params.push('cu=INR');

    const theme = qrThemes.find((item) => item.id === t) || qrThemes[0];

    return {
      valid,
      pa,
      pn,
      am: validAm,
      tn,
      themeId: theme.id,
      upiUri: valid ? `upi://pay?${params.join('&')}` : '',
    };
  }, []);

  const activeTheme = qrThemes.find((t) => t.id === parsed.themeId) || qrThemes[0];

  useEffect(() => {
    if (!parsed.valid || !parsed.upiUri) {
      setQrUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(parsed.upiUri, {
      margin: 1,
      width: 420,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [parsed.valid, parsed.upiUri]);

  const formattedAmount = parsed.am
    ? `₹${parseFloat(parsed.am).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
    : null;

  const isBankNpci = parsed.pa.toLowerCase().endsWith('.ifsc.npci');
  const displayAccount = useMemo(() => {
    if (!isBankNpci) return parsed.pa;
    const [acc, domain] = parsed.pa.split('@');
    const ifsc = (domain || '').replace(/\.ifsc\.npci$/i, '').toUpperCase();
    const masked = acc.length > 4 ? `XXXXXX${acc.slice(-4)}` : acc;
    return `A/C: ${masked} • IFSC: ${ifsc}`;
  }, [isBankNpci, parsed.pa]);

  const handleCopyUpi = async () => {
    if (!parsed.pa) return;
    try {
      await navigator.clipboard.writeText(parsed.pa);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadQr = async () => {
    if (!qrUrl || savingQr) return;
    setSavingQr(true);
    try {
      if (isBankNpci) {
        const [acc, domain] = parsed.pa.split('@');
        const ifsc = (domain || '').replace(/\.ifsc\.npci$/i, '').toUpperCase();
        await downloadStyledQR(
          'bank',
          {
            upiId: '',
            payeeName: parsed.pn,
            amount: parsed.am,
            note: parsed.tn,
            accountNo: acc,
            ifsc,
          },
          parsed.themeId
        );
      } else {
        await downloadStyledQR(
          'upi',
          {
            upiId: parsed.pa,
            payeeName: parsed.pn,
            amount: parsed.am,
            note: parsed.tn,
          },
          parsed.themeId
        );
      }
    } catch (err) {
      console.error('Branded QR download failed', err);
    } finally {
      setSavingQr(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans flex flex-col transition-colors duration-300">
      {/* Header */}
      <header className="bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
            className="font-display font-black text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            EXACT <span className="text-emerald-600 dark:text-emerald-400">PAY</span>
          </a>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Create Your QR</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Payment Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {!parsed.valid ? (
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Invalid or Incomplete Payment Link
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This Exact Pay link does not contain a valid UPI ID. Ask the sender for an updated link or generate a new one below.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              Go to Exact Pay Generator
            </button>
          </div>
        ) : (
          <div className="max-w-md w-full space-y-4">
            <div
              className={`rounded-3xl p-6 sm:p-8 text-center shadow-2xl flex flex-col items-center ${
                activeTheme.id === 'minimal'
                  ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
                  : `bg-gradient-to-b ${activeTheme.bgGradient} text-white`
              }`}
            >
              <div className="w-full flex items-center justify-between mb-5 text-xs font-bold opacity-85">
                <span className="font-display tracking-tight text-sm">Exact Pay</span>
                <span className="inline-flex items-center gap-1 uppercase tracking-wider text-[10px]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Direct UPI
                </span>
              </div>

              <div className="relative w-full max-w-[250px] aspect-square bg-white rounded-2xl p-4 shadow-lg flex items-center justify-center">
                <div className="absolute -top-1.5 -left-1.5 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-red-500 rounded-tl-xl pointer-events-none" />
                <div className="absolute -top-1.5 -right-1.5 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-blue-500 rounded-tr-xl pointer-events-none" />
                <div className="absolute -bottom-1.5 -left-1.5 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-amber-500 rounded-bl-xl pointer-events-none" />
                <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-emerald-500 rounded-br-xl pointer-events-none" />

                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt={`Scan to pay ${parsed.pn || parsed.pa}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-xs text-slate-400">Generating QR...</div>
                )}
              </div>

              <div className="mt-6 space-y-1.5 w-full">
                <h1 className="text-xl font-bold tracking-tight">
                  {parsed.pn || 'UPI Payment'}
                </h1>
                <p className="text-xs font-mono opacity-85 break-all">
                  {displayAccount}
                </p>

                {formattedAmount && (
                  <p className="text-3xl font-display font-extrabold pt-2 tabular-nums">
                    {formattedAmount}
                  </p>
                )}

                {parsed.tn && (
                  <p className="text-xs italic opacity-80 pt-1">
                    &ldquo;{parsed.tn}&rdquo;
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-xs">
              <a
                href={parsed.upiUri}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 transition-all"
              >
                <Smartphone className="w-4 h-4" />
                <span>Pay with Any UPI App</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {!isBankNpci && (
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Copy UPI ID</span>
                      </>
                    )}
                  </button>
                )}

                {qrUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    disabled={savingQr}
                    className={`w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                      isBankNpci ? 'sm:col-span-2' : ''
                    }`}
                  >
                    {savingQr ? (
                      <Loader2 className="w-3.5 h-3.5 text-emerald-500 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                    <span>{savingQr ? 'Saving...' : 'Save QR (Scan Gallery)'}</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
                Agar UPI app direct link ko security ke liye decline kare, toh <strong>Copy UPI ID</strong> ya <strong>Save QR</strong> use karke app ke andar se pay karein.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
