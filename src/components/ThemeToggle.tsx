import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Sun, Moon } from 'lucide-react';

type Theme = 'light' | 'dark';

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

const THEME_SYNC_EVENT = 'exactpay-theme-change';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDocument(nextTheme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', nextTheme === 'dark');
  root.style.colorScheme = nextTheme;
  try {
    localStorage.setItem('theme', nextTheme);
  } catch {
    // Ignore storage access errors
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const animatingRef = useRef(false);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<Theme>;
      if (customEvent.detail === 'light' || customEvent.detail === 'dark') {
        setTheme(customEvent.detail);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'theme' && (event.newValue === 'light' || event.newValue === 'dark')) {
        setTheme(event.newValue);
      }
    };

    window.addEventListener(THEME_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vtDoc = document as ViewTransitionDocument;

    const commitTheme = () => {
      applyThemeToDocument(nextTheme);
      setTheme(nextTheme);
      window.dispatchEvent(new CustomEvent<Theme>(THEME_SYNC_EVENT, { detail: nextTheme }));
    };

    if (prefersReducedMotion) {
      commitTheme();
      return;
    }

    // Smooth circular reveal via View Transitions API
    if (typeof vtDoc.startViewTransition === 'function' && !animatingRef.current) {
      const rect = (buttonRef.current ?? event.currentTarget).getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      animatingRef.current = true;
      root.classList.add('theme-vt');

      try {
        const transition = vtDoc.startViewTransition(() => {
          flushSync(() => {
            commitTheme();
          });
        });

        transition.ready
          .then(() => {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${maxRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 520,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // Animation skipped by browser (e.g., tab hidden)
          });

        transition.finished
          .catch(() => {
            // Ignore aborted transition errors
          })
          .finally(() => {
            root.classList.remove('theme-vt');
            animatingRef.current = false;
          });
        return;
      } catch {
        root.classList.remove('theme-vt');
        animatingRef.current = false;
      }
    }

    // Synchronized smooth cross-fade fallback for browsers without View Transitions
    root.classList.add('theme-transitioning');
    commitTheme();
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
    }
    fallbackTimerRef.current = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
      fallbackTimerRef.current = null;
    }, 400);
  };

  const isDark = theme === 'dark';

  return (
    <button
      ref={buttonRef}
      id="theme-toggle"
      type="button"
      onClick={toggleTheme}
      className="group relative w-10 h-10 overflow-hidden flex items-center justify-center rounded-xl border-2 border-zinc-950 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-950 dark:text-[#d4ff00] shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#d4ff00] hover:-translate-y-0.5 active:translate-y-0.5 active:scale-95 transition-[transform,box-shadow,background-color,border-color,color] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 shrink-0"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
    >
      <span
        aria-hidden="true"
        className={`theme-toggle-icon ${
          isDark ? 'theme-toggle-icon-active' : 'theme-toggle-icon-sun-hidden'
        }`}
      >
        <Sun className="w-4 h-4 stroke-[2.25] transition-transform duration-300 group-hover:rotate-45" />
      </span>
      <span
        aria-hidden="true"
        className={`theme-toggle-icon ${
          !isDark ? 'theme-toggle-icon-active' : 'theme-toggle-icon-moon-hidden'
        }`}
      >
        <Moon className="w-4 h-4 stroke-[2.25] transition-transform duration-300 group-hover:-rotate-12" />
      </span>
    </button>
  );
}
