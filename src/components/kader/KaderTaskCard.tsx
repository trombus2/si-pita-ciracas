'use client';

import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Hospital,
  MapPin,
  School,
  Send,
} from 'lucide-react';
import { KADER_EDUCATION_TALKING_POINTS, TPT_BARRIER_REASONS } from '@/data/mockData';
import type { FamilyMember, IndexPatient, SideEffectModalTarget } from '@/types/tpt';
import {
  evaluatePatientTPTStatus,
  evaluateTptEligibility,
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
    showToast,
  } = useTpt();

  const st = evaluatePatientTPTStatus(patient);
  const noShow = isVisitNoShow(patient);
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
      {/* Pita Status Otomatis (Notifikasi Visual Instan) */}
      <div
        className={`px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-base sm:text-lg font-bold ${cardTheme.ribbonClass}`}
      >
        <span className="flex items-center gap-2">
          {noShow && <AlertTriangle className="w-5 h-5 shrink-0" />}
          {cardVisual.ribbonText}
        </span>
        {patient.isSchoolCloseContactEmr && (
          <span className="px-3 py-0.5 rounded-full bg-[#FFFFFF] text-[#0F766E] text-sm font-bold">
            Jemput Bola Kontak Erat Sekolah
          </span>
        )}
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
                ? '🔔 TUGAS BARU — PERLU KUNJUNGAN RUMAH'
                : '🔔 PERLU KUNJUNGAN RUMAH'
              : '✓ SUDAH SELESAI TPT'}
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
          {patient.isSchoolCloseContactEmr && (
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold">
              <School className="w-4 h-4 shrink-0" />
              Jemput Bola Kontak Erat Sekolah ({patient.schoolName || 'Sekolah Ciracas'})
            </span>
          )}
        </div>
        {patient.isSchoolCloseContactEmr && patient.sourceSchoolPositiveStudent && (
          <p className="text-base font-semibold text-[#0F172A] bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl px-4 py-2.5 mt-3">
            Kontak erat sekolah dari siswa positif TB: <strong>{patient.sourceSchoolPositiveStudent}</strong>. Mohon ajak keluarga teman ini segera skrining TPT ke Puskesmas Kecamatan Ciracas.
          </p>
        )}

        <p className="text-lg sm:text-xl text-[#0F766E] font-semibold mt-2 flex items-start gap-2">
          <MapPin className="w-6 h-6 shrink-0 mt-1" />
          <span className="break-words">{patient.address}</span>
        </p>

        <p className="text-base text-[#475569] mt-1">
          Tercatat di Puskesmas sejak: <strong>{patient.diagnosisDate}</strong>
        </p>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* LANGKAH 1: Daftar Anggota Keluarga & Verifikasi */}
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h3 className="text-xl font-bold text-[#0F172A]">
              Anggota Keluarga yang Perlu Obat Pencegahan (TPT):
            </h3>
          </div>

          {patient.familyMembers.length === 0 ? (
            <p className="text-lg text-[#0F172A] font-medium leading-relaxed">
              Data keluarga belum tercatat di Puskesmas. Mohon tekan tombol{' '}
              <strong>Verifikasi Data Keluarga di Rumah</strong> di bawah untuk mendata siapa saja
              yang tinggal serumah.
            </p>
          ) : (
            <ul className="space-y-3">
              {patient.familyMembers.map((m) => {
                const ev = evaluateTptEligibility(m);
                const effStatus = getEffectiveTptStatus(m);
                const mVisual = getMemberCardVisualState(m);
                const mTheme = getCardThemeClasses(mVisual.tier);
                const mildList = m.sideEffects?.mild || [];
                const severeList = m.sideEffects?.severe || [];

                return (
                  <li
                    key={m.id}
                    className={`rounded-2xl overflow-hidden ${mTheme.cardClass}`}
                  >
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
                          {m.healthConditions && m.healthConditions.length > 0
                            ? ` • Kondisi: ${m.healthConditions.join(', ')}`
                            : ''}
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
                            : 'Dikecualikan / Bukan Sasaran TPT'}
                        </span>
                      </div>
                    </div>

                    {/* Pelaporan Keluhan / Efek Samping bagi anggota yang sudah minum TPT */}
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
          )}

          {/* Tombol Besar Verifikasi Data Keluarga di Rumah */}
          {!isVerifying && (
            <button
              type="button"
              onClick={onStartVerifying}
              className="w-full min-h-[56px] mt-2 rounded-full border-2 border-[#0F766E] bg-[#FFFFFF] hover:bg-[#F0FDFA] text-[#0F766E] text-lg font-bold px-5 py-3 flex items-center justify-center gap-2 cursor-pointer text-center"
            >
              <ClipboardCheck className="w-6 h-6 shrink-0" />
              <span>
                {patient.fieldVerified
                  ? 'Ubah / Perbarui Verifikasi Data Keluarga di Rumah'
                  : 'Verifikasi Data Keluarga di Rumah'}
              </span>
            </button>
          )}
        </div>

        {/* FORM VERIFIKASI DATA LAPANGAN OLEH KADER */}
        {isVerifying && (
          <KaderVerificationForm patient={patient} onClose={onStopVerifying} />
        )}

        {/* LANGKAH 2: Panduan Materi Edukasi (Checklist Bicara) */}
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <h3 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#0F766E] shrink-0" />
              <span>Apa yang Perlu Disampaikan ke Pasien &amp; Keluarga:</span>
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

        {/* LANGKAH 3: Pelaporan Edukasi & Jadwal Rencana Datang ke Puskesmas */}
        <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0F766E] text-[#FFFFFF] text-base font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <h3 className="text-xl font-bold text-[#0F172A]">
              Laporan Kunjungan &amp; Jadwal Datang ke Puskesmas
            </h3>
          </div>

          <div>
            <p className="text-lg font-semibold text-[#0F172A] mb-2">
              Apakah Pasien &amp; Keluarga Sudah Diedukasi?
            </p>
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
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-lg font-bold text-[#0F172A] mb-1.5">
                {noShow
                  ? 'Pilih Tanggal Jadwal Ulang Datang ke Puskesmas:'
                  : 'Tanggal Rencana Datang ke Puskesmas:'}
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

            {/* Opsi Penolakan / Hambatan TPT di Portal Kader */}
            <div className="bg-[#FFFFFF] rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] space-y-3">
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
                  {patient.refusedTPT
                    ? '✕ Ya, Menolak / Menunda TPT'
                    : 'Tidak Menolak (Klik jika Menolak)'}
                </button>
              </div>

              {patient.refusedTPT && (
                <div className="space-y-2.5 pt-2">
                  <p className="text-base font-bold text-[#0F172A]">
                    Pilih Alasan / Hambatan Keluarga (Boleh lebih dari satu):
                  </p>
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
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#D97706]'
                                : 'border-[#92400E]'
                            }`}
                          >
                            {checked && <Check className="w-4 h-4" />}
                          </span>
                          <span>{reason}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(patient.refusalReasons || []).includes('Lainnya') && (
                    <input
                      type="text"
                      placeholder="Tuliskan alasan lainnya secara singkat..."
                      value={patient.refusalOtherNote || ''}
                      onChange={(e) =>
                        updatePatientFields(patient.id, { refusalOtherNote: e.target.value })
                      }
                      className="w-full min-h-[52px] px-4 text-lg bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                    />
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-lg font-bold text-[#0F172A] mb-1.5">
                Catatan Singkat Kader untuk Puskesmas:
              </label>
              <textarea
                rows={2}
                placeholder="Contoh: Bersedia datang hari Rabu pagi bersama anak balitanya"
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
