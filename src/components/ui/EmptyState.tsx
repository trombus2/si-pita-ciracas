'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: 'white' | 'cream' | 'mint' | 'lilac';
  large?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  tone = 'white',
  large = false,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const bgMap: Record<NonNullable<EmptyStateProps['tone']>, string> = {
    white: 'bg-[#FFFFFF] border border-[#E2E8F0]',
    cream: 'bg-[#FFFBEB] border border-[#FDE68A]',
    mint: 'bg-[#ECFDF5] border border-[#A7F3D0]',
    lilac: 'bg-[#F8FAFC] border border-[#E2E8F0]',
  };

  return (
    <div className={`${bgMap[tone]} rounded-2xl p-8 text-center space-y-3`}>
      <div
        className={`${
          large ? 'w-14 h-14' : 'w-11 h-11'
        } rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#0F766E] flex items-center justify-center mx-auto`}
      >
        <Icon className={large ? 'w-8 h-8' : 'w-6 h-6'} />
      </div>
      <h3 className={`${large ? 'text-2xl' : 'text-lg'} font-bold text-[#0F172A]`}>{title}</h3>
      <p className={`${large ? 'text-lg' : 'text-sm'} text-[#475569] max-w-lg mx-auto leading-relaxed`}>
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-[#0F766E] bg-[#FFFFFF] hover:bg-[#F0FDFA] text-[#0F766E] text-sm font-semibold cursor-pointer transition-colors"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
