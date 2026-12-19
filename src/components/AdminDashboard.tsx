import { FormEvent, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import QRCode from 'qrcode';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Copy,
  Check,
  ArrowLeft,
  LogOut,
  Crown,
  IndianRupee,
  Settings,
  AlertTriangle,
  Loader2,
  Lock,
  ExternalLink,
  Megaphone,
  Sliders,
  Download,
  Trash2,
  UserPlus,
  StickyNote,
  Wrench,
  Sparkles,
  RefreshCw,
  Globe,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase';
import {
  BannerCtaAction,
  BannerTone,
  MerchantConfig,
  PaymentRequestRecord,
  PaymentStatus,
  SiteConfig,
} from '../types';
import {
  buildMerchantUpiUri,
  deletePaymentRequest,
  formatFirestoreTimestamp,
  generateManualPassUtr,
  grantManualProPass,
  reviewPaymentRequest,
  saveMerchantConfig,
  savePaymentAdminNote,
  saveSiteConfig,
  subscribeAdminPaymentRequests,
} from '../services/paymentService';
import { qrThemes } from '../utils';

interface AdminDashboardProps {
  merchantConfig: MerchantConfig;
  siteConfig: SiteConfig;
  onMerchantConfigUpdated: (next: MerchantConfig) => void;
  onSiteConfigUpdated: (next: SiteConfig) => void;
  onExitAdmin: () => void;
}

type AdminSection = 'requests' | 'merchant' | 'site' | 'controls';

const REJECT_PRESETS = [
  'UTR not found in bank statement',
  'Payment amount mismatch',
  'Duplicate or invalid UTR reference',
];

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function mapAdminAuthError(err: unknown): { message: string; isUnauthorizedDomain: boolean } {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/unauthorized-domain' || raw.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      message: `Domain "${host}" is not authorized in Firebase Authentication. Add this domain under Firebase Console -> Authentication -> Settings -> Authorized domains.`,
      isUnauthorizedDomain: true,
    };
  }
  if (code === 'auth/popup-blocked' || raw.includes('popup-blocked')) {
    return {
      message: 'Browser blocked the Google Sign-In popup. Please allow popups for this site and try again.',
      isUnauthorizedDomain: false,
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      message: 'Google Sign-In popup was closed before finishing. Please try again.',
      isUnauthorizedDomain: false,
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      message: 'Google Sign-In provider is not enabled in Firebase Console -> Authentication -> Sign-in method.',
      isUnauthorizedDomain: false,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: 'Network error while signing in. Please check your internet connection and try again.',
      isUnauthorizedDomain: false,
    };
  }
  return {
    message: raw || 'Google sign-in failed. Please try again.',
    isUnauthorizedDomain: false,
  };
}

export default function AdminDashboard({
  merchantConfig,
  siteConfig,
  onMerchantConfigUpdated,
  onSiteConfigUpdated,
  onExitAdmin,
}: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isUnauthorizedDomainErr, setIsUnauthorizedDomainErr] = useState(false);
  const [domainCopied, setDomainCopied] = useState(false);

  const [activeSection, setActiveSection] = useState<AdminSection>('requests');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [requests, setRequests] = useState<PaymentRequestRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);
  const [actionBusyUtr, setActionBusyUtr] = useState<string | null>(null);
  const [rejectingUtr, setRejectingUtr] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Private admin note editor state
  const [editingNoteUtr, setEditingNoteUtr] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Inline delete confirmation state
  const [confirmDeleteUtr, setConfirmDeleteUtr] = useState<string | null>(null);

  // Manual Pro Pass drawer state
  const [showManualPro, setShowManualPro] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualContact, setManualContact] = useState('');
  const [manualUtr, setManualUtr] = useState(() => generateManualPassUtr());
  const [manualAmount, setManualAmount] = useState('0');
  const [manualNote, setManualNote] = useState('Complimentary Pro pass');
  const [manualBusy, setManualBusy] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [issuedPass, setIssuedPass] = useState<{ utr: string; requestCode: string } | null>(null);

  // Merchant settings form
  const [upiId, setUpiId] = useState(merchantConfig.upiId);
  const [payeeName, setPayeeName] = useState(merchantConfig.payeeName);
  const [proPriceInr, setProPriceInr] = useState(String(merchantConfig.proPriceInr));
  const [previewQr, setPreviewQr] = useState('');

  // Live Site CMS & Feature Controls draft
  const [siteDraft, setSiteDraft] = useState<SiteConfig>(siteConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    setUpiId(merchantConfig.upiId);
    setPayeeName(merchantConfig.payeeName);
    setProPriceInr(String(merchantConfig.proPriceInr));
  }, [merchantConfig]);

  useEffect(() => {
    setSiteDraft(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAuthorizedAdmin = Boolean(
    user &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      user.emailVerified
  );

  // Live Firestore feed of incoming UTR payment requests (only when Admin is authenticated)
  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) {
      setRequests([]);
      return;
    }

    setDataError(null);
    const unsub = subscribeAdminPaymentRequests(
      (list) => setRequests(list),
      (err) => {
        setDataError(err.message || 'Could not load payment requests.');
      }
    );
    return unsub;
  }, [authReady, isAuthorizedAdmin]);

  // Live QR preview inside Merchant & Pro tab
  useEffect(() => {
    if (activeSection !== 'merchant') return;
    const price = Number(proPriceInr) || 49;
    const uri = buildMerchantUpiUri(
      { upiId: upiId.trim(), payeeName: payeeName.trim(), proPriceInr: price },
      price,
      siteDraft.proPaymentNote || 'Exact Pay Pro Unlock'
    );
    QRCode.toDataURL(uri, { width: 220, margin: 1 })
      .then(setPreviewQr)
      .catch(() => setPreviewQr(''));
  }, [activeSection, upiId, payeeName, proPriceInr, siteDraft.proPaymentNote]);

  const stats = useMemo(() => {
    let pendingCount = 0;
    let approvedRevenue = 0;
    let approvedProCount = 0;

    for (const r of requests) {
      if (r.status === 'pending') pendingCount++;
      if (r.status === 'approved') {
        approvedRevenue += Number(r.amount) || 0;
        if (r.purpose === 'pro') approvedProCount++;
      }
    }

    return { pendingCount, approvedRevenue, approvedProCount };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.utr.toLowerCase().includes(q) ||
        r.requestCode.toLowerCase().includes(q) ||
        r.payerName.toLowerCase().includes(q) ||
        r.contact.toLowerCase().includes(q) ||
        (r.adminNote || '').toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, searchQuery]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsUnauthorizedDomainErr(false);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const mapped = mapAdminAuthError(err);
      setAuthError(mapped.message);
      setIsUnauthorizedDomainErr(mapped.isUnauthorizedDomain);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchGoogleAccount = async () => {
    setAuthError(null);
    setIsUnauthorizedDomainErr(false);
    setAuthLoading(true);
    try {
      await signOut(auth);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const mapped = mapAdminAuthError(err);
      setAuthError(mapped.message);
      setIsUnauthorizedDomainErr(mapped.isUnauthorizedDomain);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCopyUtr = async (utr: string) => {
    try {
      await navigator.clipboard.writeText(utr);
      setCopiedUtr(utr);
      setTimeout(() => setCopiedUtr(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleApprove = async (utr: string) => {
    if (!user?.email) return;
    setActionBusyUtr(utr);
    setDataError(null);
    try {
      await reviewPaymentRequest({
        utr,
        decision: 'approved',
        adminEmail: user.email,
      });
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to approve request.');
    } finally {
      setActionBusyUtr(null);
    }
  };

  const handleConfirmReject = async (utr: string) => {
    if (!user?.email) return;
    setActionBusyUtr(utr);
    setDataError(null);
    try {
      await reviewPaymentRequest({
        utr,
        decision: 'rejected',
        adminEmail: user.email,
        rejectionReason: rejectReason.trim() || 'UTR not found in bank statement',
      });
      setRejectingUtr(null);
      setRejectReason('');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to reject request.');
    } finally {
      setActionBusyUtr(null);
    }
  };

  const handleSaveAdminNote = async (utr: string) => {
    setActionBusyUtr(utr);
    setDataError(null);
    try {
      await savePaymentAdminNote(utr, noteDraft);
      setEditingNoteUtr(null);
      setNoteDraft('');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to save admin note.');
    } finally {
      setActionBusyUtr(null);
    }
  };

  const handleDeleteUtr = async (utr: string) => {
    setActionBusyUtr(utr);
    setDataError(null);
    try {
      await deletePaymentRequest(utr);
      setConfirmDeleteUtr(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete request.');
    } finally {
      setActionBusyUtr(null);
    }
  };

  const handleGrantManualPro = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;
    setManualError(null);
    setIssuedPass(null);
    setManualBusy(true);
    try {
      const result = await grantManualProPass({
        payerName: manualName,
        contact: manualContact || user.email,
        utr: manualUtr,
        amount: Number(manualAmount) || 0,
        adminEmail: user.email,
        upiIdPaidTo: merchantConfig.upiId,
        adminNote: manualNote,
      });
      setIssuedPass(result);
      setManualName('');
      setManualContact('');
      setManualUtr(generateManualPassUtr());
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Could not issue manual Pro pass.');
    } finally {
      setManualBusy(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredRequests.length === 0) return;
    const headers = [
      'Request Code',
      '12-Digit UTR',
      'Payer Name',
      'Contact',
      'Purpose',
      'Amount (INR)',
      'UPI Paid To',
      'Status',
      'Admin Note',
      'Rejection Reason',
      'Reviewed By',
      'Created At',
    ];
    const rows = filteredRequests.map((r) => [
      escapeCsvCell(r.requestCode),
      escapeCsvCell(r.utr),
      escapeCsvCell(r.payerName),
      escapeCsvCell(r.contact),
      escapeCsvCell(r.purpose),
      escapeCsvCell(r.amount),
      escapeCsvCell(r.upiIdPaidTo),
      escapeCsvCell(r.status),
      escapeCsvCell(r.adminNote || ''),
      escapeCsvCell(r.rejectionReason || ''),
      escapeCsvCell(r.reviewedBy || ''),
      escapeCsvCell(formatFirestoreTimestamp(r.createdAt)),
    ]);

    const csv = [headers.map(escapeCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `exactpay_utr_requests_${statusFilter}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveMerchantAndPro = async (e: FormEvent) => {
    e.preventDefault();
    setConfigError(null);
    setConfigMsg(null);
    setSavingConfig(true);
    try {
      const nextMerchant: MerchantConfig = {
        upiId: upiId.trim(),
        payeeName: payeeName.trim(),
        proPriceInr: Math.round(Number(proPriceInr)),
      };
      await saveMerchantConfig(nextMerchant);
      const savedSite = await saveSiteConfig(siteDraft);
      onMerchantConfigUpdated(nextMerchant);
      onSiteConfigUpdated(savedSite);
      setConfigMsg('Merchant UPI, Discount & Pro Card settings saved and live!');
      setTimeout(() => setConfigMsg(null), 3500);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveSiteDraft = async (e: FormEvent, successMessage: string) => {
    e.preventDefault();
    setConfigError(null);
    setConfigMsg(null);
    setSavingConfig(true);
    try {
      const savedSite = await saveSiteConfig(siteDraft);
      onSiteConfigUpdated(savedSite);
      setConfigMsg(successMessage);
      setTimeout(() => setConfigMsg(null), 3500);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const toggleThemeProLock = (themeId: string) => {
    setSiteDraft((prev) => {
      const exists = prev.proLockedThemeIds.includes(themeId);
      const nextLocked = exists
        ? prev.proLockedThemeIds.filter((id) => id !== themeId)
        : [...prev.proLockedThemeIds, themeId];
      return { ...prev, proLockedThemeIds: nextLocked };
    });
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
      </div>
    );
  }

  // Gate: Google-Only Admin Sign-In Screen
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-7 sm:p-8 text-center space-y-6">
          <div className="space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                Exact Pay • Merchant Desk
              </p>
              <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white mt-1">
                Admin Console Login
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Sign in with your verified Admin Google account to approve UPI UTR payments and control live website settings.
              </p>
            </div>
          </div>

          {user && !isAuthorizedAdmin && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 space-y-3">
              <p className="font-bold">Access Denied</p>
              <p>
                Signed in as <span className="font-mono break-all font-semibold">{user.email}</span>, which does not have administrator privileges.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleSwitchGoogleAccount}
                  disabled={authLoading}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  {authLoading ? 'Switching...' : 'Switch Google Account'}
                </button>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {authError && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 text-left space-y-2">
              <p className="font-medium leading-relaxed">{authError}</p>
              {isUnauthorizedDomainErr && typeof window !== 'undefined' && (
                <div className="pt-2 border-t border-red-200/70 dark:border-red-900/40 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="text-[11px] font-mono bg-red-100 dark:bg-red-900/50 px-2 py-1 rounded break-all">
                      {window.location.hostname}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.hostname);
                        setDomainCopied(true);
                        setTimeout(() => setDomainCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      {domainCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{domainCopied ? 'Copied!' : 'Copy Domain'}</span>
                    </button>
                  </div>
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-700 dark:text-red-300 underline hover:opacity-80"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Firebase Console ({firebaseConfig.projectId}) → Authorized Domains</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {!user && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>{authLoading ? 'Signing In...' : 'Sign in with Google'}</span>
            </button>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Exact Pay Generator</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const proPreviewTheme =
    qrThemes.find((t) => t.id === siteDraft.proQrThemeId) || qrThemes[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-x-hidden">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="Back to Exact Pay"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>Exact Pay Admin</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase">
                  Live Control
                </span>
                {siteConfig.maintenanceMode && (
                  <span className="px-2 py-0.5 rounded-md bg-red-500/15 text-red-600 dark:text-red-400 text-[10px] font-bold uppercase">
                    Maintenance ON
                  </span>
                )}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                UTR Verification, Merchant UPI, Banner, Pricing & Site Controls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-block px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-600 dark:text-slate-300">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-400 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-red-500 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* KPI Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
              <span>Pending Review</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-amber-600 dark:text-amber-400">
              {stats.pendingCount}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
              <span>Approved Revenue</span>
              <IndianRupee className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-emerald-600 dark:text-emerald-400">
              ₹{stats.approvedRevenue.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
              <span>Pro Unlocks</span>
              <Crown className="w-4 h-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              {stats.approvedProCount}
            </p>
          </div>
        </div>

        {/* 4-Tab Section Switcher */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setActiveSection('requests');
              setConfigMsg(null);
              setConfigError(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'requests'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            UTR Requests ({requests.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection('merchant');
              setConfigMsg(null);
              setConfigError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'merchant'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Merchant & Pro</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection('site');
              setConfigMsg(null);
              setConfigError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'site'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Banner, Footer &amp; SEO</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection('controls');
              setConfigMsg(null);
              setConfigError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'controls'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Tabs, Themes & Maintenance</span>
          </button>
        </div>

        {dataError && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 font-medium">
            {dataError}
          </div>
        )}

        {configError && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 font-medium">
            {configError}
          </div>
        )}

        {configMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{configMsg}</span>
          </div>
        )}

        {/* TAB 1: UTR REQUESTS + POWER TOOLS */}
        {activeSection === 'requests' && (
          <div className="space-y-4">
            {/* Filter Bar, Search & Power Tool Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5">
                {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search UTR, Name, Note..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowManualPro((v) => !v);
                      setManualError(null);
                      setIssuedPass(null);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Manual Pro Pass</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={filteredRequests.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-emerald-500 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Manual Pro Pass Generator Card */}
            {showManualPro && (
              <form
                onSubmit={handleGrantManualPro}
                className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Crown className="w-4 h-4 text-amber-500" />
                      <span>Grant Manual Pro Pass (No Payment Required)</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Generate an instantly approved 12-digit pass UTR to share with friends, VIPs, or offline payers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowManualPro(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {manualError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
                    {manualError}
                  </div>
                )}

                {issuedPass && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                    <div>
                      <strong>Pro Pass Issued!</strong> Share this 12-digit UTR for <em>Restore Pro</em>:{' '}
                      <code className="font-mono font-extrabold text-sm">{issuedPass.utr}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyUtr(issuedPass.utr)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedUtr === issuedPass.utr ? 'Copied!' : 'Copy Pass UTR'}</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Recipient Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Email or Mobile
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={manualContact}
                      onChange={(e) => setManualContact(e.target.value)}
                      placeholder="Defaults to admin email"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      12-Digit Pass UTR *
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        required
                        maxLength={12}
                        value={manualUtr}
                        onChange={(e) => setManualUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setManualUtr(generateManualPassUtr())}
                        title="Generate random 12-digit pass UTR"
                        className="px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-500 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Recorded Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={manualAmount}
                      onChange={(e) => setManualAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    type="text"
                    maxLength={300}
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    placeholder="Private admin note (e.g. Friend / Cash received)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={manualBusy || manualUtr.length !== 12}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {manualBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crown className="w-3.5 h-3.5" />}
                    <span>Issue Approved Pro Pass</span>
                  </button>
                </div>
              </form>
            )}

            {/* Requests List */}
            {filteredRequests.length === 0 ? (
              <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center">
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                  No {statusFilter === 'all' ? '' : statusFilter} payment requests found.
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  New UTR submissions from Exact Pay appear here automatically in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => {
                  const isBusy = actionBusyUtr === req.utr;
                  const underpaidPro =
                    req.purpose === 'pro' &&
                    Number(req.amount) > 0 &&
                    Number(req.amount) < merchantConfig.proPriceInr;

                  return (
                    <div
                      key={req.utr}
                      className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              <Crown className="w-3 h-3" />
                              <span>Pro Unlock</span>
                            </span>

                            <span className="text-base font-display font-extrabold text-slate-900 dark:text-white">
                              {Number(req.amount) === 0
                                ? '₹0 (Manual Pass)'
                                : `₹${Number(req.amount).toLocaleString('en-IN')}`}
                            </span>

                            {underpaidPro && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/15 text-red-600 dark:text-red-400 text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3" />
                                Below ₹{merchantConfig.proPriceInr} Pro Price
                              </span>
                            )}

                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                req.status === 'approved'
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  : req.status === 'rejected'
                                  ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {req.status}
                            </span>

                            <span className="text-[11px] font-mono text-slate-400">
                              {req.requestCode}
                            </span>
                          </div>

                          {/* 12-Digit UTR Highlight Row */}
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              UTR:
                            </span>
                            <code className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-mono font-extrabold tracking-wider text-slate-900 dark:text-emerald-300">
                              {req.utr}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyUtr(req.utr)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              {copiedUtr === req.utr ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-500" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy UTR</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              <strong className="text-slate-700 dark:text-slate-200">
                                {req.payerName}
                              </strong>
                            </span>
                            <span>{req.contact}</span>
                            <span className="font-mono text-[11px]">To: {req.upiIdPaidTo}</span>
                            <span>{formatFirestoreTimestamp(req.createdAt)}</span>
                          </div>

                          {req.adminNote && (
                            <p className="text-xs text-sky-600 dark:text-sky-400 font-medium flex items-center gap-1.5">
                              <StickyNote className="w-3.5 h-3.5 shrink-0" />
                              <span>Admin Note: {req.adminNote}</span>
                            </p>
                          )}

                          {req.status === 'rejected' && req.rejectionReason && (
                            <p className="text-xs text-red-500 font-medium">
                              Reason: {req.rejectionReason}
                            </p>
                          )}
                        </div>

                        {/* Admin Approve / Reject / Note / Delete Buttons */}
                        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                          {req.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleApprove(req.utr)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Approve</span>
                            </button>
                          )}
                          {req.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingUtr(rejectingUtr === req.utr ? null : req.utr);
                                setRejectReason('');
                              }}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 hover:bg-red-600 text-red-600 dark:text-red-400 hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (editingNoteUtr === req.utr) {
                                setEditingNoteUtr(null);
                              } else {
                                setEditingNoteUtr(req.utr);
                                setNoteDraft(req.adminNote || '');
                              }
                            }}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="Add or edit private admin note"
                          >
                            <StickyNote className="w-3.5 h-3.5 text-sky-500" />
                            <span>Note</span>
                          </button>

                          {confirmDeleteUtr === req.utr ? (
                            <div className="inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 px-2 py-1 rounded-xl">
                              <button
                                type="button"
                                onClick={() => handleDeleteUtr(req.utr)}
                                disabled={isBusy}
                                className="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Delete?
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUtr(null)}
                                className="px-2 py-1 text-[11px] font-semibold text-slate-500 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUtr(req.utr)}
                              disabled={isBusy}
                              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-500 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                              title="Delete UTR request"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Inline Private Admin Note Editor */}
                      {editingNoteUtr === req.utr && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            maxLength={300}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Private note (only visible to Admin)..."
                            className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveAdminNote(req.utr)}
                            disabled={isBusy}
                            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Save Note
                          </button>
                        </div>
                      )}

                      {/* Inline Rejection Reason Drawer */}
                      {rejectingUtr === req.utr && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {REJECT_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setRejectReason(preset)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              maxLength={200}
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Optional rejection reason shown to user..."
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleConfirmReject(req.utr)}
                              disabled={isBusy}
                              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MERCHANT UPI, DISCOUNT & PRO PAYMENT CARD */}
        {activeSection === 'merchant' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveMerchantAndPro}
              className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5"
            >
              <div>
                <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
                  Merchant UPI, Discount & Pro Card
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Control receiving UPI details, strike-through offer pricing, and how the Pro payment QR appears.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Merchant UPI ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="hellodinesh@nyes"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Merchant Payee Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    placeholder="Dinesh (Exact Pay)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Pricing & Strike-through Discount (Item 2) */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Pro Pricing & Discount Display
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                      Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      required
                      value={proPriceInr}
                      onChange={(e) => setProPriceInr(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                      Original Price (Strike-through)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={siteDraft.originalProPriceInr}
                      onChange={(e) =>
                        setSiteDraft((p) => ({
                          ...p,
                          originalProPriceInr: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      placeholder="e.g. 199 (0 hides)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                      Discount Badge Text
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={siteDraft.discountBadgeText}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, discountBadgeText: e.target.value }))
                      }
                      placeholder="e.g. 75% OFF"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Pro Payment Card Customization (Item 4) */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Pro Payment QR Card Settings
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                      Pro QR Download Theme
                    </label>
                    <select
                      value={siteDraft.proQrThemeId}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, proQrThemeId: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    >
                      {qrThemes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                      UPI Payment Note (max 60)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={siteDraft.proPaymentNote}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, proPaymentNote: e.target.value }))
                      }
                      placeholder="Exact Pay Pro Unlock"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Helper Note Under Pro QR (max 200)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={siteDraft.proInstructions}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, proInstructions: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingConfig && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Merchant & Pro Settings</span>
              </button>
            </form>

            {/* Live QR & Offer Preview */}
            <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm text-center space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Live Pro Payment Card Preview
              </span>
              <div
                className={`p-5 rounded-2xl mx-auto max-w-xs space-y-3 shadow-lg ${
                  proPreviewTheme.id === 'minimal'
                    ? 'bg-slate-50 border border-slate-200 text-slate-900'
                    : `bg-gradient-to-b ${proPreviewTheme.bgGradient} text-white`
                }`}
              >
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {siteDraft.originalProPriceInr > (Number(proPriceInr) || 49) && (
                    <span className="text-xs line-through opacity-75">
                      ₹{siteDraft.originalProPriceInr}
                    </span>
                  )}
                  <span className="text-xl font-display font-extrabold">
                    ₹{Number(proPriceInr) || 49}
                  </span>
                  {siteDraft.discountBadgeText.trim() && (
                    <span className="px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-extrabold uppercase">
                      {siteDraft.discountBadgeText.trim()}
                    </span>
                  )}
                </div>

                <div className="w-44 h-44 mx-auto rounded-2xl bg-white p-2.5 shadow-sm flex items-center justify-center">
                  {previewQr ? (
                    <img src={previewQr} alt="Merchant QR Preview" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">Enter valid UPI ID</span>
                  )}
                </div>

                <p className="font-mono text-xs font-bold opacity-95 break-all">
                  {upiId || 'hellodinesh@nyes'}
                </p>
                <p className="text-[11px] opacity-80">
                  {payeeName || 'Dinesh (Exact Pay)'} • &ldquo;{siteDraft.proPaymentNote || 'Exact Pay Pro Unlock'}&rdquo;
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TOP OFFER BANNER & FOOTER/CONTACT CMS */}
        {activeSection === 'site' && (
          <form
            onSubmit={(e) => handleSaveSiteDraft(e, 'Top Banner, Footer & SEO settings saved!')}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start"
          >
            {/* Card 1: Top Offer / Notice Banner (Item 1) */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-emerald-500" />
                    <span>Top Offer / Notice Banner</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Displays a live strip at the very top of Exact Pay.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.bannerEnabled}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, bannerEnabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {siteDraft.bannerEnabled ? 'Enabled' : 'Hidden'}
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                  Banner Message (max 160 chars)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={siteDraft.bannerText}
                  onChange={(e) => setSiteDraft((p) => ({ ...p, bannerText: e.target.value }))}
                  placeholder="🎉 Launch Offer: Lifetime Pro sirf ₹49 me!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Banner Color
                  </label>
                  <select
                    value={siteDraft.bannerTone}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, bannerTone: e.target.value as BannerTone }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="emerald">Emerald Green</option>
                    <option value="amber">Amber / Gold Offer</option>
                    <option value="rose">Rose / Alert</option>
                    <option value="slate">Dark Slate</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Button Click Action
                  </label>
                  <select
                    value={siteDraft.bannerCtaAction}
                    onChange={(e) =>
                      setSiteDraft((p) => ({
                        ...p,
                        bannerCtaAction: e.target.value as BannerCtaAction,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="none">No Button</option>
                    <option value="pro">Open Go Pro Modal</option>
                    <option value="generator">Scroll to QR Generator</option>
                    <option value="url">Open External Link</option>
                  </select>
                </div>
              </div>

              {siteDraft.bannerCtaAction !== 'none' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                      Button Label (max 40)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={siteDraft.bannerCtaText}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, bannerCtaText: e.target.value }))
                      }
                      placeholder="Unlock Pro →"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  {siteDraft.bannerCtaAction === 'url' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                        External Link URL
                      </label>
                      <input
                        type="url"
                        maxLength={200}
                        value={siteDraft.bannerCtaUrl}
                        onChange={(e) =>
                          setSiteDraft((p) => ({ ...p, bannerCtaUrl: e.target.value }))
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Card 2: Footer, GitHub & Support Contact (Item 6) */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  <span>Footer, Social Link & Support Email</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Updates footer text, GitHub link, copyright brand, and legal contact email live.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                  Footer Brand Description (10–300 chars)
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={300}
                  value={siteDraft.footerDescription}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, footerDescription: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Support & Legal Email *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={100}
                    value={siteDraft.supportEmail}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, supportEmail: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    GitHub / Social URL (empty hides)
                  </label>
                  <input
                    type="url"
                    maxLength={200}
                    value={siteDraft.githubUrl}
                    onChange={(e) => setSiteDraft((p) => ({ ...p, githubUrl: e.target.value }))}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Copyright Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={siteDraft.copyrightBrand}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, copyrightBrand: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Footer Badge Text
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={siteDraft.footerBadgeText}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, footerBadgeText: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Live SEO Meta Control (Item 15) */}
            <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-500" />
                  <span>Live SEO Title &amp; Meta Description</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Updates browser tab title, meta description, OpenGraph, and Twitter card tags live without editing code.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold uppercase text-slate-500">
                      SEO Page Title (2–70 chars) *
                    </label>
                    <span className="text-[10px] font-mono text-slate-400">
                      {siteDraft.seoTitle.length}/70
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={70}
                    value={siteDraft.seoTitle}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, seoTitle: e.target.value }))
                    }
                    placeholder="Exact Pay — Free UPI QR Code Generator"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold uppercase text-slate-500">
                      Meta Description (10–160 chars) *
                    </label>
                    <span className="text-[10px] font-mono text-slate-400">
                      {siteDraft.seoDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    required
                    minLength={10}
                    maxLength={160}
                    value={siteDraft.seoDescription}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, seoDescription: e.target.value }))
                    }
                    placeholder="Free UPI QR code & payment link generator..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                <strong>Note:</strong> Ye changes live browser tab aur JS-enabled crawlers me turant dikhte hain. Google Search result turant badalne ke liye <strong>Google Search Console → URL Inspection → Request Indexing</strong> karein (Google cache refresh hone me kuch din lag sakte hain).
              </div>
            </div>

            <div className="lg:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingConfig && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Banner, Footer &amp; SEO Settings</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: TABS, THEMES & EMERGENCY MAINTENANCE MODE */}
        {activeSection === 'controls' && (
          <form
            onSubmit={(e) => handleSaveSiteDraft(e, 'Generator & Maintenance controls updated live!')}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start"
          >
            {/* Card 1: Tab & Theme Access Control (Item 8) */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-500" />
                  <span>Generator Tabs & Theme Locks</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Enable or hide the Bank Account tab and pick which QR themes require Pro.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Show &ldquo;Bank Account&rdquo; Tab
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Turn off to restrict the public generator strictly to UPI ID mode.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={siteDraft.bankTabEnabled}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, bankTabEnabled: e.target.checked }))
                  }
                  className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                  Default Generator QR Theme
                </label>
                <select
                  value={siteDraft.defaultQrThemeId}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, defaultQrThemeId: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                >
                  {qrThemes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-2">
                  Click a Theme to Toggle Free vs Pro Lock
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {qrThemes.map((theme) => {
                    const isLocked = siteDraft.proLockedThemeIds.includes(theme.id);
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => toggleThemeProLock(theme.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                          isLocked
                            ? 'border-amber-400/70 bg-amber-50/70 dark:bg-amber-950/20'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full shrink-0 ${
                              theme.id === 'minimal'
                                ? 'bg-slate-200 border border-slate-400'
                                : `bg-gradient-to-br ${theme.bgGradient}`
                            }`}
                          />
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {theme.name}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase shrink-0 ${
                            isLocked
                              ? 'bg-amber-500 text-white'
                              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isLocked ? 'Pro' : 'Free'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Card 2: Site Maintenance Mode (Item 12) */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-display font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-red-500" />
                    <span>Site Maintenance Mode</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Emergency switch for public visitors. <code className="font-mono">/admin</code> always stays open.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={siteDraft.maintenanceMode}
                    onChange={(e) =>
                      setSiteDraft((p) => ({ ...p, maintenanceMode: e.target.checked }))
                    }
                    className="w-5 h-5 accent-red-600 cursor-pointer"
                  />
                  <span
                    className={`text-xs font-extrabold ${
                      siteDraft.maintenanceMode ? 'text-red-500' : 'text-slate-500'
                    }`}
                  >
                    {siteDraft.maintenanceMode ? 'ON' : 'OFF'}
                  </span>
                </label>
              </div>

              {siteDraft.maintenanceMode && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400 font-medium">
                  Public visitors will see the maintenance screen below until you turn this switch OFF and save.
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                  Maintenance Heading (max 100)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={siteDraft.maintenanceTitle}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, maintenanceTitle: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                  Maintenance Message (max 300)
                </label>
                <textarea
                  rows={4}
                  maxLength={300}
                  value={siteDraft.maintenanceMessage}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, maintenanceMessage: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="lg:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingConfig && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Feature & Maintenance Controls</span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
