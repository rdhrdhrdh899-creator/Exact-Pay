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
            aria-label="Info navigation"
            className="hidden md:flex items-center gap-1 p-1 bg-white dark:bg-zinc-900 rounded-xl border-2 border-zinc-950 dark:border-zinc-700"
          >
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent"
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
            aria-label="Info mobile navigation"
            className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-zinc-900 rounded-xl border-2 border-zinc-950 dark:border-zinc-700"
          >
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-extrabold bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 whitespace-nowrap"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-bold text-zinc-600 dark:text-zinc-400 whitespace-nowrap"
            >
              Privacy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms');
              }}
              className="py-2 px-2 text-center rounded-lg text-xs font-bold text-zinc-600 dark:text-zinc-400 whitespace-nowrap"
            >
              Terms
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-12">
        <article className="bg-white dark:bg-zinc-900 pop-card rounded-3xl p-5 sm:p-10">
          <header className="pb-6 sm:pb-8 border-b-2 border-zinc-200 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400 font-semibold mb-3">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-violet-600 dark:text-[#d4ff00] shrink-0" />
                <span>Exact Pay Project</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Developed by Dinesh Padoliya</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
              About Exact Pay
            </h1>

            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
              Exact Pay ({SITE_URL}) is a free, serverless UPI QR code and shareable payment link generator designed and developed by{' '}
              <strong className="font-bold text-zinc-950 dark:text-white">
                Dinesh Padoliya
              </strong>{' '}
              for Indian merchants, creators, freelancers, and small businesses.
            </p>
          </header>

          <div className="divide-y-2 divide-zinc-200 dark:divide-zinc-800">
            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                01. Who Developed Exact Pay?
              </h2>
              <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Exact Pay was designed, built, and maintained by{' '}
                <strong className="font-bold text-zinc-950 dark:text-white">
                  Dinesh Padoliya
                </strong>
                . The goal was to make accepting exact-amount UPI payments effortless without requiring complex payment gateways, monthly commissions, or mandatory account sign-ups.
              </p>
            </section>

            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                02. How Exact Pay Works
              </h2>
              <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Exact Pay formats standard NPCI-compliant{' '}
                <code className="text-xs font-mono font-bold bg-[#FAF9F5] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 rounded">
                  upi://pay
                </code>{' '}
                links and bank transfer VPA addresses (
                <code className="text-xs font-mono font-bold bg-[#FAF9F5] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 rounded">
                  Account@IFSC.ifsc.npci
                </code>
                ) directly in your web browser. Generated QR codes and shareable payment links work seamlessly with Google Pay (GPay), PhonePe, Paytm, BHIM, Amazon Pay, and Indian banking apps.
              </p>
            </section>

            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-2.5">
                03. Privacy-First, Browser-Based Architecture
              </h2>
              <p className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                All UPI QR code rendering, payment link creation, and branded card exports happen locally on your device. Exact Pay does not store your generated UPI IDs, bank account numbers, or customer payment details on any server.
              </p>
            </section>

            <section className="py-5 sm:py-7">
              <h2 className="font-display text-lg font-extrabold text-zinc-950 dark:text-white mb-3">
                04. Developer Links &amp; Contact
              </h2>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={activeGithubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-800 text-xs font-extrabold text-zinc-950 dark:text-zinc-100 whitespace-nowrap"
                >
                  <Github className="w-4 h-4 text-violet-600 dark:text-[#d4ff00]" />
                  <span>GitHub (@rdhrdhrdh899-creator)</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>

                <a
                  href={`mailto:${activeSupportEmail}`}
                  className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF9F5] dark:bg-zinc-800 text-xs font-extrabold text-zinc-950 dark:text-zinc-100 whitespace-nowrap"
                >
                  <Mail className="w-4 h-4 text-violet-600 dark:text-[#d4ff00]" />
                  <span>{activeSupportEmail}</span>
                </a>
              </div>
            </section>
          </div>

          <footer className="mt-4 pt-6 border-t-2 border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-600 dark:text-zinc-400">
            <span>
              Exact Pay — Developed by{' '}
              <strong className="font-bold text-zinc-950 dark:text-white">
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
          </footer>
        </article>
      </main>
    </div>
  );
}
