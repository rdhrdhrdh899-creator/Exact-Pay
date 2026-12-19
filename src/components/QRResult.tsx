import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { QRCodeToDataURLOptions } from 'qrcode';
import QRCode from 'qrcode';
import { MerchantConfig, PaymentData, SiteConfig, TabType } from '../types';
import { generateUpiUrl, generateShareablePayUrl, qrThemes, downloadStyledQR } from '../utils';
import { Copy, Check, Download, Share2, Palette, Landmark, ShieldCheck, Crown, Lock, ImagePlus, Trash2, Printer } from 'lucide-react';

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
        dark: '#0f172a', // dark charcoal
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

  // Human-readable amount formatting
  const getFormattedAmount = () => {
    if (!formData.amount) return null;
    const num = parseFloat(formData.amount);
    return !isNaN(num)
      ? `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
      : `₹${formData.amount}`;
  };

  const formattedAmount = getFormattedAmount();

  return (
    <div id="qr-result-container" className="sticky top-6 flex flex-col gap-6">
      
      {/* Dynamic Styled QR Card Preview */}
      <div
        id="live-qr-card-preview"
        className={`relative overflow-hidden rounded-3xl p-6 md:p-8 flex flex-col items-center justify-between text-center transition-all duration-500 shadow-2xl ${
          !isValid ? 'opacity-40 select-none pointer-events-none' : ''
        } ${
          activeTheme.id === 'minimal'
            ? 'bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white'
            : `bg-gradient-to-b ${activeTheme.bgGradient} text-white`
        }`}
      >
        {/* Card Header branding */}
        <div className="w-full flex items-center justify-between mb-6">
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${activeTheme.id === 'minimal' ? 'bg-emerald-500' : 'bg-white animate-pulse'}`} />
            <span className="font-display font-bold text-base tracking-tight">Exact Pay</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase opacity-75">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Secure UPI</span>
          </div>
        </div>

        {/* The Scannable QR Frame */}
        <div className="relative w-full max-w-[260px] aspect-square bg-white rounded-2xl p-4 shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-[1.02]">
          {/* Physiological Corner Brackets (Red, Blue, Yellow, and website theme Emerald) */}
          <div className="absolute -top-1.5 -left-1.5 w-8 h-8 border-t-[3.5px] border-l-[3.5px] border-red-500 rounded-tl-xl pointer-events-none" />
          <div className="absolute -top-1.5 -right-1.5 w-8 h-8 border-t-[3.5px] border-r-[3.5px] border-blue-500 rounded-tr-xl pointer-events-none" />
          <div className="absolute -bottom-1.5 -left-1.5 w-8 h-8 border-b-[3.5px] border-l-[3.5px] border-amber-500 rounded-bl-xl pointer-events-none" />
          <div className="absolute -bottom-1.5 -right-1.5 w-8 h-8 border-b-[3.5px] border-r-[3.5px] border-emerald-500 rounded-br-xl pointer-events-none" />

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
                <div className="absolute z-15 w-12 h-12 rounded-xl bg-white p-1.5 shadow-md border border-slate-200 flex items-center justify-center">
                  <img
                    src={customLogoDataUrl}
                    alt="Business Logo"
                    className="w-full h-full object-contain rounded-md"
                  />
                </div>
              )}
              
              {/* Interactive Laser Scanning Overlay */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-lg z-20">
                {/* Horizontal Sweeping Laser Line with emerald/teal gradient glow */}
                <div className="absolute left-0 right-0 h-[3.5px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(16,185,129,0.8),0_0_4px_rgba(16,185,129,1)] animate-scan" />
                
                {/* Ambient pulsating interactive scanner grid overlay */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.03)_1px,transparent_1px)] bg-[size:10px_10px] opacity-75 pointer-events-none" />
              </div>


            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-300 dark:text-slate-200 gap-3 text-center px-4">
              <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center animate-pulse">
                <Landmark className="w-7 h-7 text-slate-300 dark:text-slate-700" />
              </div>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-600">
                Awaiting valid payment credentials...
              </p>
            </div>
          )}
        </div>

        {/* Customer / Transaction Details */}
        <div className="mt-6 w-full flex flex-col items-center gap-1">
          {isValid ? (
            <>
              <p className="text-lg font-bold tracking-tight line-clamp-1">
                {formData.payeeName.trim() || 'UPI Payment'}
              </p>
              
              <p className="text-xs opacity-80 font-mono line-clamp-1 max-w-xs">
                {activeTab === 'upi' ? (
                  formData.upiId.trim()
                ) : (
                  `A/C: ${formData.accountNo?.trim().slice(-4).padStart(formData.accountNo?.trim().length || 8, '•')}`
                )}
              </p>

              {formattedAmount && (
                <p className="text-3xl font-display font-extrabold mt-3 tracking-tight">
                  {formattedAmount}
                </p>
              )}

              {formData.note && (
                <p className="text-xs italic opacity-75 mt-1 max-w-[240px] line-clamp-1">
                  "{formData.note.trim()}"
                </p>
              )}

              {/* Dynamic Branding bottom banner */}
              <div className="mt-6 text-[10px] font-bold tracking-widest opacity-50 select-none uppercase">
                by Exact Pay
              </div>
            </>
          ) : (
            <div className="py-4 text-xs opacity-60">
              Please enter your UPI ID or Bank Account details to generate your scannable payment badge.
            </div>
          )}
        </div>
      </div>

      {/* Theme Picker & Pro Branding Studio */}
      {isValid && (
        <div id="theme-selector-container" className="bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/60 p-5 rounded-2xl transition-colors space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
              <Palette className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-bold uppercase tracking-wider">Customize Badge Theme</span>
            </div>
            {isPro ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold uppercase">
                <Crown className="w-3 h-3" />
                Pro Active
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenProCheckout}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <Crown className="w-3 h-3" />
                <span>Unlock Pro Themes</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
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
                  title={isLocked ? `${theme.name} (Pro — Unlock via UPI)` : theme.name}
                  className={`w-9 h-9 rounded-full cursor-pointer relative flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 focus:outline-none ${
                    theme.id === 'minimal'
                      ? 'bg-slate-200 border border-slate-400 dark:bg-slate-800'
                      : `bg-gradient-to-br ${theme.bgGradient}`
                  } ${isSelected ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-950 scale-105' : 'opacity-80 hover:opacity-100'}`}
                >
                  {isLocked ? (
                    <span className="w-4 h-4 rounded-full bg-slate-950/75 text-amber-300 flex items-center justify-center">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  ) : isSelected ? (
                    <span className={`w-1.5 h-1.5 rounded-full ${theme.id === 'minimal' ? 'bg-emerald-600' : 'bg-white'}`} />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Pro Custom Logo & HD Print Section */}
          <div className="pt-3.5 border-t border-slate-200/70 dark:border-slate-800/80">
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{customLogoDataUrl ? 'Change Brand Logo' : 'Add Brand Logo'}</span>
                    </button>
                    {customLogoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomLogoDataUrl(null);
                          if (logoInputRef.current) logoInputRef.current.value = '';
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isDownloadingHD ? 'Exporting HD...' : '2x HD Print PNG (No Watermark)'}</span>
                  </button>
                </div>
                {logoError && (
                  <p className="text-[11px] font-medium text-red-500">{logoError}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onOpenProCheckout}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 hover:from-amber-500/20 hover:to-orange-500/20 border border-amber-500/30 flex items-center justify-between gap-2 text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Crown className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Add Your Shop Logo &amp; 2x HD Print Standee
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Unlock Pro Themes + Watermark-Free PNG via Direct UPI
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-extrabold flex-shrink-0 group-hover:scale-105 transition-transform inline-flex items-center gap-1">
                    {siteConfig.originalProPriceInr > merchantConfig.proPriceInr && (
                      <span className="line-through opacity-75 font-semibold">
                        ₹{siteConfig.originalProPriceInr}
                      </span>
                    )}
                    <span>₹{merchantConfig.proPriceInr} Pro →</span>
                  </span>
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={onOpenRestorePro}
                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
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
          onClick={handleCopyLink}
          disabled={!isValid}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-semibold text-sm transition-all duration-300 shadow-sm cursor-pointer border ${
            !isValid
              ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed shadow-none'
              : copied
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-emerald-200/50'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 animate-scaleUp" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy Link</span>
            </>
          )}
        </button>

        <button
          id="btn-download-qr"
          onClick={handleDownload}
          disabled={!isValid || isDownloading}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-semibold text-sm transition-all duration-300 shadow-sm cursor-pointer ${
            !isValid
              ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 cursor-not-allowed shadow-none'
              : isDownloading
              ? 'bg-emerald-600 text-white animate-pulse'
              : 'bg-emerald-500 text-white hover:bg-emerald-600 hover:shadow-emerald-500/20 shadow-md'
          }`}
        >
          <Download className={`w-4 h-4 ${isDownloading ? 'animate-bounce' : ''}`} />
          <span>{isDownloading ? 'Saving...' : 'Download QR'}</span>
        </button>

        <button
          id="btn-share-badge"
          onClick={handleShare}
          disabled={!isValid}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-semibold text-sm transition-all duration-300 shadow-sm cursor-pointer border ${
            !isValid
              ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed shadow-none'
              : shareSuccess
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-emerald-200/50'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>{shareSuccess ? 'Copied URL!' : 'Share'}</span>
        </button>
      </div>

      {/* Raw clickable URI for developers/debug */}
      {isValid && (
        <div id="raw-upi-preview" className="text-center">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 max-w-sm mx-auto line-clamp-1 font-mono hover:line-clamp-none transition-all duration-300">
            {upiUrl}
          </p>
        </div>
      )}

    </div>
  );
}
