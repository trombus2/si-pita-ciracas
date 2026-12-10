'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Baby,
  Building2,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  APP_SUBTITLE,
  APP_TITLE,
  PUSKESMAS_NAME,
  USER_ACCOUNTS,
} from '@/data/mockData';
import { useTpt } from '@/context/TptContext';
import { SipitaLogo } from '@/components/ui/SipitaLogo';

export function LoginPage() {
  const { login, quickDemoLogin, loginFamilyByCodePin, quickDemoFamilyLogin } = useTpt();
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [familyCodeInput, setFamilyCodeInput] = useState('CIRACAS-01');
  const [familyPinInput, setFamilyPinInput] = useState('');
  const [familyError, setFamilyError] = useState('');

  const kaderAccounts = USER_ACCOUNTS.filter((u) => u.role === 'kader');
  const posyanduAccounts = USER_ACCOUNTS.filter((u) => u.role === 'posyandu');
  const sekolahAccounts = USER_ACCOUNTS.filter((u) => u.role === 'sekolah');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(loginUsername, loginPassword);
    if (!res.ok) {
      setLoginError(res.error || 'Login gagal.');
    } else {
      setLoginError('');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-4 sm:p-8">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 py-2">
        <div className="flex items-center gap-3">
          <SipitaLogo size="sm" />
          <span className="text-xs font-semibold text-[#475569] hidden sm:inline">
            {PUSKESMAS_NAME}
          </span>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-xs font-bold text-[#0F766E]">
          Terintegrasi • 6 RW &amp; 5 Jejaring Ciracas
        </span>
      </header>

      {/* Main Split Card */}
      <main className="max-w-6xl w-full mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Editorial Hero Card */}
        <section className="lg:col-span-6 bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-7 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="mb-5">
              <SipitaLogo size="login" />
            </div>

            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-xs font-bold text-[#0F766E] mb-4">
              {PUSKESMAS_NAME}
            </span>

            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight leading-tight">
              {APP_TITLE}
            </h1>
            <p className="text-base sm:text-lg font-semibold text-[#0F766E] mt-1.5">
              {APP_SUBTITLE}
            </p>
            <p className="text-sm text-[#475569] mt-3 leading-relaxed">
              Platform penelusuran kontak erat dan manajemen Terapi Pencegahan Tuberkulosis (TPT)
              lintas RW, Posyandu, Pustu, Klinik, UKS Sekolah, serta rujukan RSUD.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#ECFDF5] border border-[#A7F3D0] p-4 rounded-xl">
                <p className="text-xs font-bold text-[#059669] flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 shrink-0" />
                  Portal Nakes Ciracas
                </p>
                <p className="text-xs text-[#0F172A] mt-1">
                  Hard-Stop TCM, 5 Status TPT Kemenkes, Rujukan RSUD &amp; Klaster Sekolah.
                </p>
              </div>
              <div className="bg-[#FFFBEB] border border-[#FDE68A] p-4 rounded-xl">
                <p className="text-xs font-bold text-[#D97706] flex items-center gap-1.5">
                  <Users className="w-4 h-4 shrink-0" />
                  Portal Kader RW (01–06)
                </p>
                <p className="text-xs text-[#0F172A] mt-1">
                  Ramah dewasa tua (teks ≥18px), edukasi awam, verifikasi komorbid &amp; jadwal.
                </p>
              </div>
              <div className="bg-[#F0FDFA] border border-[#99F6E4] p-4 rounded-xl">
                <p className="text-xs font-bold text-[#0F766E] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 shrink-0" />
                  Jejaring Posyandu &amp; UKS
                </p>
                <p className="text-xs text-[#0F172A] mt-1">
                  Lapor temuan balita/siswa &amp; penelusuran kontak erat lingkungan sekolah.
                </p>
              </div>
              <div className="bg-[#FEF2F2] border border-[#FECACA] p-4 rounded-xl">
                <p className="text-xs font-bold text-[#DC2626] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  High-Alert Clarity
                </p>
                <p className="text-xs text-[#0F172A] mt-1">
                  Penanda warna medis kontras untuk warning TPT, No-Show, rujukan, &amp; klaster.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
            <span>Mengacu Juknis ILTB Kemenkes RI &amp; WHO</span>
            <span className="font-semibold text-[#0F766E]">Sinkron Real-Time</span>
          </div>
        </section>

        {/* Right: Login & Quick Demo Accounts */}
        <section className="lg:col-span-6 bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-7 sm:p-10 flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">Masuk ke Sistem</h2>
            <p className="text-sm text-[#475569] mt-1">
              Gunakan kredensial petugas Puskesmas, Kader RW, Posyandu, atau Pembina UKS Sekolah.
            </p>

            {loginError && (
              <div
                role="alert"
                className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#DC2626] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Nama Pengguna (Username)
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  placeholder="Contoh: nakes atau kader_rw01"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full px-4 py-3 text-base bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Kata Sandi
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  placeholder="Masukkan kata sandi"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-4 py-3 text-base bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] font-semibold text-base rounded-xl px-6 py-3.5 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyRound className="w-5 h-5" />
                Masuk Sekarang
              </button>
            </form>
          </div>

          {/* Akun Demo Cepat */}
          <div className="pt-5 border-t border-[#E2E8F0] space-y-3">
            {/* Kartu Akses Cepat Portal Pasien & Keluarga (PMO Mandiri) */}
            <div className="bg-[#ECFDF5] border-2 border-[#6EE7B7] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="w-5 h-5 text-[#059669] shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      Portal Pasien &amp; Keluarga (PMO Mandiri)
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      1 Keluarga 1 Aplikasi (OAT + TPT) — Masuk pakai Kode &amp; PIN 4 Angka
                    </p>
                  </div>
                </div>
                <Link
                  href="/keluarga"
                  className="text-xs font-bold text-[#059669] underline hover:text-[#047857]"
                >
                  Buka /keluarga →
                </Link>
              </div>

              {familyError && (
                <p className="text-xs font-bold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-1.5">
                  {familyError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  aria-label="Kode Keluarga"
                  value={familyCodeInput}
                  onChange={(e) => setFamilyCodeInput(e.target.value.toUpperCase())}
                  placeholder="CIRACAS-01"
                  className="px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-mono font-bold text-[#0F172A]"
                />
                <input
                  type="password"
                  aria-label="PIN 4 Angka"
                  inputMode="numeric"
                  maxLength={4}
                  value={familyPinInput}
                  onChange={(e) =>
                    setFamilyPinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))
                  }
                  placeholder="PIN (1234)"
                  className="px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-mono font-bold text-[#0F172A]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = loginFamilyByCodePin(familyCodeInput, familyPinInput);
                    if (!res.ok) setFamilyError(res.error || 'Kode/PIN tidak sesuai.');
                    else setFamilyError('');
                  }}
                  className="px-3 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  Masuk PIN
                </button>
              </div>

              <button
                type="button"
                onClick={() => quickDemoFamilyLogin('CIRACAS-01')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#D1FAE5] border border-[#059669] text-[#059669] text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer"
              >
                <span>🏠 Masuk Demo Keluarga (CIRACAS-01 • PIN: 1234 — OAT + 2 TPT)</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] pt-1">
              Isi Akun Demo Cepat Petugas (1 Klik Langsung Masuk)
            </p>

            <button
              type="button"
              onClick={() => quickDemoLogin('nakes')}
              className="w-full text-left px-4 py-3 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0F172A] text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between"
            >
              <span>🩺 Login sebagai dr. Nakes Puskesmas Kecamatan Ciracas (RW 01–06)</span>
              <ChevronRight className="w-4 h-4 text-[#0F766E] shrink-0" />
            </button>

            <div>
              <p className="text-[11px] font-bold text-[#475569] mb-2">
                Pilih Cepat Kader Kesehatan RW (Data Terisolasi per Wilayah):
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {kaderAccounts.map((kaderAcc) => (
                  <button
                    key={kaderAcc.username}
                    type="button"
                    onClick={() => quickDemoLogin(kaderAcc.username)}
                    className="px-3 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#0F766E] hover:bg-[#F0FDFA] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer flex flex-col items-start text-left"
                  >
                    <span className="font-bold text-[#0F766E]">{kaderAcc.rw}</span>
                    <span className="text-[11px] text-[#475569] truncate w-full">
                      {kaderAcc.shortName || kaderAcc.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {(posyanduAccounts.length > 0 || sekolahAccounts.length > 0) && (
              <div>
                <p className="text-[11px] font-bold text-[#475569] mb-2">
                  Akun Jejaring Mitra Puskesmas Kecamatan Ciracas (Posyandu &amp; UKS Sekolah):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {posyanduAccounts.map((acc) => (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() => quickDemoLogin(acc.username)}
                      className="px-3.5 py-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 text-left"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Baby className="w-4 h-4 text-[#059669] shrink-0" />
                        <span className="truncate">
                          <strong className="text-[#059669] block truncate">
                            {acc.namaUnit || 'Posyandu Ciracas'}
                          </strong>
                          <span className="text-[11px] text-[#475569]">{acc.name}</span>
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#059669] shrink-0" />
                    </button>
                  ))}
                  {sekolahAccounts.map((acc) => (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() => quickDemoLogin(acc.username)}
                      className="px-3.5 py-2.5 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 text-left"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <GraduationCap className="w-4 h-4 text-[#D97706] shrink-0" />
                        <span className="truncate">
                          <strong className="text-[#B45309] block truncate">
                            {acc.namaUnit || 'UKS Sekolah Ciracas'}
                          </strong>
                          <span className="text-[11px] text-[#475569]">{acc.name}</span>
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#D97706] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-center text-xs text-[#475569] py-2">
        {APP_TITLE} — {PUSKESMAS_NAME} • Akun demo menggunakan kata sandi{' '}
        <span className="font-mono font-bold text-[#0F172A]">123</span>
      </footer>
    </div>
  );
}
