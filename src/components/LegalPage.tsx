import { ArrowLeft, ShieldCheck, FileText, Mail } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export type LegalPageType = 'privacy' | 'terms';

interface LegalPageProps {
  page: LegalPageType;
  supportEmail?: string;
  onNavigate: (page: 'home' | 'about' | LegalPageType) => void;
}

const DEFAULT_SUPPORT_EMAIL = 'rdhrdhrdh89.9@gmail.com';
const SITE_URL = 'https://exact-pay.vercel.app';

export default function LegalPage({
  page,
  supportEmail = DEFAULT_SUPPORT_EMAIL,
  onNavigate,
}: LegalPageProps) {
  const isPrivacy = page === 'privacy';
  const activeSupportEmail = supportEmail.trim() || DEFAULT_SUPPORT_EMAIL;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-300 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF9F5]/95 dark:bg-zinc-950/95 backdrop-blur-md border-b-2 border-zinc-950 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="font-display font-extrabold text-xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0"
          >
            EXACT <span className="text-violet-600 dark:text-[#d4ff00]">PAY</span>
          </a>

          {/* Desktop Switcher */}
          <nav
            aria-label="Legal navigation"
            className="hidden md:flex items-center gap-1 p-1 bg-white dark:bg-zinc-900 rounded-xl border-2 border-zinc-950 dark:border-zinc-700"
          >
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 ${
                isPrivacy
                  ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-extrabold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent font-bold'
              }`}
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 ${
                !isPrivacy
                  ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-extrabold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent font-bold'
              }`}
            >
              Terms of Service
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="pop-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to App</span>
              <span className="sm:hidden">Back</span>
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Mobile Full-Width Switcher */}
        <div className="md:hidden px-4 pb-3">
          <nav
            aria-label="Legal mobile navigation"
            className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-zinc-900 rounded-xl border-2 border-zinc-950 dark:border-zinc-700"
          >
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-bold text-zinc-600 dark:text-zinc-400 whitespace-nowrap"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
              className={`py-2 px-2 text-center rounded-lg text-xs whitespace-nowrap ${
                isPrivacy
                  ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-extrabold'
                  : 'text-zinc-600 dark:text-zinc-400 font-bold'
              }`}
            >
              Privacy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
              className={`py-2 px-2 text-center rounded-lg text-xs whitespace-nowrap ${
                !isPrivacy
                  ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-extrabold'
                  : 'text-zinc-600 dark:text-zinc-400 font-bold'
              }`}
            >
              Terms
            </a>
          </nav>
        </div>
      </header>

      {/* Document Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-12">
        <div className="bg-white dark:bg-zinc-900 pop-card rounded-3xl p-5 sm:p-10">
          {/* Document Header */}
          <div className="pb-6 sm:pb-8 border-b-2 border-zinc-200 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400 font-semibold mb-3">
              <span className="inline-flex items-center gap-1.5">
                {isPrivacy ? (
                  <ShieldCheck className="w-4 h-4 text-violet-600 dark:text-[#d4ff00] shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-violet-600 dark:text-[#d4ff00] shrink-0" />
                )}
                <span>Exact Pay Legal</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Updated Dec 16, 2026</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
              {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
            </h1>

            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
              {isPrivacy
                ? `This Privacy Policy explains how Exact Pay (${SITE_URL}), developed and maintained by Dinesh Padoliya, handles payment form inputs, optional manual payment verification records, browser storage, and administrator authentication.`
                : `These Terms of Service govern your use of Exact Pay (${SITE_URL}), a free client-side UPI QR code and payment link utility developed and maintained by Dinesh Padoliya.`}
            </p>
          </div>

          {isPrivacy ? (
            <div className="divide-y-2 divide-zinc-200 dark:divide-zinc-800">
              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  01. Client-Side QR &amp; Link Generation
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Exact Pay operates primarily in your browser. When you generate a UPI QR code, bank transfer QR payload, or shareable payment link using the generator form, the UPI ID, payee name, bank account number, IFSC code, amount, and transaction note you enter are processed locally on your device. We do not require visitor sign-up, and we do not store your generated QR generator entries on our servers.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  02. Exact Pay Pro Verification Records
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  If you choose to unlock Exact Pay Pro features via UPI and submit a 12-digit UTR reference through the verification modal, we store only the information you submit (payer name, contact email or phone number, payment amount, and UTR reference) in Google Cloud Firestore. This data is used strictly to manually verify your UPI payment and enable Pro status.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  03. Browser Storage &amp; Analytics
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Exact Pay uses browser{' '}
                  <code className="text-xs font-mono font-bold bg-[#FAF9F5] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 rounded">
                    localStorage
                  </code>{' '}
                  solely to save your light/dark theme preference and your most recently submitted UTR reference so you can check Pro approval status when returning to the site. Basic website analytics tags (such as Google Tag Manager) may collect aggregated usage statistics. We never sell or rent user data to advertisers or data brokers.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  04. Administrator Google Sign-In
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Google Sign-In (via Firebase Authentication) is used exclusively on the restricted{' '}
                  <code className="text-xs font-mono font-bold bg-[#FAF9F5] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 rounded">
                    /admin
                  </code>{' '}
                  console to verify the identity of the authorized site administrator. Regular visitors do not sign in with Google and are never prompted to grant access to Google Workspace data. When the administrator signs in, Exact Pay requests only basic authentication identity information (name and verified email address) to enforce administrative access rules.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  05. Data Retention, Security &amp; Contact
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Submitted payment verification records are protected by Firebase Firestore security rules and retained only as long as necessary to verify payments and maintain Pro access records. You may request access to, correction of, or deletion of any UTR verification record you submitted by emailing{' '}
                  <a
                    href={`mailto:${activeSupportEmail}`}
                    className="text-violet-600 dark:text-[#d4ff00] font-bold hover:underline"
                  >
                    {activeSupportEmail}
                  </a>
                  .
                </p>
              </section>
            </div>
          ) : (
            <div className="divide-y-2 divide-zinc-200 dark:divide-zinc-800">
              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  01. Acceptance &amp; Description of Service
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  By accessing or using Exact Pay ({SITE_URL}), you agree to these Terms of Service. Exact Pay is a browser-based utility that formats standard NPCI UPI payment links and generates scannable QR codes. Exact Pay is not a bank, payment gateway, payment aggregator, wallet provider, or financial intermediary.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  02. User Responsibility for Payment Details
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  All UPI transfers initiated from QR codes or payment links created with Exact Pay occur directly between the payer&apos;s UPI application and the recipient&apos;s bank account. You are solely responsible for verifying that every UPI ID, payee name, bank account number, IFSC code, and amount is accurate before distributing a QR code or link, and for confirming receipt of funds directly in your bank or UPI app.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  03. Exact Pay Pro Access
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Optional Pro upgrades are paid directly via UPI and reviewed manually using your submitted 12-digit UTR reference. Submitting fabricated, duplicate, or unverifiable UTR numbers may result in denial or revocation of Pro access without notice.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  04. Acceptable Use
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  You agree not to use Exact Pay for unlawful, fraudulent, or deceptive payment requests, phishing, trademark impersonation, automated abuse, or attempts to bypass application security controls.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  05. Disclaimer &amp; Limitation of Liability
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Exact Pay is provided on an &quot;as-is&quot; and &quot;as-available&quot; basis without warranties of any kind. To the fullest extent permitted by applicable law, Exact Pay and its operator shall not be liable for any direct, indirect, incidental, or consequential damages arising from incorrect payment details, failed or delayed UPI transfers, third-party UPI app behavior, or service interruptions.
                </p>
              </section>

              <section className="py-5 sm:py-7">
                <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                  06. Changes &amp; Contact
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  We may update these Terms of Service or our Privacy Policy from time to time by posting the revised version on this site. For support or legal inquiries, contact{' '}
                  <a
                    href={`mailto:${activeSupportEmail}`}
                    className="text-violet-600 dark:text-[#d4ff00] font-bold hover:underline"
                  >
                    {activeSupportEmail}
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {/* Footer Callout inside document */}
          <div className="mt-4 pt-6 border-t-2 border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-violet-600 dark:text-[#d4ff00] shrink-0" />
              <span>
                Contact:{' '}
                <a
                  href={`mailto:${activeSupportEmail}`}
                  className="font-bold text-zinc-950 dark:text-white hover:text-violet-600 dark:hover:text-[#d4ff00]"
                >
                  {activeSupportEmail}
                </a>
              </span>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('about');
                }}
                className="hover:text-violet-600 dark:hover:text-[#d4ff00] font-bold"
              >
                About
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('privacy');
                }}
                className="hover:text-violet-600 dark:hover:text-[#d4ff00] font-bold"
              >
                Privacy Policy
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('terms');
                }}
                className="hover:text-violet-600 dark:hover:text-[#d4ff00] font-bold"
              >
                Terms of Service
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
