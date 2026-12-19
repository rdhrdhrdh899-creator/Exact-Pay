import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { QRCodeToDataURLOptions } from 'qrcode';
import QRCode from 'qrcode';
import { MerchantConfig, PaymentData, SiteConfig, TabType } from '../types';
import { generateUpiUrl, generateShareablePayUrl, qrThemes, downloadStyledQR } from '../utils';
import {
  Copy,
  Check,
  Download,
  Share2,
  Palette,
  Landmark,
  ShieldCheck,
  Crown,
  Lock,
  ImagePlus,
  Trash2,
  Printer,
} from 'lucide-react';

interface QRResultProps {
  activeTab: TabType;
  formData: PaymentData;
  isValid: boolean;
  isPro: boolean;
  merchantConfig: MerchantConfig;
  siteConfig: SiteConfig;
  onOpenProCheckout: () => void;
  onOpenRestorePro: () => void;
}

const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2MB

export default function QRResult({
  activeTab,
  formData,
  isValid,
  isPro,
  merchantConfig,
  siteConfig,
  onOpenProCheckout,
  onOpenRestorePro,
}: QRResultProps) {
  const [selectedThemeId, setSelectedThemeId] = useState(siteConfig.defaultQrThemeId || 'emerald');
  const [qrBase64, setQrBase64] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingHD, setIsDownloadingHD] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [customLogoDataUrl, setCustomLogoDataUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Sync default theme and ensure non-Pro users never remain on a newly locked theme
  useEffect(() => {
    const preferred = siteConfig.defaultQrThemeId || 'emerald';
    const isPreferredLocked = !isPro && siteConfig.proLockedThemeIds.includes(preferred);
    if (!isPreferredLocked) {
      setSelectedThemeId(preferred);
      return;
    }
    const firstUnlocked = qrThemes.find(
      (t) => !siteConfig.proLockedThemeIds.includes(t.id)
    );
    if (firstUnlocked) {
      setSelectedThemeId(firstUnlocked.id);
    }
  }, [siteConfig.defaultQrThemeId, siteConfig.proLockedThemeIds, isPro]);

  const upiUrl = generateUpiUrl(activeTab, formData);
  const shareablePayUrl = generateShareablePayUrl(activeTab, formData, selectedThemeId);
  const activeTheme = qrThemes.find((t) => t.id === selectedThemeId) || qrThemes[0];
  const isLightThemeCard =
    activeTheme.id === 'minimal' || activeTheme.id === 'emerald' || activeTheme.id === 'gold-luxe';

  // Re-generate raw QR code image when parameters change
  useEffect(() => {
    if (!isValid) {
      setQrBase64('');
      return;
    }

    const options: QRCodeToDataURLOptions = {
      margin: 1,
      width: 400,
      errorCorrectionLevel: customLogoDataUrl ? 'H' : 'M',
      color: {
        dark: '#09090b',
        light: '#ffffff',
      },
    };

    QRCode.toDataURL(upiUrl, options)
      .then((url) => {
        setQrBase64(url);
      })
      .catch((err) => {
        console.error('Error generating QR base64 preview', err);
      });
  }, [upiUrl, isValid, customLogoDataUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareablePayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleDownload = async () => {
    if (!isValid) return;
    setIsDownloading(true);
    try {
      await downloadStyledQR(activeTab, formData, selectedThemeId, {
        customLogoDataUrl: isPro ? customLogoDataUrl : null,
        highResNoWatermark: false,
      });
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadHDStandee = async () => {
    if (!isValid) return;
    if (!isPro) {
      onOpenProCheckout();
      return;
    }
    setIsDownloadingHD(true);
    try {
      await downloadStyledQR(activeTab, formData, selectedThemeId, {
        customLogoDataUrl,
        highResNoWatermark: true,
      });
    } catch (err) {
      console.error('HD Download failed', err);
    } finally {
      setIsDownloadingHD(false);
    }
  };

  const handleLogoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setLogoError('Please upload a PNG, JPG, or WebP logo image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError('Logo image must be under 2 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result.startsWith('data:image/')) {
        setCustomLogoDataUrl(result);
      } else {
        setLogoError('Invalid image format.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleShare = async () => {
    if (!isValid) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Pay ${formData.payeeName || 'via Exact Pay'}`,
          text: `Scan or open this link to pay ${formData.payeeName || 'via UPI'}:`,
          url: shareablePayUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Error sharing link', err);
        }
      }
    } else {
      await handleCopyLink();
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    }
  };

  const getFormattedAmount = () => {
    if (!formData.amount) return null;
    const num = parseFloat(formData.amount);
    return !isNaN(num)
      ? `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      : `₹${formData.amount}`;
  };

  const formattedAmount = getFormattedAmount();

  return (
    <div id="qr-result-container" className="lg:sticky lg:top-24 flex flex-col gap-5">
      {/* Dynamic Styled QR Card Preview */}
      <div
        id="live-qr-card-preview"
        className={`relative overflow-hidden rounded-3xl p-6 md:p-7 flex flex-col items-center justify-between text-center transition-all duration-300 pop-card ${
          !isValid ? 'opacity-65 select-none' : ''
        } ${
          activeTheme.id === 'minimal'
            ? 'bg-[#FAF9F5] text-zinc-950'
            : isLightThemeCard
            ? `bg-gradient-to-b ${activeTheme.bgGradient} text-zinc-950`
            : `bg-gradient-to-b ${activeTheme.bgGradient} text-white`
        }`}
      >
        {/* Card Header branding */}
        <div className="w-full flex items-center justify-between mb-5">
          <span className="font-display font-extrabold text-base tracking-tight">
            EXACT PAY
          </span>
          <div className="flex items-center gap-1 text-xs font-bold opacity-80">
            <ShieldCheck className="w-4 h-4" />
            <span>Direct UPI</span>
          </div>
        </div>

        {/* The Scannable QR Frame */}
        <div className="relative w-full max-w-[248px] aspect-square bg-white rounded-2xl p-3.5 border-2 border-zinc-950 shadow-[4px_4px_0px_0px_#09090b] flex items-center justify-center transition-transform duration-200 hover:scale-[1.02]">
          {/* Four-corner scan brackets */}
          <div className="absolute -top-1.5 -left-1.5 w-7 h-7 border-t-4 border-l-4 border-rose-500 rounded-tl-xl pointer-events-none" />
          <div className="absolute -top-1.5 -right-1.5 w-7 h-7 border-t-4 border-r-4 border-violet-600 rounded-tr-xl pointer-events-none" />
          <div className="absolute -bottom-1.5 -left-1.5 w-7 h-7 border-b-4 border-l-4 border-amber-500 rounded-bl-xl pointer-events-none" />
          <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 border-b-4 border-r-4 border-emerald-500 rounded-br-xl pointer-events-none" />

          {isValid && qrBase64 ? (
            <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-lg">
              <img
                src={qrBase64}
                alt="Live UPI QR Code"
                className="w-full h-full object-contain pointer-events-none select-none relative z-10"
                referrerPolicy="no-referrer"
              />

              {/* Custom Business Logo Center Overlay (Pro) */}
              {isPro && customLogoDataUrl && (
                <div className="absolute z-15 w-12 h-12 rounded-xl bg-white p-1.5 shadow-md border-2 border-zinc-950 flex items-center justify-center">
                  <img
                    src={customLogoDataUrl}
                    alt="Business Logo"
                    className="w-full h-full object-contain rounded-md"
                  />
                </div>
              )}

              {/* Sweeping Laser Scanning Overlay */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-lg z-20">
                <div className="absolute left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-[#d4ff00] to-transparent shadow-[0_0_10px_rgba(212,255,0,0.9)] animate-scan" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-zinc-500 gap-2.5 text-center px-3">
              <div className="w-14 h-14 rounded-2xl bg-[#F2F0E8] border-2 border-zinc-950 flex items-center justify-center">
                <Landmark className="w-6 h-6 text-zinc-950" />
              </div>
              <p className="text-xs font-bold text-zinc-700">
                Enter your UPI ID to unlock live QR
              </p>
            </div>
          )}
        </div>

        {/* Customer / Transaction Details */}
        <div className="mt-5 w-full flex flex-col items-center gap-1">
          {isValid ? (
            <>
              <p className="text-lg font-display font-extrabold tracking-tight line-clamp-1">
                {formData.payeeName.trim() || 'UPI Payment'}
              </p>

              <p className="text-xs opacity-85 font-mono font-semibold line-clamp-1 max-w-xs">
                {activeTab === 'upi'
                  ? formData.upiId.trim()
                  : `A/C: ${formData.accountNo?.trim().slice(-4).padStart(formData.accountNo?.trim().length || 8, '•')}`}
              </p>

              {formattedAmount && (
                <p className="text-3xl font-display font-extrabold mt-2 tracking-tight tabular-nums">
                  {formattedAmount}
                </p>
              )}

              {formData.note && (
                <p className="text-xs italic opacity-80 mt-1 max-w-[240px] line-clamp-1">
                  &ldquo;{formData.note.trim()}&rdquo;
                </p>
              )}

              <div className="mt-4 text-[11px] font-bold tracking-wider opacity-60 select-none">
                by Exact Pay
              </div>
            </>
          ) : (
            <div className="py-3 text-xs font-medium opacity-80 max-w-xs">
              Fill in your UPI ID or Bank details on the left to mint your scannable badge.
            </div>
          )}
        </div>
      </div>

      {/* Theme Picker & Pro Branding Studio */}
      {isValid && (
        <div
          id="theme-selector-container"
          className="bg-white dark:bg-zinc-900 pop-card-sm p-5 rounded-2xl space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-zinc-900 dark:text-white">
              <Palette className="w-4 h-4 text-violet-600 dark:text-[#d4ff00]" />
              <span className="text-xs font-extrabold">
                Vibe Check: {activeTheme.name}
              </span>
            </div>
            {isPro ? (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-[#d4ff00]">
                <Crown className="w-3.5 h-3.5" />
                Pro Active
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenProCheckout}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-violet-600 dark:text-[#d4ff00] hover:underline cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Unlock Pro Themes</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            {qrThemes.map((theme) => {
              const isSelected = selectedThemeId === theme.id;
              const isLocked = Boolean(siteConfig.proLockedThemeIds.includes(theme.id) && !isPro);
              return (
                <button
                  key={theme.id}
                  id={`theme-btn-${theme.id}`}
                  type="button"
                  onClick={() => {
                    if (isLocked) {
                      onOpenProCheckout();
                      return;
                    }
                    setSelectedThemeId(theme.id);
                  }}
                  aria-label={isLocked ? `${theme.name} (Pro)` : theme.name}
                  title={isLocked ? `${theme.name} (Pro — Unlock via UPI)` : theme.name}
                  className={`w-9 h-9 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 cursor-pointer relative flex items-center justify-center transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 ${
                    theme.id === 'minimal'
                      ? 'bg-[#FAF9F5]'
                      : `bg-gradient-to-br ${theme.bgGradient}`
                  } ${
                    isSelected
                      ? 'ring-2 ring-violet-600 dark:ring-[#d4ff00] ring-offset-2 dark:ring-offset-zinc-900 scale-105'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {isLocked ? (
                    <span className="w-4 h-4 rounded-md bg-zinc-950/85 text-[#d4ff00] flex items-center justify-center">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  ) : isSelected ? (
                    <Check
                      className={`w-4 h-4 stroke-[3] ${
                        theme.id === 'minimal' || theme.id === 'emerald' || theme.id === 'gold-luxe'
                          ? 'text-zinc-950'
                          : 'text-white'
                      }`}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Pro Custom Logo & HD Print Section */}
          <div className="pt-3.5 border-t border-zinc-200 dark:border-zinc-800">
            {isPro ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="pop-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-violet-600 dark:text-[#d4ff00]" />
                      <span>{customLogoDataUrl ? 'Change Brand Logo' : 'Add Brand Logo'}</span>
                    </button>
                    {customLogoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomLogoDataUrl(null);
                          if (logoInputRef.current) logoInputRef.current.value = '';
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadHDStandee}
                    disabled={isDownloadingHD}
                    className="pop-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#d4ff00] text-zinc-950 text-xs font-extrabold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isDownloadingHD ? 'Exporting HD...' : '2x HD Print PNG'}</span>
                  </button>
                </div>
                {logoError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{logoError}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onOpenProCheckout}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 hover:bg-[#d4ff00]/25 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#d4ff00] border-2 border-zinc-950 text-zinc-950 flex items-center justify-center shrink-0">
                      <Crown className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-zinc-950 dark:text-white truncate">
                        Add Shop Logo &amp; 2x HD Standee
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        4 Pro Themes · No Watermark PNG
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-xs font-extrabold shrink-0 inline-flex items-center gap-1 tabular-nums">
                    {siteConfig.originalProPriceInr > merchantConfig.proPriceInr && (
                      <span className="line-through opacity-75 font-semibold">
                        ₹{siteConfig.originalProPriceInr}
                      </span>
                    )}
                    <span>₹{merchantConfig.proPriceInr} Pro</span>
                  </span>
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={onOpenRestorePro}
                    className="text-xs font-bold text-violet-600 dark:text-[#d4ff00] hover:underline cursor-pointer"
                  >
                    Already paid? Restore Pro with 12-digit UTR
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div id="badge-actions-grid" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          id="btn-copy-link"
          type="button"
          onClick={handleCopyLink}
          disabled={!isValid}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-extrabold text-sm whitespace-nowrap ${
            !isValid
              ? 'bg-zinc-200 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-800 text-zinc-400 cursor-not-allowed'
              : copied
              ? 'pop-btn bg-emerald-400 text-zinc-950 cursor-pointer'
              : 'pop-btn bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white cursor-pointer'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 animate-scaleUp shrink-0" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" />
              <span>Copy Link</span>
            </>
          )}
        </button>

        <button
          id="btn-download-qr"
          type="button"
          onClick={handleDownload}
          disabled={!isValid || isDownloading}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-extrabold text-sm whitespace-nowrap ${
            !isValid
              ? 'bg-zinc-200 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-800 text-zinc-400 cursor-not-allowed'
              : 'pop-btn bg-[#d4ff00] text-zinc-950 cursor-pointer'
          }`}
        >
          <Download className={`w-4 h-4 shrink-0 ${isDownloading ? 'animate-bounce' : ''}`} />
          <span>{isDownloading ? 'Saving...' : 'Download QR'}</span>
        </button>

        <button
          id="btn-share-badge"
          type="button"
          onClick={handleShare}
          disabled={!isValid}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-extrabold text-sm whitespace-nowrap ${
            !isValid
              ? 'bg-zinc-200 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-800 text-zinc-400 cursor-not-allowed'
              : shareSuccess
              ? 'pop-btn bg-emerald-400 text-zinc-950 cursor-pointer'
              : 'pop-btn bg-violet-600 text-white cursor-pointer'
          }`}
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span>{shareSuccess ? 'Copied URL!' : 'Share'}</span>
        </button>
      </div>

      {/* Raw clickable URI */}
      {isValid && (
        <div id="raw-upi-preview" className="text-center">
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto line-clamp-1 font-mono hover:line-clamp-none transition-all">
            {upiUrl}
          </p>
        </div>
      )}
    </div>
  );
}
