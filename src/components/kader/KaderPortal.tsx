'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Lock,
  LogOut,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { PUSKESMAS_CONSULT_PHONE, PUSKESMAS_NAME } from '@/data/mockData';
import type { FamilyMember, KaderTab, SideEffectModalTarget } from '@/types/tpt';
import {
  evaluatePatientTPTStatus,
  isVisitNoShow,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { SideEffectModal } from '@/components/ui/SideEffectModal';
import { ResetConfirmModal } from '@/components/ui/ResetConfirmModal';
import { KaderTaskCard } from '@/components/kader/KaderTaskCard';
import { SipitaLogo } from '@/components/ui/SipitaLogo';

interface KaderNavSnap {
  tab: KaderTab;
  verifyingPatientId: string | null;
}

export function KaderPortal() {
  const { currentUser, patients, logout, showToast, resetDemoData } = useTpt();
  const [kaderTab, setKaderTab] = useState<KaderTab>('today');
  const [verifyingPatientId, setVerifyingPatientId] = useState<string | null>(null);
  const [kaderHistory, setKaderHistory] = useState<KaderNavSnap[]>([]);
  const [showResetModal, setShowResetModal] = useState(false);

  const [sideEffectTarget, setSideEffectTarget] = useState<{
    target: SideEffectModalTarget;
    mild: string[];
    severe: string[];
    notes: string;
  } | null>(null);

  const navigateKader = (nextTab: KaderTab, nextVerifyingId: string | null) => {
    if (nextTab === kaderTab && nextVerifyingId === verifyingPatientId) return;
    setKaderHistory((prev) => [
      ...prev.slice(-19),
      { tab: kaderTab, verifyingPatientId },
    ]);
    setKaderTab(nextTab);
    setVerifyingPatientId(nextVerifyingId);
  };

  const goBackKader = () => {
    setKaderHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setKaderTab(last.tab);
      setVerifyingPatientId(last.verifyingPatientId);
      return prev.slice(0, -1);
    });
  };

  // Isolasi Privasi Medis (Privacy-by-Design):
  // - Hanya warga di RW binaan Kader
  // - Jika kaderConsentGiven === false (default), HANYA tampilkan tiket netral untuk:
  //   (1) Keluarga tanpa smartphone (hasSmartphone === false), atau
  //   (2) Belum terverifikasi alamat penghuninya (!fieldVerified), atau
  //   (3) Terlewat jadwal kunjungan (No-Show).
  // - Jika kaderConsentGiven === true, keluarga tampil dengan mode pendampingan disetujui pasien.
  const kaderPatients = useMemo(() => {
    if (!currentUser || currentUser.role !== 'kader') return [];
    return patients.filter((p) => {
      if (p.rw !== currentUser.rw) return false;
      if (!p.geneXpertResult || !p.geneXpertResult.startsWith('MTB Detected')) return false;
      if (p.kaderConsentGiven) return true;
      const needsNeutralTicket =
        p.hasSmartphone === false || !p.fieldVerified || isVisitNoShow(p);
      return needsNeutralTicket;
    });
  }, [patients, currentUser]);

  const kaderActiveTasks = useMemo(
    () =>
      kaderPatients
        .filter((p) => {
          if (p.kaderConsentGiven) {
            return evaluatePatientTPTStatus(p).warningActive;
          }
          // Untuk tiket netral (tanpa consent): aktif jika belum verifikasi, tanpa HP belum dijadwalkan, atau No-Show
          return (
            !p.fieldVerified ||
            isVisitNoShow(p) ||
            (p.hasSmartphone === false && !p.plannedVisitDate)
          );
        })
        .sort((a, b) => {
          const aNoShow = isVisitNoShow(a);
          const bNoShow = isVisitNoShow(b);
          if (aNoShow !== bNoShow) return aNoShow ? -1 : 1;
          return 0;
        }),
    [kaderPatients]
  );

  const kaderCompletedTasks = useMemo(() => {
    const activeIds = new Set(kaderActiveTasks.map((p) => p.id));
    return kaderPatients.filter((p) => !activeIds.has(p.id));
  }, [kaderPatients, kaderActiveTasks]);

  const displayedList = kaderTab === 'today' ? kaderActiveTasks : kaderCompletedTasks;

  const neutralConsultText = `Halo Petugas ${PUSKESMAS_NAME}, saya ${
    currentUser?.name || 'Kader'
  } (Kader ${
    currentUser?.rw || ''
  }). Saya sedang melakukan kunjungan verifikasi data keluarga & penjadwalan kunjungan di lapangan, ingin berkoordinasi dengan petugas Puskesmas.`;

  const handleOpenConsultWA = () => {
    const url = `https://wa.me/${PUSKESMAS_CONSULT_PHONE}?text=${encodeURIComponent(
      neutralConsultText
    )}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCopyConsultWA = async () => {
    try {
      await navigator.clipboard.writeText(neutralConsultText);
      showToast('Pesan koordinasi berhasil disalin! Siap ditempel ke WhatsApp.', 'success');
    } catch {
      showToast('Gagal menyalin pesan secara otomatis.', 'error');
    }
  };

  const handleOpenSideEffectModal = (target: SideEffectModalTarget, member: FamilyMember) => {
    setSideEffectTarget({
      target,
      mild: member.sideEffects?.mild ? [...member.sideEffects.mild] : [],
      severe: member.sideEffects?.severe ? [...member.sideEffects.severe] : [],
      notes: member.sideEffects?.notes || '',
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-28 sm:pb-16">
      {/* Header Medical Deep Teal Kontras Tinggi */}
      <header className="bg-[#0F766E] text-[#FFFFFF] px-4 sm:px-6 py-4 sticky top-0 z-30 border-b border-[#115E59]">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SipitaLogo size="sm" onDarkHeader />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#CCFBF1] uppercase tracking-wide">
                SI-PITA CIRACAS • Portal Kader {currentUser?.rw}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight break-words">
                Halo, {currentUser?.name}
              </h1>
              <p className="text-xs text-[#CCFBF1]">{PUSKESMAS_NAME}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="min-h-[52px] px-6 py-3 rounded-full border-2 border-[#FFFFFF] bg-transparent hover:bg-[#115E59] text-[#FFFFFF] text-lg font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <LogOut className="w-5 h-5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Tombol Kembali Riwayat Kader */}
        {(kaderHistory.length > 0 || verifyingPatientId !== null) && (
          <div>
            <button
              type="button"
              onClick={() => {
                if (kaderHistory.length > 0) {
                  goBackKader();
                } else {
                  setVerifyingPatientId(null);
                }
              }}
              className="min-h-[52px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FFFFFF] border-2 border-[#CBD5E1] hover:border-[#0F766E] text-[#0F172A] text-lg font-bold cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Kembali</span>
            </button>
          </div>
        )}

        {/* Banner Privacy-by-Design UU Kesehatan */}
        <div className="bg-[#F0FDFA] border-2 border-[#99F6E4] rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <div className="p-2.5 bg-[#0F766E] text-[#FFFFFF] rounded-xl shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-lg font-bold text-[#0F172A]">
              Perlindungan Kerahasiaan Medis Warga (UU Kesehatan)
            </p>
            <p className="text-base text-[#475569] leading-snug">
              Tiket kunjungan lapangan menampilkan verifikasi alamat, penghuni rumah, dan jadwal ke{' '}
              {PUSKESMAS_NAME}. Informasi pendampingan obat hanya terbuka apabila pasien telah
              memberikan <strong>Persetujuan (Informed Consent)</strong> di Puskesmas.
            </p>
          </div>
        </div>

        {/* TOMBOL BANTUAN PETUGAS PUSKESMAS (WHATSAPP) */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleOpenConsultWA}
              className="flex-1 min-h-[56px] bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-lg sm:text-xl font-bold rounded-full px-5 py-3 flex items-center justify-center gap-3 cursor-pointer text-center"
            >
              <Phone className="w-6 h-6 text-[#A7F3D0] shrink-0" />
              <span>Tanya Petugas Puskesmas Ciracas (WhatsApp)</span>
            </button>
            <button
              type="button"
              onClick={handleCopyConsultWA}
              className="min-h-[52px] px-5 py-3 rounded-full border-2 border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#0F766E] text-[#0F172A] text-base sm:text-lg font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <Copy className="w-5 h-5" />
              <span>Salin Pesan</span>
            </button>
          </div>
        </div>

        {/* Ringkasan Tugas Wilayah */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#FEF2F2] border-2 border-[#FCA5A5] rounded-2xl p-5 sm:p-6">
            <p className="text-lg font-bold text-[#DC2626]">
              Tiket Kunjungan Aktif ({currentUser?.rw})
            </p>
            <p className="text-4xl font-bold text-[#0F172A] mt-2">
              {kaderActiveTasks.length} Keluarga
            </p>
            <p className="text-base text-[#475569] mt-1 leading-snug">
              Khusus keluarga tanpa HP, belum verifikasi alamat, terlewat jadwal, atau disetujui
              pasien.
            </p>
          </div>
          <div className="bg-[#ECFDF5] border-2 border-[#6EE7B7] rounded-2xl p-5 sm:p-6">
            <p className="text-lg font-bold text-[#059669]">Terverifikasi / Terjadwal</p>
            <p className="text-4xl font-bold text-[#0F172A] mt-2">
              {kaderCompletedTasks.length} Keluarga
            </p>
            <p className="text-base text-[#475569] mt-1 leading-snug">
              Keluarga di {currentUser?.rw} yang sudah selesai diverifikasi atau dijadwalkan.
            </p>
          </div>
        </div>

        {/* Navigasi 2 Tab Besar (Ramah Lansia) */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 bg-[#FFFFFF] p-2 rounded-2xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => navigateKader('today', null)}
            className={`min-h-[56px] rounded-xl text-base sm:text-xl font-bold transition-colors cursor-pointer px-2 sm:px-4 leading-tight ${
              kaderTab === 'today'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
            }`}
          >
            Tiket Hari Ini ({kaderActiveTasks.length})
          </button>
          <button
            type="button"
            onClick={() => navigateKader('completed', null)}
            className={`min-h-[56px] rounded-xl text-base sm:text-xl font-bold transition-colors cursor-pointer px-2 sm:px-4 leading-tight ${
              kaderTab === 'completed'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
            }`}
          >
            Riwayat Selesai ({kaderCompletedTasks.length})
          </button>
        </div>

        {/* Daftar Kartu Tugas Kader */}
        {displayedList.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            large
            title={
              kaderTab === 'today'
                ? `Semua Tiket Kunjungan di ${currentUser?.rw} Sudah Selesai!`
                : 'Belum Ada Riwayat Selesai'
            }
            description={
              kaderTab === 'today'
                ? `Tidak ada tiket kunjungan lapangan aktif di ${currentUser?.rw}. Terima kasih atas pendampingan Ibu/Bapak Kader!`
                : 'Keluarga yang sudah selesai diverifikasi atau dijadwalkan akan muncul di sini.'
            }
            tone="white"
          />
        ) : (
          <div className="space-y-6">
            {displayedList.map((patient, idx) => (
              <KaderTaskCard
                key={patient.id}
                patient={patient}
                index={idx}
                isVerifying={verifyingPatientId === patient.id}
                onStartVerifying={() => navigateKader(kaderTab, patient.id)}
                onStopVerifying={() => {
                  if (kaderHistory.length > 0) {
                    goBackKader();
                  } else {
                    setVerifyingPatientId(null);
                  }
                }}
                onOpenSideEffectModal={handleOpenSideEffectModal}
              />
            ))}
          </div>
        )}

        {/* Footer dengan tombol Reset Simulasi */}
        <div className="pt-2 pb-4 flex flex-wrap items-center justify-center gap-3 text-base text-[#475569]">
          <span>SI-PITA CIRACAS • Portal Kader {currentUser?.rw}</span>
          <span aria-hidden="true">•</span>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 font-bold text-[#0F766E] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reset Data Simulasi
          </button>
        </div>
      </main>

      {/* Sticky Bottom Thumb-Zone WhatsApp Bar untuk Layar HP Kader */}
      <div className="fixed bottom-0 inset-x-0 z-30 sm:hidden bg-[#FFFFFF] border-t-2 border-[#0F766E] p-3">
        <button
          type="button"
          onClick={handleOpenConsultWA}
          className="w-full min-h-[54px] bg-[#0F766E] text-[#FFFFFF] text-base font-bold rounded-full px-4 py-3 flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Phone className="w-5 h-5 text-[#A7F3D0] shrink-0" />
          <span>Tanya Petugas Puskesmas Ciracas (WA)</span>
        </button>
      </div>

      {/* Modal Efek Samping (hanya terbuka dari kartu dengan Informed Consent aktif) */}
      {sideEffectTarget && (
        <SideEffectModal
          target={sideEffectTarget.target}
          initialMild={sideEffectTarget.mild}
          initialSevere={sideEffectTarget.severe}
          initialNotes={sideEffectTarget.notes}
          onClose={() => setSideEffectTarget(null)}
          variant="kader"
        />
      )}

      <ResetConfirmModal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={resetDemoData}
      />
    </div>
  );
}
