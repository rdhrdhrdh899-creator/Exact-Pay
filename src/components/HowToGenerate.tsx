import React from 'react';
import { ClipboardList, Palette, Share2 } from 'lucide-react';

interface Step {
  number: string;
  accentBg: string;
  accentText: string;
  rotate: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

const steps: Step[] = [
  {
    number: '01',
    accentBg: 'bg-[#d4ff00]',
    accentText: 'text-zinc-950',
    rotate: '-rotate-2',
    icon: <ClipboardList className="w-6 h-6" />,
    title: 'Drop Your Details',
    description: 'Pick UPI ID or Bank Account, add your name, optional fixed amount, and a quick note.'
  },
  {
    number: '02',
    accentBg: 'bg-violet-600',
    accentText: 'text-white',
    rotate: 'rotate-2',
    icon: <Palette className="w-6 h-6" />,
    title: 'Pick Your Theme',
    description: 'Switch between Acid Lime, Bubblegum Pop, Obsidian Club, or Pro drip palettes in one tap.'
  },
  {
    number: '03',
    accentBg: 'bg-[#ff4d6d]',
    accentText: 'text-white',
    rotate: '-rotate-1',
    icon: <Share2 className="w-6 h-6" />,
    title: 'Export & Get Paid',
    description: 'Download your print-ready QR card or share the instant /pay link across WhatsApp and socials.'
  }
];

export default function HowToGenerate() {
  return (
    <section
      id="how-to-generate"
      className="py-20 px-4 md:px-6 bg-white dark:bg-zinc-900 border-y-2 border-zinc-950 dark:border-zinc-800 transition-colors duration-200"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <p className="text-xs font-extrabold text-violet-600 dark:text-[#d4ff00] mb-2">
            Under 10 seconds
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-zinc-950 dark:text-white tracking-tight text-balance">
            Three Steps to{' '}
            <span className="underline decoration-4 decoration-[#d4ff00] underline-offset-4">
              Instant Pay
            </span>
          </h2>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg">
            No onboarding forms. Just type, style, and share.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="p-7 rounded-3xl bg-[#FAF9F5] dark:bg-zinc-950 pop-card flex flex-col items-start text-left transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="w-full flex items-center justify-between mb-6">
                <span
                  className={`inline-flex items-center justify-center px-3 py-1 rounded-xl border-2 border-zinc-950 font-mono text-sm font-extrabold shadow-[2px_2px_0px_0px_#09090b] ${step.accentBg} ${step.accentText} ${step.rotate}`}
                >
                  {step.number}
                </span>
                <div className="w-11 h-11 rounded-2xl bg-white dark:bg-zinc-900 border-2 border-zinc-950 dark:border-zinc-700 text-zinc-950 dark:text-[#d4ff00] flex items-center justify-center">
                  {step.icon}
                </div>
              </div>

              <h3 className="font-display text-xl font-extrabold text-zinc-950 dark:text-white mb-2">
                {step.title}
              </h3>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed text-sm">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
