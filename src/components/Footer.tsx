import { Shield, Sparkles, Github, Crown, Lock, RotateCcw } from 'lucide-react';
import { SiteConfig } from '../types';
import PWAInstallButton from './PWAInstallButton';

interface FooterProps {
  siteConfig: SiteConfig;
  onOpenPro: () => void;
  onOpenRestorePro: () => void;
  onOpenAdmin: () => void;
  onOpenAbout: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

export default function Footer({
  siteConfig,
  onOpenPro,
  onOpenRestorePro,
  onOpenAdmin,
  onOpenAbout,
  onOpenPrivacy,
  onOpenTerms,
}: FooterProps) {
  const currentYear = new Date().getFullYear();

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer
      id="footer"
      className="bg-zinc-950 text-zinc-400 pt-16 pb-12 px-4 md:px-6 border-t-2 border-zinc-950 dark:border-zinc-800 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Upper Footer */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-zinc-800">
          {/* Column 1: Brand Info & Actions */}
          <div className="md:col-span-8 flex flex-col items-start text-left">
            <button
              type="button"
              className="flex items-center gap-3 group mb-4 cursor-pointer text-left"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <div className="w-10 h-10 rounded-xl bg-[#d4ff00] border-2 border-[#d4ff00] p-1 flex items-center justify-center transition-transform duration-150 group-hover:-rotate-3">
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
              <span className="font-display font-extrabold text-xl tracking-tight text-white">
                EXACT <span className="text-[#d4ff00]">PAY</span>
              </span>
            </button>

            <p className="text-sm text-zinc-400 leading-relaxed mb-6 max-w-xl">
              {siteConfig.footerDescription}
            </p>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenPro}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d4ff00] hover:bg-[#e1ff4d] text-zinc-950 border-2 border-[#d4ff00] text-xs font-extrabold transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Unlock Pro</span>
                {siteConfig.discountBadgeText.trim() && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-950 text-[#d4ff00] text-[10px] font-extrabold">
                    {siteConfig.discountBadgeText.trim()}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onOpenRestorePro}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-2 border-zinc-700 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#d4ff00]" />
                <span>Restore Pro (UTR)</span>
              </button>
              <PWAInstallButton variant="footer" />
              {siteConfig.githubUrl.trim() && (
                <a
                  href={siteConfig.githubUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-[#d4ff00] hover:text-zinc-950 flex items-center justify-center transition-colors border-2 border-zinc-700 text-zinc-300"
                  aria-label="GitHub"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="md:col-span-4 flex flex-col md:items-end text-left md:text-right">
            <div>
              <h4 className="font-display font-extrabold text-sm text-[#d4ff00] tracking-wide mb-4">
                Quick Links
              </h4>
              <ul className="space-y-3 text-sm font-semibold flex flex-col md:items-end">
                <li>
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="hover:text-[#d4ff00] transition-colors cursor-pointer"
                  >
                    Generate QR
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('why-exact-pay')}
                    className="hover:text-[#d4ff00] transition-colors cursor-pointer"
                  >
                    Why Exact Pay
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-to-generate')}
                    className="hover:text-[#d4ff00] transition-colors cursor-pointer"
                  >
                    How it Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('faq')}
                    className="hover:text-[#d4ff00] transition-colors cursor-pointer"
                  >
                    Help &amp; FAQs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="hover:text-[#d4ff00] transition-colors cursor-pointer inline-flex items-center gap-1.5 text-zinc-500"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Admin Panel</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Lower Footer */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-zinc-500 font-medium">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <p>&copy; {currentYear} {siteConfig.copyrightBrand}. All rights reserved.</p>
            <span className="hidden sm:inline text-zinc-700">|</span>
            <div className="flex items-center gap-3 text-zinc-400">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAbout();
                }}
                className="hover:text-[#d4ff00] transition-colors"
              >
                About
              </a>
              <span className="text-zinc-700">·</span>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenPrivacy();
                }}
                className="hover:text-[#d4ff00] transition-colors"
              >
                Privacy Policy
              </a>
              <span className="text-zinc-700">·</span>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenTerms();
                }}
                className="hover:text-[#d4ff00] transition-colors"
              >
                Terms of Service
              </a>
            </div>
            <span className="hidden sm:inline text-zinc-700">|</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <Shield className="w-3.5 h-3.5 text-[#d4ff00]" />
              <span>100% Client-Side Privacy</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-3 gap-y-1.5 text-zinc-400">
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onOpenAbout();
              }}
              className="hover:text-[#d4ff00] transition-colors"
            >
              Developed by <strong className="font-bold text-white">Dinesh Padoliya</strong>
            </a>
            {siteConfig.footerBadgeText.trim() && (
              <>
                <span className="text-zinc-700" aria-hidden="true">·</span>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#d4ff00]" />
                  <span>{siteConfig.footerBadgeText}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
