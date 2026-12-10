'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, HeartHandshake, KeyRound, Sparkles } from 'lucide-react';
import { APP_TITLE, PUSKESMAS_NAME } from '@/data/mockData';
import { useTpt } from '@/context/TptContext';
import { ToastBanner } from '@/components/ui/ToastBanner';
import { SipitaLogo } from '@/components/ui/SipitaLogo';
import { FamilyPortal } from '@/components/keluarga/FamilyPortal';

export default function KeluargaRoutePage() {
  const { isHydrated, currentUser, loginFamilyByCodePin, quickDemoFamilyLogin } = useTpt();
  const [familyCode, setFamilyCode] = useState('CIRACAS-01');
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const kodeParam = params.get('kode');
    if (kodeParam) {
      queueMicrotask(() => {
        if (active) setFamilyCode(kodeParam.toUpperCase());
      });
    }
    return () => {
      active = false;
    };
  }, []);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] px-8 py-7 flex items-center gap-4">
          <SipitaLogo size="lg" />
          <div>
            <p className="text-lg font-bold text-[#0F172A]">{APP_TITLE}</p>
            <p className="text-sm text-[#475569]">Memuat Portal Keluarga PMO Mandiri...</p>
          </div>
        </div>
      </div>
    );
  }

  if (currentUser?.role === 'keluarga') {
    return (
      <>
        <ToastBanner />
        <FamilyPortal />
      </>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginFamilyByCodePin(familyCode, pin);
    if (!res.ok) {
      setErrorMsg(res.error || 'Kode Keluarga atau PIN tidak cocok.');
    } else {
      setErrorMsg('');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-4 sm:p-6">
      <ToastBanner />

      <div className="max-w-md w-full mx-auto pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] text-xs font-bold text-[#0F172A]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Halaman Login Utama
        </Link>
      </div>

      <main className="max-w-md w-full mx-auto my-6 bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <SipitaLogo size="login" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-xs font-bold text-[#0F766E]">
            <HeartHandshake className="w-4 h-4" />
            1 Keluarga 1 Aplikasi (OAT + TPT)
          </span>
          <h1 className="text-2xl font-bold text-[#0F172A]">Portal Pasien &amp; Keluarga</h1>
          <p className="text-sm text-[#475569]">
            Masuk cepat tanpa password rumit menggunakan Kode Keluarga &amp; PIN 4 angka dari{' '}
            {PUSKESMAS_NAME}.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#DC2626] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="keluarga-code"
              className="block text-sm font-bold text-[#0F172A] mb-1.5"
            >
              Kode Keluarga
            </label>
            <input
              id="keluarga-code"
              type="text"
              required
              value={familyCode}
              onChange={(e) => setFamilyCode(e.target.value.toUpperCase())}
              placeholder="Contoh: CIRACAS-01"
              className="w-full min-h-[50px] px-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-base font-mono font-bold text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label
              htmlFor="keluarga-pin"
              className="block text-sm font-bold text-[#0F172A] mb-1.5"
            >
              PIN Akses (4 Angka)
            </label>
            <input
              id="keluarga-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="Masukkan 4 angka PIN (Demo: 1234)"
              className="w-full min-h-[52px] px-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xl tracking-[0.4em] font-mono font-bold text-center text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[54px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-5 h-5" />
            <span>Masuk Portal Keluarga</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#059669] text-center">
            Akses Demo 1-Klik
          </p>
          <button
            type="button"
            onClick={() => quickDemoFamilyLogin('CIRACAS-01')}
            className="w-full min-h-[54px] rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] border-2 border-[#059669] text-[#059669] text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            <span>Masuk Demo Keluarga CIRACAS-01 (PIN: 1234)</span>
          </button>
        </div>
      </main>

      <footer className="text-center text-xs text-[#475569] py-2">
        {APP_TITLE} — {PUSKESMAS_NAME}
      </footer>
    </div>
  );
}
