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
  ShieldCheck,
  Menu,
  X,
  Crown,
  RotateCcw,
  Wrench,
  Mail,
  Lock,
  ExternalLink,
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
    const nextPath =
      nextRoute === 'home' ? '/' : `/${nextRoute}`;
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
      checkUtrStatus(trackedUtr)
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

  // Typing effect phrases
  const phrases = [
    "Payment Link Generator",
    "Instant UPI QR Code",
    "Zero Payment Errors",
    "Exact Business Pay"
  ];

  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    const currentFullText = phrases[currentPhraseIndex];

    if (!isDeleting) {
      // Typing mode
      if (typedText !== currentFullText) {
        timer = setTimeout(() => {
          setTypedText(currentFullText.slice(0, typedText.length + 1));
        }, 80);
      } else {
        // Finished typing, wait then delete
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 1800);
      }
    } else {
      // Deleting mode
      if (typedText !== '') {
        timer = setTimeout(() => {
          setTypedText(currentFullText.slice(0, typedText.length - 1));
        }, 35);
      } else {
        // Finished deleting, shift index
        setIsDeleting(false);
        setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
      }
    }

    return () => clearTimeout(timer);
  }, [typedText, isDeleting, currentPhraseIndex]);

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
      // Bank Account validation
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

  // Emergency Maintenance Screen (Admin Console above always stays accessible)
  if (siteConfig.maintenanceMode) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-7 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Wrench className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
              {siteConfig.copyrightBrand}
            </p>
            <h1 className="text-xl sm:text-2xl font-display font-extrabold text-slate-900 dark:text-white">
              {siteConfig.maintenanceTitle || 'Scheduled Maintenance in Progress'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {siteConfig.maintenanceMessage}
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            {siteConfig.supportEmail && (
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-500" />
                <span>{siteConfig.supportEmail}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer pt-1"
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
    emerald: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white',
    amber: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white',
    rose: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white',
    slate: 'bg-slate-900 text-slate-100 border-b border-slate-800',
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans transition-colors duration-300">
      
      {/* Scroll Progress Line */}
      <div className="fixed top-0 left-0 w-full h-1 z-[100] pointer-events-none">
        <div 
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-75 ease-out" 
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Live Top Announcement / Offer Banner (Admin Controlled) */}
      {siteConfig.bannerEnabled && siteConfig.bannerText.trim() && !bannerDismissed && (
        <div className={`relative z-[60] px-4 py-2 text-xs font-semibold ${bannerToneClasses[siteConfig.bannerTone]}`}>
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 pr-6 text-center flex-wrap">
            <span>{siteConfig.bannerText}</span>
            {siteConfig.bannerCtaAction === 'pro' && siteConfig.bannerCtaText.trim() && (
              <button
                type="button"
                onClick={() => openPaymentModal('pro')}
                className="px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-[11px] transition-colors cursor-pointer"
              >
                {siteConfig.bannerCtaText}
              </button>
            )}
            {siteConfig.bannerCtaAction === 'generator' && siteConfig.bannerCtaText.trim() && (
              <a
                href="#payment-generator-form"
                className="px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-[11px] transition-colors"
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
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-[11px] transition-colors"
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
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/20 text-white/85 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dynamic Ambient Gradient glow for Hero background */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[550px] bg-radial from-emerald-500/10 via-teal-500/5 to-transparent pointer-events-none blur-3xl z-0" />

      {/* Main Header */}
      <header className="relative z-50 w-full bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-900 sticky top-0 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          
          {/* Brand Logo with gradient icon and Exact Pay title */}
          <a href="#" className="flex items-center gap-3.5 group">
            <div className="relative w-12 h-12 transform group-hover:scale-105 transition-all duration-300 flex items-center justify-center">
              <svg 
                viewBox="0 0 100 100" 
                className="w-full h-full text-emerald-600 dark:text-emerald-400 fill-none stroke-current"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* QR-style Outer frame with elegant gaps */}
                <g className="logo-brackets-group">
                  <path d="M 32,12 H 18 A 6,6 0 0,0 12,18 V 32" />
                  <path d="M 68,12 H 82 A 6,6 0 0,1 88,18 V 32" />
                  <path d="M 12,68 V 82 A 6,6 0 0,0 18,88 H 32" />
                  <path d="M 88,68 V 82 A 6,6 0 0,1 82,88 H 68" />
                </g>

                {/* Finder Patterns with interactive pulsating inner dots */}
                <g>
                  <rect x="20" y="20" width="16" height="16" rx="3.5" strokeWidth="5" />
                  <rect x="25" y="25" width="6" height="6" rx="1" fill="currentColor" stroke="none" className="logo-dot-tl" />
                  
                  <rect x="64" y="20" width="16" height="16" rx="3.5" strokeWidth="5" />
                  <rect x="69" y="25" width="6" height="6" rx="1" fill="currentColor" stroke="none" className="logo-dot-tr" />

                  <rect x="20" y="64" width="16" height="16" rx="3.5" strokeWidth="5" />
                  <rect x="25" y="69" width="6" height="6" rx="1" fill="currentColor" stroke="none" className="logo-dot-bl" />
                </g>

                {/* Sweeping Laser Line inside Logo SVG */}
                <line x1="12" y1="0" x2="88" y2="0" className="logo-scanner-line stroke-emerald-500 dark:stroke-emerald-400" strokeWidth="4.5" />

                {/* Center Badge with Checkmark + Upward Arrow (The Exact Pay Emblem) */}
                <g className="logo-center-group">
                  <circle cx="50" cy="50" r="17" className="stroke-teal-600 dark:stroke-teal-400 fill-white dark:fill-slate-950" strokeWidth="4.5" />
                  {/* The Checkmark that extends into an Arrow Head */}
                  <path 
                    d="M 42,50 L 47,55 L 56,43" 
                    className="stroke-emerald-500 dark:stroke-emerald-400" 
                    strokeWidth="5" 
                  />
                  {/* Arrow-head tip on the right side of the checkmark */}
                  <path 
                    d="M 50,43 H 56 V 49" 
                    className="stroke-emerald-500 dark:stroke-emerald-400" 
                    strokeWidth="4.5" 
                  />
                </g>
              </svg>
            </div>
            
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-black text-xl tracking-tight text-slate-900 dark:text-white leading-none">
                  EXACT
                </span>
                <span className="font-display font-black text-xl tracking-tight text-emerald-500 dark:text-emerald-400 leading-none">
                  PAY
                </span>
              </div>
              <span className="text-[8.5px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase mt-1 leading-none">
                Secure QR & Payments
              </span>
            </div>
          </a>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#payment-generator-form" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors duration-200">
              Generator
            </a>
            <a href="#why-exact-pay" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors duration-200">
              Why Exact Pay
            </a>
            <a href="#how-to-generate" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors duration-200">
              How It Works
            </a>
            <a href="#faq" className="hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors duration-200">
              FAQ
            </a>
          </nav>

          {/* Action Buttons (Desktop) */}
          <div className="hidden md:flex items-center gap-2.5">
            {!isPro && (
              <button
                type="button"
                onClick={() => openPaymentModal('status')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500/50 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold text-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Pro</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openPaymentModal('pro')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-bold text-xs transition-all cursor-pointer border whitespace-nowrap ${
                isPro
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 hover:bg-amber-500 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{isPro ? 'Pro Active' : 'Go Pro'}</span>
            </button>

            <PWAInstallButton variant="header" />

            <a
              href="#payment-generator-form"
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold px-5 py-2 rounded-full shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/35 transition-all duration-300 text-xs tracking-wide flex items-center gap-1 whitespace-nowrap"
            >
              Generate Free →
            </a>
            <ThemeToggle />
          </div>

          {/* Mobile Hamburguer Toggle Button */}
          <div className="flex md:hidden items-center gap-3">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-100 dark:border-slate-900 transition-colors cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 px-4 py-6 flex flex-col gap-4 text-base font-semibold animate-slideDown shadow-xl">
            <a
              href="#payment-generator-form"
              onClick={() => setMobileMenuOpen(false)}
              className="text-slate-600 dark:text-slate-300 hover:text-emerald-500 dark:hover:text-emerald-400 py-1 transition-colors text-sm"
            >
              Generator
            </a>
            <a
              href="#why-exact-pay"
              onClick={() => setMobileMenuOpen(false)}
              className="text-slate-600 dark:text-slate-300 hover:text-emerald-500 dark:hover:text-emerald-400 py-1 transition-colors text-sm"
            >
              Why Exact Pay
            </a>
            <a
              href="#how-to-generate"
              onClick={() => setMobileMenuOpen(false)}
              className="text-slate-600 dark:text-slate-300 hover:text-emerald-500 dark:hover:text-emerald-400 py-1 transition-colors text-sm"
            >
              How It Works
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="text-slate-600 dark:text-slate-300 hover:text-emerald-500 dark:hover:text-emerald-400 py-1 transition-colors text-sm"
            >
              FAQ
            </a>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-900 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openPaymentModal('pro');
                }}
                className="py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{isPro ? 'Pro Active' : 'Unlock Pro'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openPaymentModal('status');
                }}
                className="py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Pro</span>
              </button>
            </div>

            <PWAInstallButton variant="mobile" onAction={() => setMobileMenuOpen(false)} />

            <a
              href="#payment-generator-form"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold py-2.5 rounded-full shadow-lg shadow-emerald-500/20 text-xs mt-1"
            >
              Generate Free →
            </a>
          </div>
        )}

      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-6">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>No Signup • 100% Free • 100% Secure</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight min-h-[96px] sm:min-h-[120px] md:min-h-[144px]">
            Free UPI QR Code & <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 dark:from-emerald-400 dark:to-teal-500">
              {typedText}
            </span>
            <span className="inline-block ml-1 text-emerald-500 dark:text-emerald-400 animate-pulse">|</span>
          </h1>
          <p className="mt-6 text-slate-600 dark:text-slate-400 text-lg md:text-xl max-w-2xl mx-auto font-light leading-relaxed">
            Instantly generate scannable digital payment badges and direct links. Perfect for merchants, freelancers, and small businesses.
          </p>
        </div>
      </section>

      {/* Main Generator Workspace */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-24">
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

      {/* Why Exact Pay Features Grid */}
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

