'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useTpt } from '@/context/TptContext';

export function ToastBanner() {
  const { toast, dismissToast, currentUser } = useTpt();
  if (!toast) return null;

  const isKader = currentUser?.role === 'kader';
  const isWarning = toast.type === 'warning';
  const isError = toast.type === 'error';

  const boxStyle = isError
    ? 'bg-[#FEF2F2] text-[#DC2626] border-2 border-[#DC2626]'
    : isWarning
    ? 'bg-[#FFFBEB] text-[#0F172A] border-2 border-[#D97706]'
    : 'bg-[#0F766E] text-[#FFFFFF] border-2 border-[#059669]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-4 right-4 z-50 no-print ${
        isKader ? 'left-4 sm:left-auto sm:max-w-lg' : 'left-4 sm:left-auto max-w-md'
      }`}
    >
      <div
        className={`flex items-start gap-3 px-5 py-3.5 rounded-2xl ${boxStyle} ${
          isKader ? 'text-base sm:text-lg font-semibold py-4' : 'text-sm font-medium'
        }`}
      >
        {isError ? (
          <AlertTriangle
            className={`${isKader ? 'w-6 h-6' : 'w-5 h-5'} shrink-0 mt-0.5 text-[#DC2626]`}
          />
        ) : isWarning ? (
          <AlertTriangle
            className={`${isKader ? 'w-6 h-6' : 'w-5 h-5'} shrink-0 mt-0.5 text-[#D97706]`}
          />
        ) : (
          <CheckCircle2
            className={`${isKader ? 'w-6 h-6' : 'w-5 h-5'} shrink-0 mt-0.5 text-[#A7F3D0]`}
          />
        )}
        <span className="flex-1 leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Tutup notifikasi"
          className={`p-1 cursor-pointer shrink-0 ${
            isError || isWarning
              ? 'text-[#475569] hover:text-[#0F172A]'
              : 'text-[#ECFDF5] hover:text-[#FFFFFF]'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
