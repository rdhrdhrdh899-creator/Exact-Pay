import { ArrowLeft, Code2, Github, Mail, ExternalLink } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { LegalPageType } from './LegalPage';

interface AboutPageProps {
  supportEmail?: string;
  githubUrl?: string;
  onNavigate: (page: 'home' | 'about' | LegalPageType) => void;
}

const DEFAULT_SUPPORT_EMAIL = 'rdhrdhrdh89.9@gmail.com';
const DEFAULT_GITHUB_URL = 'https://github.com/rdhrdhrdh899-creator';
const SITE_URL = 'https://exact-pay.vercel.app';

export default function AboutPage({
  supportEmail = DEFAULT_SUPPORT_EMAIL,
  githubUrl = DEFAULT_GITHUB_URL,
  onNavigate,
}: AboutPageProps) {
  const activeSupportEmail = supportEmail.trim() || DEFAULT_SUPPORT_EMAIL;
  const activeGithubUrl = githubUrl.trim() || DEFAULT_GITHUB_URL;

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans transition-colors duration-300 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="font-display font-black text-lg tracking-tight text-slate-900 dark:text-white">
              EXACT <span className="text-emerald-600 dark:text-emerald-400">PAY</span>
            </span>
          </a>

          {/* Desktop Switcher */}
          <nav
            aria-label="Info navigation"
            className="hidden md:flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800"
          >
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
              className="px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
              className="px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              Terms of Service
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            aria-label="Info mobile navigation"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/70 dark:border-slate-800"
          >
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-semibold transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-semibold transition-colors text-slate-600 dark:text-slate-400"
            >
              Privacy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-semibold transition-colors text-slate-600 dark:text-slate-400"
            >
              Terms
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-12">
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-10 shadow-xs">
          <header className="pb-6 sm:pb-8 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium mb-3">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Exact Pay Project</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Developed by Dinesh Padoliya</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              About Exact Pay
            </h1>

            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Exact Pay ({SITE_URL}) is a free, serverless UPI QR code and shareable payment link generator designed and developed by{' '}
              <strong className="font-semibold text-slate-900 dark:text-white">
                Dinesh Padoliya
              </strong>{' '}
              for Indian merchants, freelancers, and small businesses.
            </p>
          </header>

          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2.5">
                01. Who Developed Exact Pay?
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Exact Pay was designed, built, and maintained by{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  Dinesh Padoliya
                </strong>
                . The goal was to make accepting exact-amount UPI payments effortless without requiring complex payment gateways, monthly commissions, or mandatory account sign-ups.
              </p>
            </section>

            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2.5">
                02. How Exact Pay Works
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Exact Pay formats standard NPCI-compliant <code className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">upi://pay</code> links and bank transfer VPA addresses (<code className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">Account@IFSC.ifsc.npci</code>) directly in your web browser. Generated QR codes and shareable payment links work seamlessly with Google Pay (GPay), PhonePe, Paytm, BHIM, Amazon Pay, and Indian banking apps.
              </p>
            </section>

            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2.5">
                03. Privacy-First, Browser-Based Architecture
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                All UPI QR code rendering, payment link creation, and branded card exports happen locally on your device. Exact Pay does not store your generated UPI IDs, bank account numbers, or customer payment details on any server.
              </p>
            </section>

            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2.5">
                04. Developer Links &amp; Contact
              </h2>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={activeGithubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 hover:border-emerald-500 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Github className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>GitHub (@rdhrdhrdh899-creator)</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>

                <a
                  href={`mailto:${activeSupportEmail}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 hover:border-emerald-500 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{activeSupportEmail}</span>
                </a>
              </div>
            </section>
          </div>

          <footer className="mt-4 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Exact Pay — Developed by{' '}
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                Dinesh Padoliya
              </strong>
            </span>
            <div className="flex items-center gap-4">
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('privacy');
                }}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 font-medium"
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
                className="hover:text-emerald-600 dark:hover:text-emerald-400 font-medium"
              >
                Terms of Service
              </a>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
