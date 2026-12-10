'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Hospital,
  Lock,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import {
  KADER_EDUCATION_TALKING_POINTS,
  KADER_NON_MEDICAL_BARRIERS,
  PUSKESMAS_NAME,
  TPT_BARRIER_REASONS,
} from '@/data/mockData';
import type { FamilyMember, IndexPatient, SideEffectModalTarget } from '@/types/tpt';
import {
  evaluatePatientTPTStatus,
  evaluateTptEligibility,
  formatDateIndo,
  getCardThemeClasses,
  getEffectiveTptStatus,
  getJejaringBadgeClass,
  getMemberCardVisualState,
  getPatientCardVisualState,
  getReferralDisplayHospital,
  getTptOutcomeBadgeClass,
  getTptOutcomeLabel,
  isVisitNoShow,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';
import { KaderVerificationForm } from '@/components/kader/KaderVerificationForm';

interface KaderTaskCardProps {
  patient: IndexPatient;
  index: number;
  isVerifying: boolean;
  onStartVerifying: () => void;
  onStopVerifying: () => void;
  onOpenSideEffectModal: (target: SideEffectModalTarget, member: FamilyMember) => void;
}

export function KaderTaskCard({
  patient,
  index,
  isVerifying,
  onStartVerifying,
  onStopVerifying,
  onOpenSideEffectModal,
}: KaderTaskCardProps) {
  const {
    updatePatientFields,
    toggleRefusalReason,
    saveKaderScheduleAndEdu,
    saveKaderNeutralTicket,
    showToast,
  } = useTpt();

  const hasConsent = Boolean(patient.kaderConsentGiven);
  const noShow = isVisitNoShow(patient);

  // State khusus Tiket Tugas Lapangan Netral (kaderConsentGiven === false)
  const [neutralMembers, setNeutralMembers] = useState(
    () =>
      (patient.familyMembers || []).map((m) => ({
        id: m.id,
        name: m.name,
        age: String(m.age),
        relation: m.relation,
        livesTogether: m.livesTogether,
      }))
  );
  const [newNeutralName, setNewNeutralName] = useState('');
  const [newNeutralAge, setNewNeutralAge] = useState('');
  const [newNeutralRelation, setNewNeutralRelation] = useState('Anggota Rumah');
  const [neutralBarrier, setNeutralBarrier] = useState(patient.kaderNonMedicalBarrier || '');
  const [neutralVisitDate, setNeutralVisitDate] = useState(patient.plannedVisitDate || '');
  const [neutralNotes, setNeutralNotes] = useState(patient.plannedVisitNotes || '');

  // =========================================================================
  // MODE PRIVACY-BY-DESIGN (kaderConsentGiven === false — DEFAULT)
  // 100% menyembunyikan diagnosis TB, GeneXpert, TB RO, komorbid, TPT/OAT, & nama obat!
  // =========================================================================
  if (!hasConsent) {
    const neutralTier =
      noShow || !patient.fieldVerified || (patient.hasSmartphone === false && !patient.plannedVisitDate)
        ? 'red'
        : patient.plannedVisitDate
        ? 'amber'
        : 'green';
    const neutralTheme = getCardThemeClasses(neutralTier);

    const handleAddNeutralMember = () => {
      const ageNum = Number(newNeutralAge);
      if (!newNeutralName.trim() || newNeutralAge === '' || Number.isNaN(ageNum)) {
        showToast('Isi nama dan perkiraan umur penghuni rumah terlebih dahulu.', 'warning');
        return;
      }
      setNeutralMembers((prev) => [
        ...prev,
        {
          id: undefined as unknown as string,
          name: newNeutralName.trim(),
          age: String(ageNum),
          relation: newNeutralRelation,
          livesTogether: true,
        },
      ]);
      setNewNeutralName('');
      setNewNeutralAge('');
    };

    const handleSaveNeutral = (e: React.FormEvent) => {
      e.preventDefault();
      saveKaderNeutralTicket(patient.id, {
        members: neutralMembers.map((m) => ({
          id: m.id || undefined,
          name: m.name,
          age: Number(m.age) || 0,
          relation: m.relation,
          livesTogether: m.livesTogether,
        })),
        plannedVisitDate: neutralVisitDate,
        nonMedicalBarrier: neutralBarrier,
        notes: neutralNotes,
      });
    };

    return (
      <div className={`rounded-2xl overflow-hidden ${neutralTheme.cardClass}`}>
        <div
          className={`px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-base sm:text-lg font-bold ${neutralTheme.ribbonClass}`}
        >
          <span className="flex items-center gap-2">
            {noShow ? (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            ) : (
              <Lock className="w-5 h-5 shrink-0" />
            )}
            {noShow
              ? `PENGINGAT JADWAL TERLEWAT (${formatDateIndo(patient.plannedVisitDate)})`
              : !patient.fieldVerified
              ? 'TIKET VERIFIKASI PENGHUNI RUMAH'
              : 'TIKET PENGINGAT JADWAL PUSKESMAS'}
          </span>
          <span className="px-3 py-0.5 rounded-full bg-[#FFFFFF] text-[#0F172A] text-xs font-bold">
            Mode Privasi Medis
          </span>
        </div>

        <div className={`p-5 sm:p-6 space-y-3 ${neutralTheme.headerClass}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0F766E] text-[#FFFFFF] text-sm font-bold">
              <Lock className="w-4 h-4" />
              Data Medis Terlindungi (Tanpa Diagnosis)
            </span>
            {patient.hasSmartphone === false && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] text-sm font-bold">
                <Smartphone className="w-4 h-4" />
                Keluarga Tanpa Smartphone
              </span>
            )}
            {patient.fieldVerified && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669] text-sm font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Alamat &amp; Penghuni Terverifikasi ✓
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Verifikasi Data Keluarga &amp; Pengingat Jadwal {PUSKESMAS_NAME}
          </h2>
          <p className="text-lg font-bold text-[#0F766E]">Keluarga {patient.name}</p>
          <p className="text-lg text-[#0F172A] flex items-start gap-2">
            <MapPin className="w-6 h-6 text-[#0F766E] shrink-0 mt-1" />
            <span>
              {patient.address} ({patient.rw})
            </span>
          </p>
        </div>

        <form onSubmit={handleSaveNeutral} className="p-4 sm:p-6 bg-[#FFFFFF] space-y-6">
          {/* Langkah 1: Verifikasi Penghuni Fisik Rumah (NON-MEDIS) */}
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
            <h3 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <Users className="w-6 h-6 text-[#0F766E]" />
              1. Verifikasi Penghuni Fisik di Alamat Ini
            </h3>
            <p className="text-base text-[#475569]">
              Pastikan siapa saja anggota rumah yang saat ini benar-benar tinggal di alamat ini.
            </p>

            <div className="space-y-3">
              {neutralMembers.map((nm, mIdx) => (
                <div
                  key={nm.id || mIdx}
                  className={`p-4 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    nm.livesTogether
                      ? 'bg-[#ECFDF5] border-[#6EE7B7]'
                      : 'bg-[#F1F5F9] border-[#CBD5E1]'
                  }`}
                >
                  <p className="text-lg font-bold text-[#0F172A]">
                    {nm.name}{' '}
                    <span className="text-base font-normal text-[#475569]">
                      ({nm.age} th — {nm.relation})
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setNeutralMembers((prev) =>
                        prev.map((item, idx) =>
                          idx === mIdx ? { ...item, livesTogether: !item.livesTogether } : item
                        )
                      )
                    }
                    className={`min-h-[48px] px-4 py-2 rounded-full text-base font-bold border-2 cursor-pointer ${
                      nm.livesTogether
                        ? 'bg-[#059669] border-[#059669] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#64748B] text-[#475569]'
                    }`}
                  >
                    {nm.livesTogether ? '✓ Tinggal di Alamat Ini' : '✕ Sudah Pindah'}
                  </button>
                </div>
              ))}
            </div>

            {/* Tambah Penghuni Fisik */}
            <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-4 space-y-3">
              <p className="text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                <Plus className="w-5 h-5 text-[#0F766E]" />
                Tambah Penghuni Fisik yang Belum Tercatat:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Nama lengkap"
                  value={newNeutralName}
                  onChange={(e) => setNewNeutralName(e.target.value)}
                  className="min-h-[50px] px-4 text-base bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl"
                />
                <input
                  type="number"
                  min={0}
                  max={120}
                  placeholder="Umur (th)"
                  value={newNeutralAge}
                  onChange={(e) => setNewNeutralAge(e.target.value)}
                  className="min-h-[50px] px-4 text-base bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl"
                />
                <select
                  aria-label="Hubungan penghuni"
                  value={newNeutralRelation}
                  onChange={(e) => setNewNeutralRelation(e.target.value)}
                  className="min-h-[50px] px-4 text-base bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl"
                >
                  <option value="Anak">Anak</option>
                  <option value="Istri / Suami">Istri / Suami</option>
                  <option value="Orang Tua">Orang Tua</option>
                  <option value="Anggota Rumah">Anggota Rumah Lain</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleAddNeutralMember}
                className="w-full min-h-[50px] rounded-full border-2 border-[#0F766E] text-[#0F766E] hover:bg-[#F0FDFA] text-base font-bold cursor-pointer"
              >
                + Tambahkan Penghuni
              </button>
            </div>
          </div>

          {/* Langkah 2: Kendala Non-Medis & Jadwal Kedatangan ke Puskesmas */}
          <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4 sm:p-5 space-y-4">
            <h3 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <Calendar className="w-6 h-6 text-[#0F766E]" />
              2. Kendala Non-Medis &amp; Jadwal Kunjungan Puskesmas
            </h3>

            <div>
              <label className="block text-base font-bold text-[#0F172A] mb-1.5">
                Kendala Non-Medis di Lapangan (Jika Ada):
              </label>
              <select
                aria-label="Kendala non-medis"
                value={neutralBarrier}
                onChange={(e) => setNeutralBarrier(e.target.value)}
                className="w-full min-h-[52px] px-4 text-base font-semibold bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
              >
                <option value="">Tidak ada kendala khusus</option>
                {KADER_NON_MEDICAL_BARRIERS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-base font-bold text-[#0F172A] mb-1.5">
                Tanggal Rencana Kedatangan Keluarga ke {PUSKESMAS_NAME}:
              </label>
              <input
                type="date"
                value={neutralVisitDate}
                onChange={(e) => setNeutralVisitDate(e.target.value)}
                className="w-full min-h-[54px] px-4 text-lg font-bold bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-base font-bold text-[#0F172A] mb-1.5">
                Catatan Lapangan Non-Medis:
              </label>
              <textarea
                rows={2}
                placeholder="Contoh: Ibu rumah tangga siap hadir hari Rabu pagi pukul 08.30..."
                value={neutralNotes}
                onChange={(e) => setNeutralNotes(e.target.value)}
                className="w-full p-4 text-base bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[56px] bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-lg font-bold rounded-full px-6 py-3 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-5 h-5" />
              <span>Simpan Tiket Verifikasi &amp; Jadwal ke Puskesmas</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // MODE PENDAMPINGAN PENUH (kaderConsentGiven === true — DISETUJUI PASIEN)
  // =========================================================================
  const st = evaluatePatientTPTStatus(patient);
  const cardVisual = getPatientCardVisualState(patient);
  const cardTheme = getCardThemeClasses(cardVisual.tier);

  const handleSubmitScheduleAndEdu = () => {
    if (
      patient.refusedTPT &&
      (!patient.refusalReasons || patient.refusalReasons.length === 0)
    ) {
      showToast(
        'Mohon pilih minimal 1 alasan penolakan/penundaan sebelum mengirim laporan.',
        'warning'
      );
      return;
    }
    saveKaderScheduleAndEdu(patient.id, {
      kaderEducated: true,
      plannedVisitDate: patient.plannedVisitDate,
      plannedVisitNotes: patient.plannedVisitNotes,
      refusedTPT: patient.refusedTPT,
      refusalReasons: patient.refusalReasons,
      refusalOtherNote: patient.refusalOtherNote,
    });
  };

  return (
    <div className={`rounded-2xl overflow-hidden ${cardTheme.cardClass}`}>
      {/* Pita Status Otomatis */}
      <div
        className={`px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-base sm:text-lg font-bold ${cardTheme.ribbonClass}`}
      >
        <span className="flex items-center gap-2">
          {noShow && <AlertTriangle className="w-5 h-5 shrink-0" />}
          {cardVisual.ribbonText}
        </span>
        <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#FFFFFF] text-[#059669] text-sm font-bold">
          <ShieldCheck className="w-4 h-4" />
          Informed Consent Disetujui Pasien
        </span>
      </div>

      {/* Header Kartu Tugas */}
      <div className={`p-5 sm:p-6 ${cardTheme.headerClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-base font-bold ${
              st.warningActive
                ? 'bg-[#DC2626] text-[#FFFFFF]'
                : 'bg-[#059669] text-[#FFFFFF]'
            }`}
          >
            {noShow
              ? '⚠️ JADWAL TERLEWAT — KUNJUNGAN ULANG'
              : st.warningActive
              ? index === 0
                ? '🔔 TUGAS PENDAMPINGAN — KUNJUNGAN RUMAH'
                : '🔔 PERLU PENDAMPINGAN RUMAH'
              : '✓ SUDAH TERLINDUNGI TPT'}
          </span>

          {patient.fieldVerified && (
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFFFFF] text-[#059669] border border-[#A7F3D0] text-base font-bold">
              <CheckCircle2 className="w-5 h-5" />
              Terverifikasi Kader ✓
            </span>
          )}
        </div>

        <h2 className="text-2xl sm:text-[28px] font-bold text-[#0F172A] tracking-tight break-words">
          Keluarga {patient.name}
        </h2>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-base font-bold ${getJejaringBadgeClass(
              patient.sumberJejaring || 'Puskesmas Induk'
            )}`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            Asal Data: {patient.sumberJejaring || 'Puskesmas Induk'}
          </span>
        </div>

        <p className="text-lg sm:text-xl text-[#0F766E] font-semibold mt-2 flex items-start gap-2">
          <MapPin className="w-6 h-6 shrink-0 mt-1" />
          <span className="break-words">{patient.address}</span>
        </p>

        {patient.oatTherapy && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] text-base">
            <p className="font-bold text-[#0F172A]">
              Pendampingan Obat Utama (OAT): {patient.oatTherapy.regimen} ({patient.oatTherapy.phase}
              )
            </p>
            <p className="text-sm text-[#475569]">
              Dosis ke-{patient.oatTherapy.currentDose}/{patient.oatTherapy.totalDoses} • Sisa obat:{' '}
              <strong
                className={
                  patient.oatTherapy.remainingStock <= 5 ? 'text-[#DC2626]' : 'text-[#059669]'
                }
              >
                {patient.oatTherapy.remainingStock} butir/dosis
              </strong>
            </p>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6 bg-[#FFFFFF] space-y-6">
        {/* LANGKAH 1: Daftar Anggota Keluarga & Verifikasi */}
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h3 className="text-xl font-bold text-[#0F172A]">
              Anggota Keluarga Sasaran Pendampingan TPT:
            </h3>
          </div>

          <ul className="space-y-3">
            {patient.familyMembers.map((m) => {
              const ev = evaluateTptEligibility(m);
              const effStatus = getEffectiveTptStatus(m);
              const mVisual = getMemberCardVisualState(m);
              const mTheme = getCardThemeClasses(mVisual.tier);
              const mildList = m.sideEffects?.mild || [];
              const severeList = m.sideEffects?.severe || [];

              return (
                <li key={m.id} className={`rounded-2xl overflow-hidden ${mTheme.cardClass}`}>
                  <div className={`px-4 py-1.5 text-sm font-bold ${mTheme.ribbonClass}`}>
                    {mVisual.ribbonText}
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-lg font-bold text-[#0F172A] break-words">
                          {m.name} ({m.age} tahun — {m.relation})
                        </p>
                        <p className="text-base text-[#475569] leading-snug mt-0.5">
                          {m.livesTogether
                            ? 'Tinggal serumah'
                            : m.livedTogetherLast3Months
                            ? 'Tidak serumah (baru pindah < 3 bulan)'
                            : 'Tidak tinggal serumah (> 3 bulan)'}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {m.referral?.status === 'referred' && (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DC2626] text-[#FFFFFF] text-sm font-bold">
                            <Hospital className="w-4 h-4" />
                            Dirujuk ke {getReferralDisplayHospital(m.referral)}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-base font-bold self-start sm:self-center shrink-0 ${
                            ev.eligible
                              ? getTptOutcomeBadgeClass(effStatus)
                              : 'bg-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          {ev.eligible
                            ? effStatus === 'not_started'
                              ? `Perlu TPT (${ev.category})`
                              : getTptOutcomeLabel(effStatus)
                            : 'Dikecualikan'}
                        </span>
                      </div>
                    </div>

                    {m.tptGiven && (
                      <div className="pt-2 border-t border-[#E2E8F0] space-y-2.5">
                        {severeList.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border-2 border-[#FECACA] text-base font-bold text-[#DC2626]">
                            ⚠️ TANDA BAHAYA ({severeList.join(', ')}): Hentikan obat sementara &amp;
                            segera bawa ke Puskesmas hari ini!
                          </div>
                        )}
                        {mildList.length > 0 && severeList.length === 0 && (
                          <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-base font-semibold text-[#059669]">
                            ℹ️ Keluhan Ringan ({mildList.join(', ')}): Gejala wajar, obat TPT tetap
                            diminum sesuai jadwal.
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenSideEffectModal(
                              {
                                patientId: patient.id,
                                memberId: m.id,
                                memberName: m.name,
                              },
                              m
                            )
                          }
                          className="w-full min-h-[52px] rounded-full border-2 border-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0F766E] text-base sm:text-lg font-bold px-5 py-2.5 cursor-pointer"
                        >
                          🩺 Lapor Keluhan / Efek Samping Obat ({m.name})
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {!isVerifying && (
            <button
              type="button"
              onClick={onStartVerifying}
              className="w-full min-h-[56px] mt-2 rounded-full border-2 border-[#0F766E] bg-[#FFFFFF] hover:bg-[#F0FDFA] text-[#0F766E] text-lg font-bold px-5 py-3 flex items-center justify-center gap-2 cursor-pointer text-center"
            >
              <ClipboardCheck className="w-6 h-6 shrink-0" />
              <span>Perbarui Verifikasi Data Keluarga di Rumah</span>
            </button>
          )}
        </div>

        {isVerifying && <KaderVerificationForm patient={patient} onClose={onStopVerifying} />}

        {/* LANGKAH 2: Panduan Materi Edukasi */}
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <h3 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#0F766E] shrink-0" />
              <span>Panduan Pendampingan Keluarga:</span>
            </h3>
          </div>
          <ul className="space-y-3">
            {KADER_EDUCATION_TALKING_POINTS.map((point, pIdx) => (
              <li
                key={pIdx}
                className="flex items-start gap-3 text-lg text-[#0F172A] leading-snug"
              >
                <span className="w-7 h-7 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {pIdx + 1}
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* LANGKAH 3: Laporan Edukasi & Jadwal Datang */}
        <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <h3 className="text-xl font-bold text-[#0F172A]">
              Laporan Kunjungan &amp; Jadwal Datang ke Puskesmas
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => saveKaderScheduleAndEdu(patient.id, { kaderEducated: false })}
              className={`min-h-[54px] rounded-full text-lg font-bold border-2 cursor-pointer ${
                !patient.kaderEducated
                  ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                  : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
              }`}
            >
              Belum
            </button>
            <button
              type="button"
              onClick={() => saveKaderScheduleAndEdu(patient.id, { kaderEducated: true })}
              className={`min-h-[54px] rounded-full text-lg font-bold border-2 cursor-pointer ${
                patient.kaderEducated
                  ? 'bg-[#059669] text-[#FFFFFF] border-[#059669]'
                  : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
              }`}
            >
              ✓ Sudah Diedukasi
            </button>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-lg font-bold text-[#0F172A] mb-1.5">
                Tanggal Rencana Datang ke Puskesmas:
              </label>
              <input
                type="date"
                value={patient.plannedVisitDate || ''}
                onChange={(e) =>
                  updatePatientFields(patient.id, { plannedVisitDate: e.target.value })
                }
                className="w-full min-h-[54px] px-4 text-lg font-bold bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
              />
            </div>

            <div className="bg-[#FFFFFF] rounded-2xl p-4 border border-[#E2E8F0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-lg font-bold text-[#0F172A]">
                  Apakah Keluarga Menolak / Menunda Minum TPT?
                </p>
                <button
                  type="button"
                  onClick={() =>
                    updatePatientFields(patient.id, {
                      refusedTPT: !patient.refusedTPT,
                      refusalReasons: !patient.refusedTPT ? patient.refusalReasons || [] : [],
                    })
                  }
                  className={`min-h-[52px] px-5 py-2.5 rounded-full text-base font-bold border-2 cursor-pointer ${
                    patient.refusedTPT
                      ? 'bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]'
                      : 'bg-[#ECFDF5] border-[#059669] text-[#059669]'
                  }`}
                >
                  {patient.refusedTPT ? '✕ Ya, Menolak / Menunda' : 'Tidak Menolak'}
                </button>
              </div>

              {patient.refusedTPT && (
                <div className="grid grid-cols-1 gap-2">
                  {TPT_BARRIER_REASONS.map((reason) => {
                    const checked = (patient.refusalReasons || []).includes(reason);
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => toggleRefusalReason(patient.id, reason)}
                        className={`min-h-[52px] text-left px-4 py-3 rounded-xl text-base font-semibold border-2 flex items-center gap-3 cursor-pointer ${
                          checked
                            ? 'bg-[#D97706] text-[#FFFFFF] border-[#D97706]'
                            : 'bg-[#FFFBEB] text-[#0F172A] border-[#FDE68A]'
                        }`}
                      >
                        <Check className="w-5 h-5 shrink-0" />
                        <span>{reason}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-lg font-bold text-[#0F172A] mb-1.5">
                Catatan Singkat Kader untuk Puskesmas:
              </label>
              <textarea
                rows={2}
                placeholder="Contoh: Bersedia datang hari Rabu pagi..."
                value={patient.plannedVisitNotes || ''}
                onChange={(e) =>
                  updatePatientFields(patient.id, { plannedVisitNotes: e.target.value })
                }
                className="w-full p-4 text-lg bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
              />
            </div>

            <button
              type="button"
              onClick={handleSubmitScheduleAndEdu}
              className="w-full min-h-[56px] bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-lg sm:text-xl font-bold rounded-full px-6 py-3.5 cursor-pointer flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5 shrink-0" />
              <span>Kirim Laporan &amp; Jadwal ke Puskesmas</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
