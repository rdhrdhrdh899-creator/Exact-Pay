import { useState } from 'react';
import { Download, Share, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile' | 'footer';
  onAction?: () => void;
}

export default function PWAInstallButton({
  variant = 'header',
  onAction,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    await install();
    onAction?.();
  };

  const buttonClasses =
    variant === 'mobile'
      ? 'w-full py-2.5 px-3 rounded-xl bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0'
      : variant === 'footer'
      ? 'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-[#d4ff00] text-zinc-200 hover:text-zinc-950 border-2 border-zinc-700 hover:border-zinc-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-[#d4ff00] text-zinc-950 dark:text-zinc-100 dark:hover:text-zinc-950 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={handleInstallClick} className={buttonClasses}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClasses}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-zinc-950/75 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowIOSGuide(false);
              }
            }}
          >
            <div className="relative w-full max-w-sm rounded-3xl bg-[#FAF9F5] dark:bg-zinc-950 pop-card p-6 space-y-4">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="absolute top-4 right-4 p-1.5 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-[#d4ff00] hover:text-zinc-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <p className="text-xs font-bold text-violet-600 dark:text-[#d4ff00]">
                  Exact Pay App
                </p>
                <h3 className="text-lg font-display font-extrabold text-zinc-950 dark:text-white mt-0.5">
                  Install on iPhone / iPad
                </h3>
              </div>

              <ol className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-[#d4ff00] border border-zinc-950 text-zinc-950 flex items-center justify-center shrink-0 mt-0.5">
                    <Share className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    Tap the <strong>Share</strong> button in your Safari toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl pop-btn bg-[#d4ff00] text-zinc-950 text-xs font-extrabold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
