import { Zap, ShieldCheck, HeartHandshake, RefreshCw, Smartphone, Award, ArrowUpRight } from 'lucide-react';

export default function WhyExactPay() {
  return (
    <section id="why-exact-pay" className="py-20 px-4 md:px-6 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-3xl mb-12">
          <p className="text-xs font-extrabold text-violet-600 dark:text-[#d4ff00] mb-2">
            Built different · Zero bloat
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-zinc-950 dark:text-white tracking-tight text-balance">
            Why Creators &amp; Squads Pick{' '}
            <span className="bg-[#d4ff00] text-zinc-950 px-2.5 py-0.5 rounded-xl border-2 border-zinc-950 inline-block">
              Exact Pay
            </span>
          </h2>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg max-w-2xl">
            No sign-ups, no weird middleman cuts, and zero lag. Just clean, scannable UPI drops that hit different.
          </p>
        </div>

        {/* Asymmetric Gen-Z Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Wide Acid Lime Hero Perk */}
          <div className="md:col-span-2 p-7 sm:p-8 rounded-3xl bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 shadow-[5px_5px_0px_0px_#09090b] flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-extrabold">01 / Instant</span>
              <div className="w-11 h-11 rounded-2xl bg-zinc-950 text-[#d4ff00] flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
            </div>
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                Real-Time QR Rendering
              </h3>
              <p className="text-zinc-800 text-sm sm:text-base leading-relaxed max-w-xl font-medium">
                Your QR code and shareable payment link update live on every keystroke in your browser. Zero server round-trips, zero spinners.
              </p>
            </div>
          </div>

          {/* Card 2: High-Contrast Obsidian Perk */}
          <div className="p-7 sm:p-8 rounded-3xl bg-zinc-950 text-white border-2 border-zinc-950 dark:border-zinc-700 shadow-[5px_5px_0px_0px_#7c3aed] flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-extrabold text-[#d4ff00]">02 / Free</span>
              <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight mb-2">
                100% Free &amp; Unlimited
              </h3>
              <p className="text-zinc-300 text-sm leading-relaxed">
                Zero commissions and zero monthly paywalls on standard QR drops and payment links.
              </p>
            </div>
          </div>

          {/* Card 3: Privacy */}
          <div className="p-7 rounded-3xl bg-white dark:bg-zinc-900 pop-card flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-extrabold text-zinc-500 dark:text-zinc-400">03 / Privacy</span>
              <div className="w-11 h-11 rounded-2xl bg-[#FAF9F5] dark:bg-zinc-800 border-2 border-zinc-950 dark:border-zinc-700 text-zinc-950 dark:text-[#d4ff00] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold text-zinc-950 dark:text-white mb-2">
                Zero Server Storage
              </h3>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
                Your UPI ID, bank account number, and amounts stay 100% on your device inside your browser.
              </p>
            </div>
          </div>

          {/* Card 4: Electric Violet Direct Settlement */}
          <div className="p-7 rounded-3xl bg-violet-600 text-white border-2 border-zinc-950 shadow-[5px_5px_0px_0px_#09090b] dark:shadow-[5px_5px_0px_0px_#d4ff00] flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-extrabold text-[#d4ff00]">04 / Direct</span>
              <div className="w-11 h-11 rounded-2xl bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 flex items-center justify-center">
                <RefreshCw className="w-5 h-5" />
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold mb-2">
                Straight to Your Bank
              </h3>
              <p className="text-violet-100 text-sm leading-relaxed">
                We never hold your cash. Money goes straight from the payer&apos;s UPI app to your bank account.
              </p>
            </div>
          </div>

          {/* Card 5: Universal NPCI */}
          <div className="p-7 rounded-3xl bg-white dark:bg-zinc-900 pop-card flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-extrabold text-zinc-500 dark:text-zinc-400">05 / NPCI</span>
              <div className="w-11 h-11 rounded-2xl bg-[#FAF9F5] dark:bg-zinc-800 border-2 border-zinc-950 dark:border-zinc-700 text-zinc-950 dark:text-[#d4ff00] flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl font-extrabold text-zinc-950 dark:text-white mb-2">
                Works Everywhere
              </h3>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
                Generates standard NPCI-compliant links compatible with GPay, PhonePe, Paytm, BHIM, and CRED.
              </p>
            </div>
          </div>

          {/* Card 6: Full-width Print-Ready Studio Strip */}
          <div className="md:col-span-3 p-7 sm:p-8 rounded-3xl bg-white dark:bg-zinc-900 pop-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#ff4d6d] border-2 border-zinc-950 text-white flex items-center justify-center shrink-0 shadow-[2px_2px_0px_0px_#09090b]">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="font-mono text-xs font-extrabold text-zinc-500 dark:text-zinc-400">
                  06 / Print &amp; Share
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-white">
                  Poster-Worthy QR Standees &amp; Custom Links
                </h3>
                <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-1">
                  Export sharp .jpg cards for café counters and pop-up stalls, or upgrade to Pro for custom logos and 2x HD PNGs.
                </p>
              </div>
            </div>
            <a
              href="#payment-generator-form"
              className="pop-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#d4ff00] text-zinc-950 text-xs font-extrabold whitespace-nowrap shrink-0"
            >
              <span>Try the Studio</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
