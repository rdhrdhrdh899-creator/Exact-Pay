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
  const isLightThemeCard =
    activeTheme.id === 'minimal' || activeTheme.id === 'emerald' || activeTheme.id === 'gold-luxe';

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
      color: { dark: '#09090b', light: '#ffffff' },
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
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid text-zinc-900 dark:text-zinc-100 font-sans flex flex-col transition-colors duration-300">
      {/* Header */}
      <header className="bg-[#FAF9F5]/95 dark:bg-zinc-950/95 backdrop-blur-md border-b-2 border-zinc-950 dark:border-zinc-800 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
            className="font-display font-extrabold text-xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0"
          >
            EXACT <span className="text-violet-600 dark:text-[#d4ff00]">PAY</span>
          </a>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackHome}
              className="pop-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 text-xs font-extrabold text-zinc-950 dark:text-white cursor-pointer whitespace-nowrap shrink-0"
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
          <div className="max-w-md w-full bg-white dark:bg-zinc-900 pop-card rounded-3xl p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border-2 border-rose-500 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-extrabold text-zinc-950 dark:text-white">
              Invalid or Incomplete Payment Link
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              This Exact Pay link does not contain a valid UPI ID. Ask the sender for an updated link or generate a new one below.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="pop-btn w-full py-3 rounded-xl bg-[#d4ff00] text-zinc-950 text-sm font-extrabold cursor-pointer"
            >
              Go to Exact Pay Generator
            </button>
          </div>
        ) : (
          <div className="max-w-md w-full space-y-5">
            <div
              className={`rounded-3xl p-6 sm:p-8 text-center pop-card flex flex-col items-center ${
                activeTheme.id === 'minimal'
                  ? 'bg-[#FAF9F5] text-zinc-950'
                  : isLightThemeCard
                  ? `bg-gradient-to-b ${activeTheme.bgGradient} text-zinc-950`
                  : `bg-gradient-to-b ${activeTheme.bgGradient} text-white`
              }`}
            >
              <div className="w-full flex items-center justify-between mb-5 text-xs font-extrabold opacity-85">
                <span className="font-display tracking-tight text-sm">EXACT PAY</span>
                <span className="inline-flex items-center gap-1 tracking-wider text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Direct UPI
                </span>
              </div>

              <div className="relative w-full max-w-[250px] aspect-square bg-white rounded-2xl p-4 border-2 border-zinc-950 shadow-[4px_4px_0px_0px_#09090b] flex items-center justify-center">
                <div className="absolute -top-1.5 -left-1.5 w-7 h-7 border-t-4 border-l-4 border-rose-500 rounded-tl-xl pointer-events-none" />
                <div className="absolute -top-1.5 -right-1.5 w-7 h-7 border-t-4 border-r-4 border-violet-600 rounded-tr-xl pointer-events-none" />
                <div className="absolute -bottom-1.5 -left-1.5 w-7 h-7 border-b-4 border-l-4 border-amber-500 rounded-bl-xl pointer-events-none" />
                <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 border-b-4 border-r-4 border-emerald-500 rounded-br-xl pointer-events-none" />

                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt={`Scan to pay ${parsed.pn || parsed.pa}`}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-xs font-semibold text-zinc-400">Generating QR...</div>
                )}
              </div>

              <div className="mt-6 space-y-1.5 w-full">
                <h1 className="font-display text-xl font-extrabold tracking-tight">
                  {parsed.pn || 'UPI Payment'}
                </h1>
                <p className="text-xs font-mono font-semibold opacity-85 break-all">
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
            <div className="bg-white dark:bg-zinc-900 pop-card-sm rounded-2xl p-4 space-y-3">
              <a
                href={parsed.upiUri}
                className="pop-btn w-full py-3.5 px-4 rounded-xl bg-[#d4ff00] text-zinc-950 font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Pay with Any UPI App</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {!isBankNpci && (
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="pop-btn w-full py-2.5 px-3 rounded-xl bg-[#FAF9F5] dark:bg-zinc-800 text-xs font-extrabold text-zinc-950 dark:text-zinc-100 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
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
                    className={`pop-btn w-full py-2.5 px-3 rounded-xl bg-[#FAF9F5] dark:bg-zinc-800 text-xs font-extrabold text-zinc-950 dark:text-zinc-100 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                      isBankNpci ? 'sm:col-span-2' : ''
                    }`}
                  >
                    {savingQr ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-violet-600 dark:text-[#d4ff00] shrink-0" />
                    )}
                    <span>{savingQr ? 'Saving...' : 'Save QR'}</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-center text-zinc-600 dark:text-zinc-400 pt-1 leading-relaxed">
                Agar UPI app direct link ko security ke liye decline kare, toh <strong>Copy UPI ID</strong> ya <strong>Save QR</strong> use karke app ke andar se pay karein.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
