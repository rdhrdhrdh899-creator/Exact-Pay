import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQItem } from '../types';

const faqList: FAQItem[] = [
  {
    question: 'What is a UPI payment link and how does it work?',
    answer: 'A UPI payment link is a standardized uniform resource identifier (URI) starting with "upi://pay". When a user clicks this link on a mobile device, or scans a QR code representing this link, it automatically opens any installed UPI application (like GPay, PhonePe, Paytm, or BHIM) and auto-populates the payee name, UPI address, amount, and transaction note, ready for direct pin input.'
  },
  {
    question: 'Is there a cost or transaction limit using Exact Pay?',
    answer: 'No, Exact Pay is completely free. We do not charge transaction commissions or subscription fees. Any limits on transactions depend entirely on your bank account types or the daily threshold established by your specific UPI app and NPCI guidelines (usually ₹1,00,000 per day).'
  },
  {
    question: 'How is my private financial data secured?',
    answer: 'Exact Pay is 100% serverless and private. All calculations, URL building, and QR canvas rendering happen instantly on your device inside your web browser. None of your banking data, UPI IDs, names, or transaction parameters are ever sent to, processed by, or stored on any server.'
  },
  {
    question: 'How does the "Bank Account" tab work for UPI?',
    answer: 'NPCI allows direct bank payments via UPI using a virtual address formatted as "AccountNumber@IFSC.ifsc.npci". When you enter your Account Number and IFSC code, we automatically translate it into this standard NPCI address. Supported apps like BHIM, PhonePe, and others will process this as a direct IMPS/UPI bank transfer!'
  },
  {
    question: 'Which apps support scanning the downloaded QR code?',
    answer: 'Any standard, BHIM-compliant UPI mobile application supports scanning our generated QR codes. This includes popular applications such as Google Pay (GPay), PhonePe, Paytm, BHIM, CRED, Amazon Pay, Mobikwik, and all official banking apps (YONO SBI, iMobile, HDFC PayZapp, etc.).'
  },
  {
    question: 'Can I print the downloaded QR codes for my physical shop?',
    answer: 'Yes! Our "Download QR" feature generates a high-resolution, stylish, and contrast-optimized JPEG (.jpg) file specifically designed for clear print and screen rendering. You can print it as stickers, table displays, or share it on WhatsApp/Telegram so customers can pay your shop instantly.'
  },
  {
    question: 'Who developed Exact Pay?',
    answer: 'Exact Pay is designed and developed by Dinesh Padoliya as a free, serverless UPI QR code and payment link generator for Indian merchants, freelancers, and small businesses.'
  }
];

export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleAccordion = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 px-4 md:px-6 transition-colors duration-200">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs font-extrabold text-violet-600 dark:text-[#d4ff00] mb-2">
            No gatekeeping · Straight answers
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-zinc-950 dark:text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg">
            Everything you need to know about generating UPI QRs and payment links.
          </p>
        </div>

        <div className="space-y-4">
          {faqList.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white dark:bg-zinc-900 pop-card-sm overflow-hidden transition-colors duration-200"
              >
                <button
                  id={`faq-btn-${idx}`}
                  type="button"
                  onClick={() => toggleAccordion(idx)}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 font-bold text-zinc-950 dark:text-white hover:bg-[#FAF9F5] dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="text-base md:text-lg font-display font-bold">{faq.question}</span>
                  <span
                    className={`w-8 h-8 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'bg-[#d4ff00] text-zinc-950'
                        : 'bg-[#FAF9F5] dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                <div
                  className={`transition-all duration-200 ease-in-out ${
                    isOpen
                      ? 'max-h-96 border-t-2 border-zinc-950 dark:border-zinc-800 opacity-100'
                      : 'max-h-0 opacity-0 overflow-hidden'
                  }`}
                >
                  <div className="px-5 sm:px-6 py-4 sm:py-5 text-zinc-600 dark:text-zinc-300 text-sm md:text-base leading-relaxed bg-[#FAF9F5] dark:bg-zinc-950/60">
                    {faq.answer}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
