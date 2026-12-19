import React, { useState } from 'react';
import { TabType, PaymentData } from '../types';
import { CreditCard, Landmark, User, IndianRupee, FileText, AlertCircle } from 'lucide-react';

interface GeneratorFormProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  formData: PaymentData;
  setFormData: React.Dispatch<React.SetStateAction<PaymentData>>;
  errors: Record<string, string>;
  bankTabEnabled?: boolean;
}

const QUICK_AMOUNTS = ['50', '100', '500', '1000', '2000'];

export default function GeneratorForm({
  activeTab,
  setActiveTab,
  formData,
  setFormData,
  errors,
  bankTabEnabled = true,
}: GeneratorFormProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const markTouched = (field: string) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const hasVisibleError = (field: keyof PaymentData) =>
    Boolean(errors[field] && (touched[field] || Boolean((formData[field] || '').trim())));

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    markTouched(name);

    setFormData((prev) => {
      let newValue = value;

      if (name === 'ifsc') {
        newValue = value.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 11);
      } else if (name === 'accountNo') {
        newValue = value.replace(/[^0-9]/g, '');
      } else if (name === 'amount') {
        newValue = value.replace(/[^0-9.]/g, '');
        const parts = newValue.split('.');
        if (parts.length > 2) {
          return prev;
        }
        if (parts[1] && parts[1].length > 2) {
          return prev;
        }
      }

      return {
        ...prev,
        [name]: newValue,
      };
    });
  };

  const handleQuickAmount = (amt: string) => {
    setFormData((prev) => ({
      ...prev,
      amount: prev.amount === amt ? '' : amt,
    }));
  };

  return (
    <div
      id="payment-generator-form"
      className="bg-white dark:bg-zinc-900 rounded-3xl pop-card p-6 md:p-8 transition-colors duration-200"
    >
      {/* Header inside card */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-white tracking-tight">
            Build Your Pay Drop
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Live local rendering · Zero server storage
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex p-1.5 bg-[#F2F0E8] dark:bg-zinc-950 rounded-2xl border-2 border-zinc-950 dark:border-zinc-800 mb-7 gap-1.5">
        <button
          id="tab-upi"
          type="button"
          onClick={() => setActiveTab('upi')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-extrabold transition-all duration-150 cursor-pointer whitespace-nowrap ${
            activeTab === 'upi'
              ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 shadow-[2px_2px_0px_0px_#09090b]'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent'
          }`}
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          <span>UPI ID</span>
        </button>
        {bankTabEnabled && (
          <button
            id="tab-bank"
            type="button"
            onClick={() => setActiveTab('bank')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-extrabold transition-all duration-150 cursor-pointer whitespace-nowrap ${
              activeTab === 'bank'
                ? 'bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 shadow-[2px_2px_0px_0px_#09090b]'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent'
            }`}
          >
            <Landmark className="w-4 h-4 shrink-0" />
            <span>Bank Account</span>
          </button>
        )}
      </div>

      {/* Input Fields */}
      <div className="space-y-5">
        {activeTab === 'upi' ? (
          <div>
            <label
              htmlFor="upiId"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2"
            >
              Payee UPI ID <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 dark:text-zinc-400">
                <CreditCard className="w-5 h-5" />
              </div>
              <input
                type="text"
                id="upiId"
                name="upiId"
                value={formData.upiId}
                onChange={handleInputChange}
                onBlur={() => markTouched('upiId')}
                placeholder="e.g. yourname@okaxis"
                className={`w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 font-mono text-sm font-medium focus:outline-none focus:ring-4 transition-all duration-150 ${
                  hasVisibleError('upiId')
                    ? 'border-rose-500 focus:ring-rose-500/20'
                    : 'border-zinc-950 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-[#d4ff00]/30'
                }`}
              />
            </div>
            {hasVisibleError('upiId') ? (
              <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.upiId}</span>
              </p>
            ) : (
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Supports @axl, @yapl, @fam, @okaxis, @icici, @upi, and more.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Account Number */}
            <div>
              <label
                htmlFor="accountNo"
                className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2"
              >
                Account Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 dark:text-zinc-400">
                  <Landmark className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  id="accountNo"
                  name="accountNo"
                  value={formData.accountNo || ''}
                  onChange={handleInputChange}
                  onBlur={() => markTouched('accountNo')}
                  placeholder="e.g. 987654321012"
                  className={`w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 font-mono text-sm font-medium focus:outline-none focus:ring-4 transition-all duration-150 ${
                    hasVisibleError('accountNo')
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-zinc-950 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-[#d4ff00]/30'
                  }`}
                />
              </div>
              {hasVisibleError('accountNo') && (
                <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.accountNo}</span>
                </p>
              )}
            </div>

            {/* IFSC Code */}
            <div>
              <label
                htmlFor="ifsc"
                className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2"
              >
                IFSC Code <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 dark:text-zinc-400">
                  <Landmark className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  id="ifsc"
                  name="ifsc"
                  value={formData.ifsc || ''}
                  onChange={handleInputChange}
                  onBlur={() => markTouched('ifsc')}
                  placeholder="e.g. SBIN0001234"
                  className={`w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 font-mono text-sm font-medium focus:outline-none focus:ring-4 transition-all duration-150 ${
                    hasVisibleError('ifsc')
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-zinc-950 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-[#d4ff00]/30'
                  }`}
                />
              </div>
              {hasVisibleError('ifsc') && (
                <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.ifsc}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Payee Name */}
        <div>
          <label
            htmlFor="payeeName"
            className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2"
          >
            Payee / Merchant Name {activeTab === 'bank' && <span className="text-rose-500">*</span>}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 dark:text-zinc-400">
              <User className="w-5 h-5" />
            </div>
            <input
              type="text"
              id="payeeName"
              name="payeeName"
              value={formData.payeeName}
              onChange={handleInputChange}
              onBlur={() => markTouched('payeeName')}
              placeholder="e.g. Studio Drip or Aarav"
              className={`w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 text-sm font-medium focus:outline-none focus:ring-4 transition-all duration-150 ${
                hasVisibleError('payeeName')
                  ? 'border-rose-500 focus:ring-rose-500/20'
                  : 'border-zinc-950 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-[#d4ff00]/30'
              }`}
            />
          </div>
          {hasVisibleError('payeeName') && (
            <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.payeeName}</span>
            </p>
          )}
        </div>

        {/* Amount & Note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="amount"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2"
            >
              Amount (INR) <span className="text-zinc-400 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 dark:text-zinc-400">
                <IndianRupee className="w-5 h-5" />
              </div>
              <input
                type="text"
                inputMode="decimal"
                id="amount"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                placeholder="e.g. 499.00"
                className={`w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 font-mono text-sm font-semibold tabular-nums focus:outline-none focus:ring-4 transition-all duration-150 ${
                  errors.amount
                    ? 'border-rose-500 focus:ring-rose-500/20'
                    : 'border-zinc-950 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-[#d4ff00]/30'
                }`}
              />
            </div>

            {/* Interactive Quick-Tap Amount Buttons */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((amt) => {
                const isSelected = formData.amount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAmount(amt)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#d4ff00] text-zinc-950 border-zinc-950'
                        : 'bg-[#FAF9F5] dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-[#d4ff00]'
                    }`}
                  >
                    ₹{amt}
                  </button>
                );
              })}
            </div>

            {errors.amount ? (
              <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.amount}</span>
              </p>
            ) : (
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Leave blank for open amount (up to ₹1,00,000).
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="note"
              className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2"
            >
              Payment Note <span className="text-zinc-400 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-500 dark:text-zinc-400">
                <FileText className="w-5 h-5" />
              </div>
              <input
                type="text"
                id="note"
                name="note"
                value={formData.note}
                onChange={handleInputChange}
                placeholder="e.g. Matcha & Momos Split"
                maxLength={25}
                className="w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 text-sm font-medium focus:outline-none focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-4 focus:ring-[#d4ff00]/30 transition-all duration-150"
              />
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {formData.note.length}/25 chars (banking app safe limit).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
