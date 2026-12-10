'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Baby,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  Lock,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PUSKESMAS_NAME, PUSKESMAS_PROGRAMMER_TB } from '@/data/mockData';
import type { BcgStatus } from '@/types/tpt';
import {
  analyzePosyanduBalita,
  formatDateIndo,
  getCardThemeClasses,
  isVisitNoShow,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';
import { SipitaLogo } from '@/components/ui/SipitaLogo';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResetConfirmModal } from '@/components/ui/ResetConfirmModal';

type PosyanduTab = 'balita' | 'jadwal';

function normalizeUnitKey(name?: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Portal Posyandu — Zero-Leak Privacy-by-Design.
 * Memantau tumbuh kembang, penimbangan berat badan bulanan, dan status imunisasi BCG balita
 * tanpa membuka diagnosis klinis rahasia ketika persetujuan pasien tidak aktif.
 */
export function PosyanduPortal() {
  const {
    currentUser,
    patients,
    logout,
    recordPosyanduWeighing,
    updatePatientFields,
    saveKaderScheduleAndEdu,
    showToast,
    resetDemoData,
  } = useTpt();

  const [activeTab, setActiveTab] = useState<PosyanduTab>('balita');
  const [navHistory, setNavHistory] = useState<PosyanduTab[]>([]);
  const [showResetModal, setShowResetModal] = useState(false);

  // Draft input penimbangan & status BCG per balita
  const [weighingDrafts, setWeighingDrafts] = useState<
    Record<string, { beratKg: string; statusBcg: BcgStatus; catatan: string }>
  >({});

  const navigateTab = (next: PosyanduTab) => {
    if (next === activeTab) return;
    setNavHistory((prev) => [...prev.slice(-15), activeTab]);
    setActiveTab(next);
  };

  const goBackTab = () => {
    setNavHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setActiveTab(last);
      return prev.slice(0, -1);
    });
  };

  const myPosyanduId = currentUser?.jejaringContactId || '';
  const myPosyanduName = currentUser?.namaUnit || 'Posyandu Wilayah Ciracas';
  const myUnitKey = normalizeUnitKey(myPosyanduName);

  // Ambil seluruh balita (< 5 tahun) yang terdaftar di Posyandu akun aktif
  const myBalitaList = useMemo(() => {
    const groups = analyzePosyanduBalita(patients);
    const matched = groups.filter((g) => {
      if (myPosyanduId && g.posyanduId === myPosyanduId) return true;
      const gk = normalizeUnitKey(g.namaPosyandu);
      return gk === myUnitKey || gk.includes(myUnitKey) || myUnitKey.includes(gk);
    });
    return matched.flatMap((g) => g.items).sort((a, b) => {
      const aScore =
        (a.faltering.status === 'red_flag_faltering' ? 3 : 0) +
        (a.statusBcg === 'belum' ? 2 : 0) +
        (a.posyanduMonitoringRequested ? 1 : 0);
      const bScore =
        (b.faltering.status === 'red_flag_faltering' ? 3 : 0) +
        (b.statusBcg === 'belum' ? 2 : 0) +
        (b.posyanduMonitoringRequested ? 1 : 0);
      return bScore - aScore;
    });
  }, [patients, myPosyanduId, myUnitKey]);

  // Daftar keluarga yang berasal dari jejaring Posyandu ini untuk koordinasi jadwal kunjungan umum
  const myScheduleFamilies = useMemo(() => {
    return patients
      .filter((p) => {
        if (p.isSchoolCloseContactEmr) return false;
        const matchPic = myPosyanduId && p.jejaringContactId === myPosyanduId;
        const matchBalita = p.familyMembers.some(
          (m) =>
            m.age < 5 &&
            ((myPosyanduId && m.posyanduId === myPosyanduId) ||
              normalizeUnitKey(m.namaPosyandu) === myUnitKey)
        );
        return matchPic || matchBalita;
      })
      .sort((a, b) => Number(isVisitNoShow(b)) - Number(isVisitNoShow(a)));
  }, [patients, myPosyanduId, myUnitKey]);

  const kpis = useMemo(() => {
    const totalBalita = myBalitaList.length;
    const sudahBcg = myBalitaList.filter((b) => b.statusBcg === 'sudah').length;
    const perluPerhatianGizi = myBalitaList.filter(
      (b) => b.faltering.status === 'red_flag_faltering' || b.statusBcg === 'belum'
    ).length;
    const dimintaPuskesmas = myBalitaList.filter((b) => b.posyanduMonitoringRequested).length;
    return { totalBalita, sudahBcg, perluPerhatianGizi, dimintaPuskesmas };
  }, [myBalitaList]);

  const handleConsultPuskesmasWA = () => {
    const text = `Halo Petugas KIA & Gizi ${PUSKESMAS_NAME}, saya ${
      currentUser?.name || 'Kader Posyandu'
    } (${myPosyanduName}). Saya ingin berkoordinasi mengenai pemantauan berat badan, tumbuh kembang, dan imunisasi BCG balita di wilayah kami melalui SI-PITA CIRACAS.`;
    const url = `https://wa.me/${PUSKESMAS_PROGRAMMER_TB.noWa}?text=${encodeURIComponent(text)}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-24 sm:pb-14">
      {/* Header Posyandu */}
      <header className="bg-[#0F766E] text-[#FFFFFF] px-4 sm:px-6 py-4 sticky top-0 z-30 border-b border-[#115E59]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SipitaLogo size="sm" onDarkHeader />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFFFFF] text-[#0F766E]">
                  SI-PITA CIRACAS • Portal Posyandu
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#CCFBF1] font-semibold">
                  <Baby className="w-3.5 h-3.5" />
                  {PUSKESMAS_NAME}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight mt-0.5 break-words">
                Pemantauan Tumbuh Kembang &amp; BCG Balita
              </h1>
              <p className="text-xs sm:text-sm text-[#CCFBF1]">
                Unit: <strong>{myPosyanduName}</strong> • Kader:{' '}
                <strong>{currentUser?.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConsultPuskesmasWA}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#115E59] hover:bg-[#0D4F4B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
            >
              <Phone className="w-4 h-4 text-[#A7F3D0]" />
              <span>Hubungi Petugas KIA Puskesmas</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFFFFF] text-[#0F766E] hover:bg-[#F1F5F9] text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {navHistory.length > 0 && (
          <div>
            <button
              type="button"
              onClick={goBackTab}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] text-sm font-bold text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali
            </button>
          </div>
        )}

        {/* Banner Kerahasiaan Medis & Peran Posyandu */}
        <div className="bg-[#F0FDFA] border-2 border-[#99F6E4] rounded-2xl p-5 flex items-start gap-3">
          <div className="p-2.5 bg-[#0F766E] text-[#FFFFFF] rounded-xl shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Pemantauan Berat Badan, Tumbuh Kembang &amp; Imunisasi BCG Balita
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5 leading-relaxed">
              Setiap hasil penimbangan bulanan dan status imunisasi BCG yang dicatat Kader Posyandu
              langsung tersinkron ke rekam kesehatan balita di {PUSKESMAS_NAME}. Data medis pribadi
              keluarga tetap terlindungi sesuai aturan kerahasiaan rekam medis.
            </p>
          </div>
        </div>

        {/* Kartu KPI Netral Posyandu */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Balita Terdaftar di Unit Ini
            </p>
            <p className="text-3xl font-bold text-[#0F172A] mt-2">{kpis.totalBalita} Balita</p>
            <p className="text-xs text-[#475569] mt-1">
              {kpis.dimintaPuskesmas} balita dalam jadwal pemantauan bulanan Puskesmas.
            </p>
          </div>
          <div className="bg-[#ECFDF5] border border-[#6EE7B7] rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Sudah Imunisasi BCG
            </p>
            <p className="text-3xl font-bold text-[#059669] mt-2">{kpis.sudahBcg} Balita</p>
            <p className="text-xs text-[#0F172A] mt-1">
              Dari {kpis.totalBalita} balita terdaftar di {myPosyanduName}.
            </p>
          </div>
          <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              Perlu Perhatian Tumbuh Kembang / BCG
            </p>
            <p className="text-3xl font-bold text-[#D97706] mt-2">
              {kpis.perluPerhatianGizi} Balita
            </p>
            <p className="text-xs text-[#0F172A] mt-1">
              Berat badan belum naik sesuai target atau belum tercatat imunisasi BCG.
            </p>
          </div>
        </div>

        {/* Navigasi Tab */}
        <div className="flex flex-wrap items-center gap-2 bg-[#FFFFFF] p-2 rounded-2xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => navigateTab('balita')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors inline-flex items-center gap-2 ${
              activeTab === 'balita'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Pemantauan Tumbuh Kembang, Berat Badan &amp; BCG Balita ({myBalitaList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTab('jadwal')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors inline-flex items-center gap-2 ${
              activeTab === 'jadwal'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Koordinasi Kunjungan Orang Tua ({myScheduleFamilies.length})</span>
          </button>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: PEMANTAUAN TUMBUH KEMBANG, BB & BCG BALITA            */}
        {/* ============================================================ */}
        {activeTab === 'balita' && (
          <div className="space-y-4">
            {myBalitaList.length === 0 ? (
              <EmptyState
                icon={Baby}
                title="Belum Ada Balita Terdaftar di Unit Posyandu Ini"
                description="Saat orang tua atau petugas Puskesmas mendaftarkan balita ke unit Posyandu ini, daftar penimbangan bulanan otomatis muncul di sini."
                tone="white"
              />
            ) : (
              myBalitaList.map((item) => {
                const draftKey = `${item.patientId}-${item.memberId}`;
                const draft = weighingDrafts[draftKey] || {
                  beratKg: item.latestWeightKg ? String(item.latestWeightKg) : '',
                  statusBcg: item.statusBcg || 'tidak_tahu',
                  catatan: '',
                };

                const isWeightAlert = item.faltering.status === 'red_flag_faltering';
                const isBcgPending = item.statusBcg === 'belum';
                const cardTier = isWeightAlert || isBcgPending ? 'amber' : 'green';
                const theme = getCardThemeClasses(cardTier);

                const sortedHistory = [...item.riwayatBeratBadan].sort((a, b) =>
                  a.tanggal.localeCompare(b.tanggal)
                );

                return (
                  <div
                    key={draftKey}
                    className={`rounded-2xl overflow-hidden transition-all duration-200 ${theme.cardClass}`}
                  >
                    <div
                      className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${theme.ribbonClass}`}
                    >
                      <span>
                        {isWeightAlert
                          ? 'PERHATIAN TUMBUH KEMBANG — Berat Badan Belum Naik Sesuai Target'
                          : isBcgPending
                          ? 'PERLU KELENGKAPAN IMUNISASI — Balita Belum Imunisasi BCG'
                          : 'TUMBUH KEMBANG BAIK — Pantau Rutin Setiap Bulan'}
                      </span>
                      <span>{item.namaPosyandu}</span>
                    </div>

                    <div className="p-5 sm:p-6 bg-[#FFFFFF]/85 space-y-4">
                      {/* Header Identitas Balita */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold">
                              {item.rw}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                item.statusBcg === 'sudah'
                                  ? 'bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669]'
                                  : item.statusBcg === 'belum'
                                  ? 'bg-[#FFFBEB] border border-[#FCD34D] text-[#B45309]'
                                  : 'bg-[#F1F5F9] text-[#475569]'
                              }`}
                            >
                              {item.statusBcg === 'sudah'
                                ? 'Sudah Imunisasi BCG ✓'
                                : item.statusBcg === 'belum'
                                ? 'Belum Imunisasi BCG'
                                : 'Status BCG Belum Diketahui'}
                            </span>
                            {item.posyanduMonitoringRequested && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#0F766E] text-[#0F766E] text-xs font-bold">
                                <ClipboardCheck className="w-3.5 h-3.5" />
                                Prioritas Penimbangan Bulanan Puskesmas
                              </span>
                            )}
                          </div>

                          <h3 className="text-lg font-bold text-[#0F172A]">
                            {item.name}{' '}
                            <span className="text-sm font-normal text-[#475569]">
                              (Usia {item.age} tahun)
                            </span>
                          </h3>
                          <p className="text-xs text-[#475569] mt-0.5">
                            Orang Tua / Wali: <strong className="text-[#0F172A]">{item.patientName}</strong>
                          </p>
                        </div>

                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-right shrink-0">
                          <p className="text-[11px] font-semibold text-[#475569]">
                            Berat Badan Terakhir
                          </p>
                          <p className="text-2xl font-bold text-[#0F766E]">
                            {item.latestWeightKg !== null ? `${item.latestWeightKg} kg` : 'Belum ada'}
                          </p>
                        </div>
                      </div>

                      {/* Pesan Netral Kuning saat Berat Badan Turun / Tidak Naik */}
                      {isWeightAlert && (
                        <div className="bg-[#FFFBEB] border-2 border-[#FCD34D] rounded-xl p-4 flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                          <p className="text-sm font-bold text-[#92400E] leading-relaxed">
                            {item.faltering.neutralPosyanduMessage}
                          </p>
                        </div>
                      )}

                      {/* Riwayat Penimbangan Kronologis */}
                      {sortedHistory.length > 0 && (
                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 space-y-2">
                          <p className="text-xs font-bold text-[#475569] flex items-center gap-1.5">
                            <HeartPulse className="w-4 h-4 text-[#0F766E]" />
                            Riwayat Penimbangan Balita ({sortedHistory.length} Catatan):
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {sortedHistory.map((h) => (
                              <div
                                key={h.id}
                                className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] text-xs"
                              >
                                <span className="font-bold text-[#0F172A]">{h.beratKg} kg</span>
                                <span className="text-[#475569] ml-1.5">
                                  ({formatDateIndo(h.tanggal)} • {h.dicatatOleh})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Form Cepat: Catat Hasil Penimbangan Bulan Ini (kg) & Status BCG */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const parsedKg = Number(draft.beratKg);
                          if (!draft.beratKg || Number.isNaN(parsedKg) || parsedKg <= 0) {
                            showToast('Mohon masukkan berat badan balita (kg) yang benar.', 'warning');
                            return;
                          }
                          recordPosyanduWeighing(item.patientId, item.memberId, {
                            beratKg: parsedKg,
                            statusBcg: draft.statusBcg,
                            catatan: draft.catatan,
                            dicatatOleh: 'Posyandu',
                            posyanduId: myPosyanduId || item.posyanduId,
                            namaPosyandu: myPosyanduName,
                          });
                          setWeighingDrafts((prev) => ({
                            ...prev,
                            [draftKey]: { ...draft, catatan: '' },
                          }));
                        }}
                        className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 space-y-3"
                      >
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] flex items-center gap-1.5">
                          <Scale className="w-4 h-4" />
                          Catat Hasil Penimbangan Bulan Ini (kg) &amp; Status BCG
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-[#0F172A] mb-1">
                              Berat Badan Bulan Ini (kg) *
                            </label>
                            <input
                              type="number"
                              required
                              min={1}
                              max={40}
                              step="0.1"
                              placeholder="Misal: 8.6"
                              value={draft.beratKg}
                              onChange={(e) =>
                                setWeighingDrafts((prev) => ({
                                  ...prev,
                                  [draftKey]: { ...draft, beratKg: e.target.value },
                                }))
                              }
                              className="w-full min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#0F172A] mb-1">
                              Status Imunisasi BCG
                            </label>
                            <select
                              aria-label={`Status BCG ${item.name}`}
                              value={draft.statusBcg}
                              onChange={(e) =>
                                setWeighingDrafts((prev) => ({
                                  ...prev,
                                  [draftKey]: {
                                    ...draft,
                                    statusBcg: e.target.value as BcgStatus,
                                  },
                                }))
                              }
                              className="w-full min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm font-semibold text-[#0F172A]"
                            >
                              <option value="sudah">Sudah Imunisasi BCG</option>
                              <option value="belum">Belum Imunisasi BCG</option>
                              <option value="tidak_tahu">Belum Diketahui</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#0F172A] mb-1">
                              Catatan Tumbuh Kembang
                            </label>
                            <input
                              type="text"
                              placeholder="Misal: Nafsu makan baik / diberi PMT"
                              value={draft.catatan}
                              onChange={(e) =>
                                setWeighingDrafts((prev) => ({
                                  ...prev,
                                  [draftKey]: { ...draft, catatan: e.target.value },
                                }))
                              }
                              className="w-full min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A]"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs sm:text-sm font-bold cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                            <span>Simpan Penimbangan &amp; Sinkron ke Puskesmas</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: KOORDINASI JADWAL KUNJUNGAN ORANG TUA KE PUSKESMAS    */}
        {/* ============================================================ */}
        {activeTab === 'jadwal' && (
          <div className="space-y-4">
            {myScheduleFamilies.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="Belum Ada Jadwal Kunjungan Orang Tua"
                description="Jadwal kontrol tumbuh kembang keluarga binaan unit Posyandu ini akan tampil di sini."
                tone="white"
              />
            ) : (
              myScheduleFamilies.map((fam) => {
                const noShow = isVisitNoShow(fam);
                const cardTier = noShow ? 'red' : fam.plannedVisitDate ? 'green' : 'amber';
                const theme = getCardThemeClasses(cardTier);

                return (
                  <div
                    key={fam.id}
                    className={`rounded-2xl overflow-hidden transition-all duration-200 ${theme.cardClass}`}
                  >
                    <div
                      className={`px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${theme.ribbonClass}`}
                    >
                      <span>
                        {noShow
                          ? `JADWAL KONTROL TERLEWAT (${formatDateIndo(fam.plannedVisitDate)})`
                          : fam.plannedVisitDate
                          ? `TERJADWAL KONTROL (${formatDateIndo(fam.plannedVisitDate)})`
                          : 'PERLU PENGINGAT JADWAL KONTROL KE PUSKESMAS'}
                      </span>
                      <span>{fam.rw}</span>
                    </div>

                    <div className="p-5 bg-[#FFFFFF]/85 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#0F172A]">
                            Keluarga {fam.name}
                          </h3>
                          <p className="text-xs text-[#475569] mt-0.5 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                            <span>{fam.address}</span>
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Sinkron ke {PUSKESMAS_NAME}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Tanggal Rencana Kontrol Tumbuh Kembang ke Puskesmas:
                          </label>
                          <input
                            type="date"
                            value={fam.plannedVisitDate || ''}
                            onChange={(e) =>
                              updatePatientFields(fam.id, { plannedVisitDate: e.target.value })
                            }
                            className="w-full min-h-[44px] px-3.5 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Catatan Komunikasi Orang Tua:
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Ibu bersedia mengantar balita ke poli KIA hari Rabu..."
                            value={fam.plannedVisitNotes || ''}
                            onChange={(e) =>
                              updatePatientFields(fam.id, { plannedVisitNotes: e.target.value })
                            }
                            className="w-full min-h-[44px] px-3.5 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A]"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            saveKaderScheduleAndEdu(fam.id, {
                              kaderEducated: true,
                              plannedVisitDate: fam.plannedVisitDate,
                              plannedVisitNotes: fam.plannedVisitNotes,
                            })
                          }
                          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>Simpan Jadwal Kunjungan</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 pb-4 flex flex-wrap items-center justify-center gap-3 text-xs text-[#475569]">
          <span>
            SI-PITA CIRACAS • Portal Tumbuh Kembang &amp; BCG Balita ({myPosyanduName})
          </span>
          <span>•</span>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Data Simulasi
          </button>
        </div>
      </main>

      {/* Mobile Sticky Bottom WA */}
      <div className="fixed bottom-0 inset-x-0 z-30 sm:hidden bg-[#FFFFFF] border-t-2 border-[#0F766E] p-3">
        <button
          type="button"
          onClick={handleConsultPuskesmasWA}
          className="w-full min-h-[52px] bg-[#0F766E] text-[#FFFFFF] text-sm font-bold rounded-full px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Phone className="w-4 h-4 text-[#A7F3D0]" />
          <span>Hubungi Petugas KIA Puskesmas (WA)</span>
        </button>
      </div>

      <ResetConfirmModal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={resetDemoData}
      />
    </div>
  );
}
