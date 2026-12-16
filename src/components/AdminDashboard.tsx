import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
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
  Heart,
  IndianRupee,
  Settings,
  AlertTriangle,
  Loader2,
  Lock,
  ExternalLink,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAIL, auth } from '../firebase';
import { MerchantConfig, PaymentRequestRecord, PaymentStatus } from '../types';
import {
  buildMerchantUpiUri,
  formatFirestoreTimestamp,
  reviewPaymentRequest,
  saveMerchantConfig,
  subscribeAdminPaymentRequests,
} from '../services/paymentService';

interface AdminDashboardProps {
  merchantConfig: MerchantConfig;
  onMerchantConfigUpdated: (next: MerchantConfig) => void;
  onExitAdmin: () => void;
}

const REJECT_PRESETS = [
  'UTR not found in bank statement',
  'Payment amount mismatch',
  'Duplicate or invalid UTR reference',
];

function mapAdminAuthError(err: unknown): { message: string; isProviderDisabled: boolean } {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return {
      message:
        'Email/Password sign-in is not enabled yet in Firebase Authentication. Enable it under Sign-in method -> Email/Password.',
      isProviderDisabled: true,
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return {
      message:
        'Invalid admin email or password. If you previously used Google Sign-In or haven’t set a password yet, use "Forgot or set password?" below.',
      isProviderDisabled: false,
    };
  }
  if (code === 'auth/invalid-email') {
    return {
      message: 'Please enter a valid admin email address.',
      isProviderDisabled: false,
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      message: 'Too many failed sign-in attempts. Please wait a few minutes or reset your password.',
      isProviderDisabled: false,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: 'Network error while signing in. Please check your internet connection and try again.',
      isProviderDisabled: false,
    };
  }
  return {
    message: raw || 'Admin sign-in failed. Please try again.',
    isProviderDisabled: false,
  };
}

export default function AdminDashboard({
  merchantConfig,
  onMerchantConfigUpdated,
  onExitAdmin,
}: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [isProviderDisabledErr, setIsProviderDisabledErr] = useState(false);

  // Email/Password login state
  const [authMode, setAuthMode] = useState<'login' | 'reset'>('login');
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyTick, setVerifyTick] = useState(0);

  const [activeSection, setActiveSection] = useState<'requests' | 'settings'>('requests');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [requests, setRequests] = useState<PaymentRequestRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);
  const [actionBusyUtr, setActionBusyUtr] = useState<string | null>(null);
  const [rejectingUtr, setRejectingUtr] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Merchant settings form
  const [upiId, setUpiId] = useState(merchantConfig.upiId);
  const [payeeName, setPayeeName] = useState(merchantConfig.payeeName);
  const [proPriceInr, setProPriceInr] = useState(String(merchantConfig.proPriceInr));
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [previewQr, setPreviewQr] = useState('');

  useEffect(() => {
    setUpiId(merchantConfig.upiId);
    setPayeeName(merchantConfig.payeeName);
    setProPriceInr(String(merchantConfig.proPriceInr));
  }, [merchantConfig]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAdminEmailMatch = Boolean(
    user && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
  const isEmailVerified = Boolean(verifyTick >= 0 && (auth.currentUser?.emailVerified ?? user?.emailVerified));
  const isAuthorizedAdmin = Boolean(isAdminEmailMatch && isEmailVerified);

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

  // Live QR preview inside Settings tab
  useEffect(() => {
    if (activeSection !== 'settings') return;
    const price = Number(proPriceInr) || 49;
    const uri = buildMerchantUpiUri(
      { upiId: upiId.trim(), payeeName: payeeName.trim(), proPriceInr: price },
      price,
      'Exact Pay Pro Unlock'
    );
    QRCode.toDataURL(uri, { width: 220, margin: 1 })
      .then(setPreviewQr)
      .catch(() => setPreviewQr(''));
  }, [activeSection, upiId, payeeName, proPriceInr]);

  const stats = useMemo(() => {
    let pendingCount = 0;
    let approvedRevenue = 0;
    let approvedProCount = 0;
    let approvedSupportTotal = 0;

    for (const r of requests) {
      if (r.status === 'pending') pendingCount++;
      if (r.status === 'approved') {
        approvedRevenue += Number(r.amount) || 0;
        if (r.purpose === 'pro') approvedProCount++;
        if (r.purpose === 'support') approvedSupportTotal += Number(r.amount) || 0;
      }
    }

    return { pendingCount, approvedRevenue, approvedProCount, approvedSupportTotal };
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
        r.contact.toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, searchQuery]);

  const handleEmailSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setIsProviderDisabledErr(false);

    const trimmedEmail = adminEmailInput.trim();
    if (!trimmedEmail || !adminPasswordInput) {
      setAuthError('Please enter both admin email and password.');
      return;
    }

    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, adminPasswordInput);
      setAdminPasswordInput('');
    } catch (err) {
      const mapped = mapAdminAuthError(err);
      setAuthError(mapped.message);
      setIsProviderDisabledErr(mapped.isProviderDisabled);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendPasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setIsProviderDisabledErr(false);

    const trimmedEmail = adminEmailInput.trim();
    if (!trimmedEmail) {
      setAuthError('Please enter your admin email address first.');
      return;
    }

    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setAuthSuccess(
        `Password setup / reset email sent to ${trimmedEmail}. Check your inbox (and spam folder), set your password, then return here to sign in.`
      );
    } catch (err) {
      const mapped = mapAdminAuthError(err);
      setAuthError(mapped.message);
      setIsProviderDisabledErr(mapped.isProviderDisabled);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthSuccess(null);
    setVerifyBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthSuccess(
        `Verification link sent to ${auth.currentUser.email}. Open the link in your inbox, then tap "I've Verified — Continue".`
      );
    } catch (err) {
      const mapped = mapAdminAuthError(err);
      setAuthError(mapped.message);
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthSuccess(null);
    setVerifyBusy(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      setVerifyTick((t) => t + 1);
      if (!auth.currentUser.emailVerified) {
        setAuthError('Email is not verified yet. Please click the verification link in your inbox first.');
      }
    } catch (err) {
      const mapped = mapAdminAuthError(err);
      setAuthError(mapped.message);
    } finally {
      setVerifyBusy(false);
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

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsMsg(null);
    setSavingSettings(true);
    try {
      const next: MerchantConfig = {
        upiId: upiId.trim(),
        payeeName: payeeName.trim(),
        proPriceInr: Math.round(Number(proPriceInr)),
      };
      await saveMerchantConfig(next);
      onMerchantConfigUpdated(next);
      setSettingsMsg('Merchant UPI settings saved and live across Exact Pay!');
      setTimeout(() => setSettingsMsg(null), 3500);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
      </div>
    );
  }

  // Gate: Admin Sign-In Screen
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-7 sm:p-8 space-y-6">
          {/* Brand Header */}
          <div className="text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                Exact Pay • Merchant Desk
              </p>
              <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white mt-1">
                {user && isAdminEmailMatch && !isEmailVerified
                  ? 'Verify Admin Email'
                  : authMode === 'reset'
                  ? 'Set or Reset Password'
                  : 'Admin Console Login'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                {user && isAdminEmailMatch && !isEmailVerified
                  ? 'One-time email verification is required to unlock Firestore admin permissions.'
                  : authMode === 'reset'
                  ? 'Enter your admin email address to receive a password setup or reset link.'
                  : 'Sign in directly with your Exact Pay admin credentials to verify UTR payments.'}
              </p>
            </div>
          </div>

          {/* Alerts */}
          {authError && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 space-y-2">
              <p className="font-medium leading-relaxed">{authError}</p>
              {isProviderDisabledErr && (
                <a
                  href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-700 dark:text-red-300 underline hover:opacity-80"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Firebase Console → Enable Email/Password</span>
                </a>
              )}
            </div>
          )}

          {authSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300 font-medium leading-relaxed">
              {authSuccess}
            </div>
          )}

          {/* Case 1: Signed in with wrong email */}
          {user && !isAdminEmailMatch && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 text-center space-y-3">
              <p className="font-bold">Access Denied</p>
              <p>
                Signed in as <span className="font-mono break-all font-semibold">{user.email}</span>, which does not have administrator privileges.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthSuccess(null);
                  signOut(auth);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer transition-colors"
              >
                Sign Out & Use Admin Account
              </button>
            </div>
          )}

          {/* Case 2: Signed in as Admin email, awaiting email verification */}
          {user && isAdminEmailMatch && !isEmailVerified && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300 text-center">
                Signed in as <span className="font-mono font-bold">{user.email}</span> (not verified yet).
              </div>
              <button
                type="button"
                onClick={handleSendVerificationEmail}
                disabled={verifyBusy}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {verifyBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                <span>Send Verification Email</span>
              </button>
              <button
                type="button"
                onClick={handleRefreshVerification}
                disabled={verifyBusy}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${verifyBusy ? 'animate-spin' : ''}`} />
                <span>I&apos;ve Verified — Continue</span>
              </button>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-red-500 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}

          {/* Case 3: Native In-App Email & Password Sign-In / Password Reset */}
          {!user && authMode === 'login' && (
            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={adminEmailInput}
                    onChange={(e) => setAdminEmailInput(e.target.value)}
                    placeholder="admin@exactpay.in"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthSuccess(null);
                      setAuthMode('reset');
                    }}
                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Forgot or set password?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={adminPasswordInput}
                    onChange={(e) => setAdminPasswordInput(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
              >
                {authLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{authLoading ? 'Signing In...' : 'Sign In to Admin Panel'}</span>
              </button>
            </form>
          )}

          {!user && authMode === 'reset' && (
            <form onSubmit={handleSendPasswordReset} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={adminEmailInput}
                    onChange={(e) => setAdminEmailInput(e.target.value)}
                    placeholder="admin@exactpay.in"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
              >
                {authLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
                <span>{authLoading ? 'Sending Link...' : 'Send Password Setup / Reset Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthSuccess(null);
                  setAuthMode('login');
                }}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
              >
                ← Back to Password Sign In
              </button>
            </form>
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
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
              <h1 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <span>Exact Pay Admin</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase">
                  Live Firestore
                </span>
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                UTR Payment Verification & Merchant UPI Control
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* KPI Summary Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
              <span>Support Tips</span>
              <Heart className="w-4 h-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
              ₹{stats.approvedSupportTotal.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Section Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveSection('requests')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSection === 'requests'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              UTR Requests ({requests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSection === 'settings'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Merchant UPI Settings</span>
            </button>
          </div>
        </div>

        {dataError && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 font-medium">
            {dataError}
          </div>
        )}

        {activeSection === 'requests' ? (
          <div className="space-y-4">
            {/* Filter Bar + Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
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

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search UTR, Name, Email, ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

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
                    req.purpose === 'pro' && Number(req.amount) < merchantConfig.proPriceInr;

                  return (
                    <div
                      key={req.utr}
                      className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                req.purpose === 'pro'
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {req.purpose === 'pro' ? (
                                <Crown className="w-3 h-3" />
                              ) : (
                                <Heart className="w-3 h-3" />
                              )}
                              <span>{req.purpose === 'pro' ? 'Pro Unlock' : 'Support Tip'}</span>
                            </span>

                            <span className="text-base font-display font-extrabold text-slate-900 dark:text-white">
                              ₹{Number(req.amount).toLocaleString('en-IN')}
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

                          {req.status === 'rejected' && req.rejectionReason && (
                            <p className="text-xs text-red-500 font-medium">
                              Reason: {req.rejectionReason}
                            </p>
                          )}
                        </div>

                        {/* Admin Approve / Reject Buttons */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {req.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleApprove(req.utr)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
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
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 hover:bg-red-600 text-red-600 dark:text-red-400 hover:text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          )}
                        </div>
                      </div>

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
        ) : (
          /* Merchant UPI Settings Panel */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4"
            >
              <div>
                <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
                  Receiving UPI QR Settings
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Exact Pay automatically generates dynamic exact-amount QR codes from this UPI ID.
                </p>
              </div>

              {settingsError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400">
                  {settingsError}
                </div>
              )}

              {settingsMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  {settingsMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Merchant UPI ID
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
                  Merchant Payee Name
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

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Exact Pay Pro Price (INR)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  required
                  value={proPriceInr}
                  onChange={(e) => setProPriceInr(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingSettings && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Merchant UPI Settings</span>
              </button>
            </form>

            {/* Live QR Preview */}
            <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm text-center space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Live Pro Payment QR Preview
              </span>
              <div className="w-52 h-52 mx-auto rounded-2xl bg-white p-3 border border-slate-200 shadow-sm flex items-center justify-center">
                {previewQr ? (
                  <img src={previewQr} alt="Merchant QR Preview" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-xs text-slate-400">Enter valid UPI ID</span>
                )}
              </div>
              <p className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {upiId || 'hellodinesh@nyes'}
              </p>
              <p className="text-xs text-slate-500">
                {payeeName || 'Dinesh (Exact Pay)'} • ₹{Number(proPriceInr) || 49}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
