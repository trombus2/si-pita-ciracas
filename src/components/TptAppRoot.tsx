'use client';

import React from 'react';
import { useTpt } from '@/context/TptContext';
import { ToastBanner } from '@/components/ui/ToastBanner';
import { LoginPage } from '@/components/auth/LoginPage';
import { KaderPortal } from '@/components/kader/KaderPortal';
import { NakesShell } from '@/components/nakes/NakesShell';
import { PosyanduPortal } from '@/components/jejaring/PosyanduPortal';
import { SekolahPortal } from '@/components/jejaring/SekolahPortal';
import { FamilyPortal } from '@/components/keluarga/FamilyPortal';
import { SipitaLogo } from '@/components/ui/SipitaLogo';

export function TptAppRoot() {
  const { isHydrated, currentUser } = useTpt();

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] px-8 py-7 flex items-center gap-4">
          <SipitaLogo size="lg" />
          <div>
            <p className="text-lg font-bold text-[#0F172A]">SI-PITA CIRACAS</p>
            <p className="text-sm text-[#475569]">
              Memuat data sinkronisasi Puskesmas Kecamatan Ciracas...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastBanner />
      {!currentUser ? (
        <LoginPage />
      ) : currentUser.role === 'kader' ? (
        <KaderPortal />
      ) : currentUser.role === 'posyandu' ? (
        <PosyanduPortal />
      ) : currentUser.role === 'sekolah' ? (
        <SekolahPortal />
      ) : currentUser.role === 'keluarga' ? (
        <FamilyPortal />
      ) : (
        <NakesShell />
      )}
    </>
  );
}
