'use client';

import React, { useState } from 'react';

interface SipitaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'login';
  onDarkHeader?: boolean;
  className?: string;
}

export function SipitaLogo({
  size = 'md',
  onDarkHeader = false,
  className = '',
}: SipitaLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const heightClass =
    size === 'login'
      ? 'h-14 sm:h-16'
      : size === 'lg'
      ? 'h-12'
      : size === 'sm'
      ? 'h-8'
      : 'h-10';

  return (
    <div
      className={`inline-flex items-center shrink-0 ${
        onDarkHeader ? 'bg-[#FFFFFF] rounded-xl px-2.5 py-1 border border-[#E2E8F0]' : ''
      } ${className}`}
    >
      {!imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/logo-sipita.png"
          alt="Logo SI-PITA CIRACAS — Puskesmas Kecamatan Ciracas"
          onError={() => setImgFailed(true)}
          className={`${heightClass} w-auto object-contain select-none`}
        />
      ) : (
        <div className="inline-flex items-center gap-2 pr-1">
          <svg
            viewBox="0 0 40 40"
            className={`${size === 'login' ? 'w-11 h-11' : 'w-8 h-8'} shrink-0`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect width="40" height="40" rx="10" fill="#0F766E" />
            <path
              d="M20 7L30 11.5V19.5C30 25.8 25.7 31.3 20 33C14.3 31.3 10 25.8 10 19.5V11.5L20 7Z"
              fill="#FFFFFF"
              fillOpacity="0.16"
              stroke="#FFFFFF"
              strokeWidth="1.8"
            />
            <path d="M20 13V25M14 19H26" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
          <div className="leading-tight">
            <span className="block font-bold text-sm sm:text-base text-[#0F172A] tracking-tight">
              SI-PITA
            </span>
            <span className="block font-bold text-[10px] sm:text-xs text-[#0F766E] tracking-wider">
              CIRACAS
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
