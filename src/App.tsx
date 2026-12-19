import { useState, useEffect, useCallback } from 'react';
import { TabType, PaymentData, MerchantConfig, SiteConfig, UtrStatusRecord } from './types';
import ThemeToggle from './components/ThemeToggle';
import Marquee from './components/Marquee';
import GeneratorForm from './components/GeneratorForm';
import QRResult from './components/QRResult';
import WhyExactPay from './components/WhyExactPay';
import HowToGenerate from './components/HowToGenerate';
import FaqAccordion from './components/FaqAccordion';
import Footer from './components/Footer';
import UpiPaymentModal, { ModalTab } from './components/UpiPaymentModal';
import AdminDashboard from './components/AdminDashboard';
import LegalPage from './components/LegalPage';
import AboutPage from './components/AboutPage';
import PayPage from './components/PayPage';
import PWAInstallButton from './components/PWAInstallButton';
import OfflineIndicator from './components/OfflineIndicator';
import {
  DEFAULT_MERCHANT_CONFIG,
  DEFAULT_SITE_CONFIG,
  UTR_REGEX,
  checkUtrStatus,
  fetchMerchantConfig,
  fetchSiteConfig,
} from './services/paymentService';
import {
  Menu,
  X,
  Crown,
  RotateCcw,
  Wrench,
  Mail,
  Lock,
  ExternalLink,
  ArrowDownRight,
} from 'lucide-react';

const LAST_UTR_STORAGE_KEY = 'exactpay_last_utr';

type AppRoute = 'home' | 'admin' | 'about' | 'privacy' | 'terms' | 'pay';

function getRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  if (path === '/admin' || hash === '#admin') return 'admin';
  if (path === '/about' || hash === '#about') return 'about';
  if (path === '/privacy' || hash === '#privacy') return 'privacy';
  if (path === '/terms' || hash === '#terms') return 'terms';
  if (path === '/pay' || hash === '#pay') return 'pay';
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromLocation());
  const [activeTab, setActiveTab] = useState<TabType>('upi');
  const [formData, setFormData] = useState<PaymentData>({
    upiId: '',
    payeeName: '',
    amount: '',
    note: '',
    accountNo: '',
    ifsc: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValid, setIsValid] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Merchant UPI Config, Live Site Config & Firestore-Verified Pro State
  const [merchantConfig, setMerchantConfig] = useState<MerchantConfig>(DEFAULT_MERCHANT_CONFIG);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [trackedUtr, setTrackedUtr] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(LAST_UTR_STORAGE_KEY) || '';
      return UTR_REGEX.test(saved) ? saved : '';
    } catch {
      return '';
    }
  });
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalTab, setPaymentModalTab] = useState<ModalTab>('pro');

  const openPaymentModal = (tab: ModalTab) => {
    setPaymentModalTab(tab);
    setPaymentModalOpen(true);
  };

  const navigateTo = useCallback((nextRoute: AppRoute) => {
    const nextPath = nextRoute === 'home' ? '/' : `/${nextRoute}`;
    window.history.pushState({}, '', nextPath);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUtrTracked = useCallback((utr: string) => {
    if (!UTR_REGEX.test(utr)) return;
    setTrackedUtr(utr);
    try {
      window.localStorage.setItem(LAST_UTR_STORAGE_KEY, utr);
    } catch {
      // Storage unavailable
    }
  }, []);

  const handleProApproved = useCallback((record: UtrStatusRecord) => {
    if (record.status === 'approved' && record.purpose === 'pro') {
      setIsPro(true);
    }
  }, []);

  // Listen to browser back/forward for SPA routes (/admin, /privacy, /terms)
  useEffect(() => {
    const onPopState = () => setRoute(getRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  // Keep page title, canonical URL & SEO meta tags aligned with current view and live Admin SEO settings
  useEffect(() => {
    const baseTitle = siteConfig.seoTitle.trim() || 'Exact Pay — Free UPI QR Code & Payment Link Generator';
    const baseDescription =
      siteConfig.seoDescription.trim() ||
      'Create free, scannable UPI QR codes and shareable payment links in seconds. Works with GPay, PhonePe, Paytm & BHIM — 100% private and browser-based.';

    let pageTitle = baseTitle;
    let pageDescription = baseDescription;
    let canonicalUrl = 'https://exact-pay.vercel.app/';

    if (route === 'about') {
      pageTitle = 'About Exact Pay — Developed by Dinesh Padoliya';
      pageDescription =
        'Learn about Exact Pay, a free serverless UPI QR code and payment link generator designed and developed by Dinesh Padoliya.';
      canonicalUrl = 'https://exact-pay.vercel.app/about';
    } else if (route === 'privacy') {
      pageTitle = 'Privacy Policy — Exact Pay';
      pageDescription =
        'Privacy Policy for Exact Pay, developed by Dinesh Padoliya. Learn how your browser-based UPI QR inputs and optional UTR records are handled.';
      canonicalUrl = 'https://exact-pay.vercel.app/privacy';
    } else if (route === 'terms') {
      pageTitle = 'Terms of Service — Exact Pay';
      pageDescription =
        'Terms of Service for Exact Pay, a free client-side UPI QR code and payment link generator developed by Dinesh Padoliya.';
      canonicalUrl = 'https://exact-pay.vercel.app/terms';
    } else if (route === 'admin') {
      pageTitle = 'Admin Console — Exact Pay';
    } else if (route === 'pay') {
      pageTitle = 'Pay via Exact Pay';
    }

    document.title = pageTitle;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', canonicalUrl);
    }

    setMeta('meta[name="description"]', pageDescription);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', pageDescription);
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', pageDescription);
  }, [route, siteConfig.seoTitle, siteConfig.seoDescription]);

  // Load merchant UPI config, live site config, and verify any previously submitted UTR directly with Firestore
  useEffect(() => {
    fetchMerchantConfig()
      .then((cfg) => setMerchantConfig(cfg))
      .catch(() => {
        // Fallback to DEFAULT_MERCHANT_CONFIG
      });

    fetchSiteConfig()
      .then((cfg) => setSiteConfig(cfg))
      .catch(() => {
        // Fallback to DEFAULT_SITE_CONFIG
      });

    if (trackedUtr && UTR_REGEX.test(trackedUtr)) {
      checkUtrStatus(trackedUtr, { silentOffline: true })
        .then((record) => {
          if (record && record.status === 'approved' && record.purpose === 'pro') {
            setIsPro(true);
          }
        })
        .catch(() => {
          // Ignore transient lookup error on mount
        });
    }
  }, [trackedUtr]);

  // If Admin turns off Bank Account tab, force active tab back to UPI
  useEffect(() => {
    if (!siteConfig.bankTabEnabled && activeTab === 'bank') {
      setActiveTab('upi');
    }
  }, [siteConfig.bankTabEnabled, activeTab]);

  // Track scroll progress to update progress line at top of page
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = (window.scrollY / totalHeight) * 100;
        setScrollProgress(progress);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Validate the form parameters reactively as they type
  useEffect(() => {
    const nextErrors: Record<string, string> = {};
    let valid = true;

    if (activeTab === 'upi') {
      const upi = (formData.upiId || '').trim();
      if (!upi) {
        nextErrors.upiId = 'UPI ID is required';
        valid = false;
      } else if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]{2,}$/.test(upi)) {
        nextErrors.upiId = 'Enter a valid UPI ID (e.g. name@okaxis or merchant@upi)';
        valid = false;
      }
    } else {
      const acc = (formData.accountNo || '').trim();
      const ifsc = (formData.ifsc || '').trim().toUpperCase();
      const name = (formData.payeeName || '').trim();

      if (!acc) {
        nextErrors.accountNo = 'Bank account number is required';
        valid = false;
      } else if (acc.length < 9 || acc.length > 18) {
        nextErrors.accountNo = 'Account number must be between 9 and 18 digits';
        valid = false;
      }

      if (!ifsc) {
        nextErrors.ifsc = 'IFSC code is required';
        valid = false;
      } else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        nextErrors.ifsc = 'Enter a valid 11-character IFSC code (e.g. SBIN0001234)';
        valid = false;
      }

      if (!name) {
        nextErrors.payeeName = 'Payee name is required for direct bank transfers';
        valid = false;
      }
    }

    const amtStr = (formData.amount || '').trim();
    if (amtStr) {
      const parsedAmt = Number(amtStr);
      if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
        nextErrors.amount = 'Amount must be greater than ₹0';
        valid = false;
      } else if (parsedAmt > 100000) {
        nextErrors.amount = 'UPI limit allows up to ₹1,00,000 per transaction';
        valid = false;
      }
    }

    setErrors(nextErrors);
    setIsValid(valid);
  }, [formData, activeTab]);

  if (route === 'admin') {
    return (
      <AdminDashboard
        merchantConfig={merchantConfig}
        siteConfig={siteConfig}
        onMerchantConfigUpdated={setMerchantConfig}
        onSiteConfigUpdated={setSiteConfig}
        onExitAdmin={() => navigateTo('home')}
      />
    );
  }

  // Emergency Maintenance Screen
  if (siteConfig.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-3xl pop-card p-7 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#d4ff00] border-2 border-zinc-950 text-zinc-950 flex items-center justify-center shadow-[3px_3px_0px_0px_#09090b]">
            <Wrench className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold text-violet-600 dark:text-[#d4ff00]">
              {siteConfig.copyrightBrand}
            </p>
            <h1 className="text-xl sm:text-2xl font-display font-extrabold text-zinc-950 dark:text-white">
              {siteConfig.maintenanceTitle || 'Scheduled Maintenance in Progress'}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {siteConfig.maintenanceMessage}
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            {siteConfig.supportEmail && (
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl pop-btn bg-zinc-100 dark:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-zinc-100"
              >
                <Mail className="w-3.5 h-3.5 text-violet-600 dark:text-[#d4ff00]" />
                <span>{siteConfig.supportEmail}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-zinc-950 dark:hover:text-[#d4ff00] cursor-pointer pt-1"
            >
              <Lock className="w-3 h-3" />
              <span>Admin Login</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (route === 'about') {
    return (
      <AboutPage
        supportEmail={siteConfig.supportEmail}
        githubUrl={siteConfig.githubUrl}
        onNavigate={navigateTo}
      />
    );
  }

  if (route === 'privacy' || route === 'terms') {
    return (
      <LegalPage
        page={route}
        supportEmail={siteConfig.supportEmail}
        onNavigate={navigateTo}
      />
    );
  }

  if (route === 'pay') {
    return <PayPage onBackHome={() => navigateTo('home')} />;
  }

  const bannerToneClasses: Record<SiteConfig['bannerTone'], string> = {
    emerald: 'bg-[#d4ff00] text-zinc-950 border-b-2 border-zinc-950',
    amber: 'bg-amber-400 text-zinc-950 border-b-2 border-zinc-950',
    rose: 'bg-[#ff4d6d] text-white border-b-2 border-zinc-950',
    slate: 'bg-zinc-950 text-[#d4ff00] border-b-2 border-zinc-800',
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-200 relative overflow-x-hidden">
      {/* Scroll Progress Line */}
      <div className="fixed top-0 left-0 w-full h-1 z-[100] pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[#d4ff00] via-violet-500 to-[#ff4d6d] transition-all duration-75 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Live Top Announcement / Offer Banner (Admin Controlled) */}
      {siteConfig.bannerEnabled && siteConfig.bannerText.trim() && !bannerDismissed && (
        <div className={`relative z-[60] px-4 py-2 text-xs font-bold ${bannerToneClasses[siteConfig.bannerTone]}`}>
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 pr-7 text-center flex-wrap">
            <span>{siteConfig.bannerText}</span>
            {siteConfig.bannerCtaAction === 'pro' && siteConfig.bannerCtaText.trim() && (
              <button
                type="button"
                onClick={() => openPaymentModal('pro')}
                className="px-2.5 py-0.5 rounded-lg bg-zinc-950 text-[#d4ff00] font-extrabold text-[11px] transition-transform hover:scale-105 cursor-pointer whitespace-nowrap"
              >
                {siteConfig.bannerCtaText}
              </button>
            )}
            {siteConfig.bannerCtaAction === 'generator' && siteConfig.bannerCtaText.trim() && (
              <a
                href="#payment-generator-form"
                className="px-2.5 py-0.5 rounded-lg bg-zinc-950 text-[#d4ff00] font-extrabold text-[11px] transition-transform hover:scale-105 whitespace-nowrap"
              >
                {siteConfig.bannerCtaText}
              </a>
            )}
            {siteConfig.bannerCtaAction === 'url' &&
              siteConfig.bannerCtaText.trim() &&
              siteConfig.bannerCtaUrl.trim() && (
                <a
                  href={siteConfig.bannerCtaUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-zinc-950 text-[#d4ff00] font-extrabold text-[11px] transition-transform hover:scale-105 whitespace-nowrap"
                >
                  <span>{siteConfig.bannerCtaText}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
          </div>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-black/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-50 w-full bg-[#FAF9F5]/90 dark:bg-zinc-950/90 backdrop-blur-md border-b-2 border-zinc-950 dark:border-zinc-800 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark (single line, no descriptor/subtitle) */}
          <a href="#" className="flex items-center gap-2.5 group whitespace-nowrap shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#d4ff00] border-2 border-zinc-950 shadow-[2px_2px_0px_0px_#09090b] p-1 flex items-center justify-center transition-transform duration-150 group-hover:-rotate-3">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full text-zinc-950 fill-none stroke-current"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <g className="logo-brackets-group">
                  <path d="M 32,12 H 18 A 6,6 0 0,0 12,18 V 32" />
                  <path d="M 68,12 H 82 A 6,6 0 0,1 88,18 V 32" />
                  <path d="M 12,68 V 82 A 6,6 0 0,0 18,88 H 32" />
                  <path d="M 88,68 V 82 A 6,6 0 0,1 82,88 H 68" />
                </g>
                <rect x="21" y="21" width="14" height="14" rx="3" strokeWidth="5.5" />
                <rect x="65" y="21" width="14" height="14" rx="3" strokeWidth="5.5" />
                <rect x="21" y="65" width="14" height="14" rx="3" strokeWidth="5.5" />
                <g className="logo-center-group">
                  <circle cx="50" cy="50" r="16" className="stroke-zinc-950 fill-white" strokeWidth="5" />
                  <path d="M 43,50 L 48,55 L 57,44" className="stroke-violet-600" strokeWidth="5.5" />
                </g>
              </svg>
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-zinc-950 dark:text-white">
              EXACT <span className="text-violet-600 dark:text-[#d4ff00]">PAY</span>
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            <a
              href="#payment-generator-form"
              className="hover:text-zinc-950 dark:hover:text-[#d4ff00] underline-offset-4 hover:underline decoration-2 decoration-[#d4ff00] transition-colors whitespace-nowrap shrink-0"
            >
              Generator
            </a>
            <a
              href="#why-exact-pay"
              className="hover:text-zinc-950 dark:hover:text-[#d4ff00] underline-offset-4 hover:underline decoration-2 decoration-[#d4ff00] transition-colors whitespace-nowrap shrink-0"
            >
              Why Exact Pay
            </a>
            <a
              href="#how-to-generate"
              className="hover:text-zinc-950 dark:hover:text-[#d4ff00] underline-offset-4 hover:underline decoration-2 decoration-[#d4ff00] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#faq"
              className="hover:text-zinc-950 dark:hover:text-[#d4ff00] underline-offset-4 hover:underline decoration-2 decoration-[#d4ff00] transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          {/* Zone 3: Primary Action & Theme Toggle */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openPaymentModal('pro')}
              className={`pop-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0 ${
                isPro
                  ? 'bg-emerald-400 text-zinc-950'
                  : 'bg-[#d4ff00] text-zinc-950 hover:bg-[#e1ff4d]'
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>{isPro ? 'Pro Active' : 'Go Pro'}</span>
            </button>
            <ThemeToggle />
          </div>

          {/* Mobile Hamburger Toggle */}
          <div className="flex md:hidden items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-10 h-10 flex items-center justify-center rounded-xl border-2 border-zinc-950 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#d4ff00] cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t-2 border-zinc-950 dark:border-zinc-800 bg-[#FAF9F5] dark:bg-zinc-950 px-4 py-5 flex flex-col gap-3.5 text-sm font-bold animate-slideDown">
            <a
              href="#payment-generator-form"
              onClick={() => setMobileMenuOpen(false)}
              className="text-zinc-800 dark:text-zinc-200 hover:text-violet-600 dark:hover:text-[#d4ff00] py-1"
            >
              Generator
            </a>
            <a
              href="#why-exact-pay"
              onClick={() => setMobileMenuOpen(false)}
              className="text-zinc-800 dark:text-zinc-200 hover:text-violet-600 dark:hover:text-[#d4ff00] py-1"
            >
              Why Exact Pay
            </a>
            <a
              href="#how-to-generate"
              onClick={() => setMobileMenuOpen(false)}
              className="text-zinc-800 dark:text-zinc-200 hover:text-violet-600 dark:hover:text-[#d4ff00] py-1"
            >
              How It Works
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="text-zinc-800 dark:text-zinc-200 hover:text-violet-600 dark:hover:text-[#d4ff00] py-1"
            >
              FAQ
            </a>

            <div className="pt-3 border-t-2 border-zinc-200 dark:border-zinc-800 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openPaymentModal('pro');
                }}
                className="pop-btn py-2.5 px-3 rounded-xl bg-[#d4ff00] text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{isPro ? 'Pro Active' : 'Go Pro'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openPaymentModal('status');
                }}
                className="pop-btn py-2.5 px-3 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Pro</span>
              </button>
            </div>

            <PWAInstallButton variant="mobile" onAction={() => setMobileMenuOpen(false)} />
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10 sm:pb-12 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Unboxed clean metadata eyebrow */}
          <p className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400 tracking-tight mb-4">
            <span>Zero Signup</span>
            <span className="mx-2 text-violet-600 dark:text-[#d4ff00]" aria-hidden="true">·</span>
            <span>100% Browser-Based</span>
            <span className="mx-2 text-violet-600 dark:text-[#d4ff00]" aria-hidden="true">·</span>
            <span>NPCI UPI Standard</span>
          </p>

          <h1
            className="font-display font-extrabold text-zinc-950 dark:text-white tracking-tight leading-[1.12] text-balance"
            style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.85rem)' }}
          >
            Drop Instant UPI QRs{' '}
            <span className="inline-block bg-[#d4ff00] text-zinc-950 px-3 sm:px-4 py-0.5 sm:py-1 rounded-2xl border-2 border-zinc-950 shadow-[4px_4px_0px_0px_#09090b] -rotate-1 mt-1.5 sm:mt-0 whitespace-nowrap">
              &amp; Payment Links
            </span>
          </h1>

          <p className="mt-5 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Create bold, scannable UPI QR cards and shareable pay links in seconds. Zero fees, zero data tracking—built for creators, indie shops, and split-bill squads.
          </p>

          {/* Secondary Utility Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#payment-generator-form"
              className="pop-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm whitespace-nowrap shrink-0"
            >
              <span>Create QR Now</span>
              <ArrowDownRight className="w-4 h-4" />
            </a>

            {!isPro && (
              <button
                type="button"
                onClick={() => openPaymentModal('status')}
                className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold text-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 text-violet-600 dark:text-[#d4ff00]" />
                <span>Restore Pro (UTR)</span>
              </button>
            )}

            <PWAInstallButton variant="header" />
          </div>
        </div>
      </section>

      {/* Main Generator Workspace */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Side (Column span 7) */}
          <div className="lg:col-span-7">
            <GeneratorForm
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              formData={formData}
              setFormData={setFormData}
              errors={errors}
              bankTabEnabled={siteConfig.bankTabEnabled}
            />
          </div>

          {/* QR & Action Output Side (Column span 5) */}
          <div className="lg:col-span-5">
            <QRResult
              activeTab={activeTab}
              formData={formData}
              isValid={isValid}
              isPro={isPro}
              merchantConfig={merchantConfig}
              siteConfig={siteConfig}
              onOpenProCheckout={() => openPaymentModal('pro')}
              onOpenRestorePro={() => openPaymentModal('status')}
            />
          </div>
        </div>
      </main>

      {/* Infinite scrolling brand marquee */}
      <Marquee />

      {/* Why Exact Pay Asymmetric Bento Grid */}
      <WhyExactPay />

      {/* Step by Step Generation Guide */}
      <HowToGenerate />

      {/* FAQ Accordion Support */}
      <FaqAccordion />

      {/* Footer */}
      <Footer
        siteConfig={siteConfig}
        onOpenPro={() => openPaymentModal('pro')}
        onOpenRestorePro={() => openPaymentModal('status')}
        onOpenAdmin={() => navigateTo('admin')}
        onOpenAbout={() => navigateTo('about')}
        onOpenPrivacy={() => navigateTo('privacy')}
        onOpenTerms={() => navigateTo('terms')}
      />

      {/* Dynamic UPI QR & 12-Digit UTR Verification Modal */}
      <UpiPaymentModal
        isOpen={paymentModalOpen}
        initialTab={paymentModalTab}
        isPro={isPro}
        merchantConfig={merchantConfig}
        siteConfig={siteConfig}
        trackedUtr={trackedUtr}
        onClose={() => setPaymentModalOpen(false)}
        onUtrTracked={handleUtrTracked}
        onProApproved={handleProApproved}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
