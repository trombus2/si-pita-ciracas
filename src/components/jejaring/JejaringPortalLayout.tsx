'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Baby,
  Building2,
  Check,
  GraduationCap,
  Hospital,
  Lock,
  LogOut,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  School,
  Send,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  KADER_DIRECTORY,
  PUSKESMAS_NAME,
  PUSKESMAS_PROGRAMMER_TB,
  RW_LIST,
  SCHOOL_EXPOSURE_OPTIONS,
  TPT_BARRIER_REASONS,
} from '@/data/mockData';
import type {
  DiagnosticEvaluationResult,
  FamilyMember,
  NewSchoolCloseContactForm,
  RiskFactor,
  RwCode,
  SchoolExposureType,
  SideEffectModalTarget,
  SumberJejaring,
} from '@/types/tpt';
import {
  buildKaderConsultMessage,
  evaluatePatientTPTStatus,
  evaluateTptEligibility,
  getCardThemeClasses,
  getEffectiveDiagnosticResult,
  getEffectiveTptStatus,
  getJejaringBadgeClass,
  getMemberCardVisualState,
  getPatientCardVisualState,
  getPatientJejaringContact,
  getReferralDisplayHospital,
  getTodayDateStr,
  getTptOutcomeBadgeClass,
  getTptOutcomeLabel,
  isSchoolClusterActive,
  isVisitNoShow,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { SideEffectModal } from '@/components/ui/SideEffectModal';
import { ResetConfirmModal } from '@/components/ui/ResetConfirmModal';
import { JejaringFindingModal } from '@/components/jejaring/JejaringFindingModal';
import { SipitaLogo } from '@/components/ui/SipitaLogo';

interface JejaringPortalLayoutProps {
  mode: 'posyandu' | 'sekolah';
}

type JejaringFilterTab = 'all' | 'pending' | 'completed';

export function JejaringPortalLayout({ mode }: JejaringPortalLayoutProps) {
  const {
    currentUser,
    patients,
    logout,
    updatePatientFields,
    toggleRefusalReason,
    saveKaderScheduleAndEdu,
    updateFamilyMember,
    addSchoolCloseContact,
    sendWhatsAppToKaderByRw,
    showToast,
    resetDemoData,
  } = useTpt();

  const isPosyandu = mode === 'posyandu';
  const requiredSumber: SumberJejaring = isPosyandu ? 'Posyandu' : 'Sekolah / UKS';

  const [filterTab, setFilterTab] = useState<JejaringFilterTab>('all');
  const [focusedClusterPatientId, setFocusedClusterPatientId] = useState<string | null>(null);
  const [navHistory, setNavHistory] = useState<
    { tab: JejaringFilterTab; clusterId: string | null }[]
  >([]);

  const [showNewFindingModal, setShowNewFindingModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [sideEffectTarget, setSideEffectTarget] = useState<{
    target: SideEffectModalTarget;
    mild: string[];
    severe: string[];
    notes: string;
  } | null>(null);

  // Form tambah kontak erat sekolah
  const [schoolForm, setSchoolForm] = useState<NewSchoolCloseContactForm>({
    name: '',
    age: '13',
    className: 'Kelas 7B',
    exposureType: SCHOOL_EXPOSURE_OPTIONS[0],
    alamatRumah: '',
    isWilayahCiracas: true,
    rw: currentUser?.rw || 'RW 03',
    riskFactor: 'Tidak Ada',
    hasCoughOrSymptoms: false,
  });

  const navigateJejaring = (nextTab: JejaringFilterTab, nextClusterId: string | null) => {
    if (nextTab === filterTab && nextClusterId === focusedClusterPatientId) return;
    setNavHistory((prev) => [
      ...prev.slice(-19),
      { tab: filterTab, clusterId: focusedClusterPatientId },
    ]);
    setFilterTab(nextTab);
    setFocusedClusterPatientId(nextClusterId);
  };

  const goBackJejaring = () => {
    setNavHistory((prev) => {
      if (prev.length === 0) {
        setFocusedClusterPatientId(null);
        return prev;
      }
      const last = prev[prev.length - 1];
      setFilterTab(last.tab);
      setFocusedClusterPatientId(last.clusterId);
      return prev.slice(0, -1);
    });
  };

  // Isolasi & Filter Data Ketat sesuai Jejaring
  const scopedPatients = useMemo(() => {
    return patients
      .filter(
        (p) =>
          p.sumberJejaring === requiredSumber &&
          p.geneXpertResult &&
          p.geneXpertResult.startsWith('MTB Detected')
      )
      .sort((a, b) => {
        const aNoShow = isVisitNoShow(a);
        const bNoShow = isVisitNoShow(b);
        if (aNoShow !== bNoShow) return aNoShow ? -1 : 1;
        return 0;
      });
  }, [patients, requiredSumber]);

  // Kalkulasi KPI khusus milik jejaring ini
  const jejaringKpis = useMemo(() => {
    let totalSasaran = 0;
    let sudahTpt = 0;
    let belumTpt = 0;
    let focusGroupCount = 0;
    let noShowCount = 0;
    let clusterCount = 0;

    scopedPatients.forEach((p) => {
      const st = evaluatePatientTPTStatus(p);
      totalSasaran += st.eligibleMembers.length;
      sudahTpt += st.completedMembers.length;
      belumTpt += st.pendingMembers.length;
      if (isVisitNoShow(p)) noShowCount += 1;
      if (isSchoolClusterActive(p)) clusterCount += 1;

      st.eligibleMembers.forEach((m) => {
        const age = Number(m.age);
        if (isPosyandu && age < 5) focusGroupCount += 1;
        if (!isPosyandu && age >= 5 && age <= 18) focusGroupCount += 1;
      });
    });

    return { totalSasaran, sudahTpt, belumTpt, focusGroupCount, noShowCount, clusterCount };
  }, [scopedPatients, isPosyandu]);

  const displayedPatients = useMemo(() => {
    if (focusedClusterPatientId) {
      return scopedPatients.filter((p) => p.id === focusedClusterPatientId);
    }
    return scopedPatients.filter((p) => {
      const st = evaluatePatientTPTStatus(p);
      if (filterTab === 'pending') return st.warningActive;
      if (filterTab === 'completed') return !st.warningActive;
      return true;
    });
  }, [scopedPatients, filterTab, focusedClusterPatientId]);

  const handleOpenConsultProgrammerWA = () => {
    const msg = buildKaderConsultMessage(currentUser);
    const url = `https://wa.me/${PUSKESMAS_PROGRAMMER_TB.noWa}?text=${encodeURIComponent(msg)}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleOpenSideEffect = (target: SideEffectModalTarget, member: FamilyMember) => {
    setSideEffectTarget({
      target,
      mild: member.sideEffects?.mild ? [...member.sideEffects.mild] : [],
      severe: member.sideEffects?.severe ? [...member.sideEffects.severe] : [],
      notes: member.sideEffects?.notes || '',
    });
  };

  const handleSetStudentDiag = (
    patientId: string,
    member: FamilyMember,
    diag: DiagnosticEvaluationResult
  ) => {
    updateFamilyMember(
      patientId,
      member.id,
      () => ({
        diagnosticResult: diag,
        excludedActiveTB: diag === 'positive_active_tb',
        tptGiven: diag === 'positive_active_tb' ? false : member.tptGiven,
        tptStatus: diag === 'positive_active_tb' ? 'failed_active_tb' : member.tptStatus,
        tptOutcomeDate: diag === 'positive_active_tb' ? getTodayDateStr() : member.tptOutcomeDate,
      }),
      diag === 'positive_active_tb'
        ? `PERHATIAN: Siswa ${member.name} terkonfirmasi TB Aktif! Modul Pelacakan Kontak Erat Sekolah diaktifkan & dikirim ke Nakes Puskesmas.`
        : `Status diagnostik ${member.name} diperbarui.`
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-24 sm:pb-14">
      {/* Top Header */}
      <header className="bg-[#0F766E] text-[#FFFFFF] px-4 sm:px-6 py-4 sticky top-0 z-30 border-b border-[#115E59]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SipitaLogo size="sm" onDarkHeader />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFFFFF] text-[#0F766E]">
                  SI-PITA CIRACAS • {requiredSumber}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#CCFBF1] font-semibold">
                  {isPosyandu ? (
                    <Baby className="w-3.5 h-3.5" />
                  ) : (
                    <GraduationCap className="w-3.5 h-3.5" />
                  )}
                  <Lock className="w-3 h-3" />
                  {PUSKESMAS_NAME}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight mt-0.5 break-words">
                {currentUser?.namaUnit || currentUser?.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#CCFBF1]">
                PIC: <strong>{currentUser?.name}</strong> ({currentUser?.title})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenConsultProgrammerWA}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#115E59] hover:bg-[#0D4F4B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
            >
              <Phone className="w-4 h-4 text-[#A7F3D0]" />
              <span>Hubungi Programmer TB</span>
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
        {/* Tombol Kembali Riwayat Navigasi */}
        {(navHistory.length > 0 || focusedClusterPatientId !== null) && (
          <div>
            <button
              type="button"
              onClick={goBackJejaring}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] text-sm font-bold text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali
            </button>
          </div>
        )}

        {/* Banner Identitas & Tombol Lapor Temuan Baru */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-[#0F766E]" />
              {isPosyandu
                ? 'Pelacakan Kontak Balita & Keluarga Terpadu Posyandu'
                : 'Pelacakan Kontak Siswa, Klaster Sekolah & Warga Sekolah'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {isPosyandu
                ? `Hanya menampilkan temuan kasus dari jejaring Posyandu demi privasi. Catat kedatangan, penolakan, atau efek samping agar langsung masuk ke Dashboard ${PUSKESMAS_NAME}.`
                : `Menampilkan temuan dari Sekolah / UKS. Bila terdapat siswa terkonfirmasi TB aktif, aktifkan penelusuran kontak erat teman sekelas, sebangku, guru, dan ekstrakurikuler.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewFindingModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs sm:text-sm font-bold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Lapor Temuan Kontak / Skrining Baru</span>
          </button>
        </div>

        {/* Alert Klaster Sekolah jika ada di Mode Sekolah */}
        {!isPosyandu && jejaringKpis.clusterCount > 0 && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#DC2626] text-[#FFFFFF] rounded-xl shrink-0">
                <School className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#DC2626]">
                  Alert Klaster Sekolah Aktif ({jejaringKpis.clusterCount} Kasus Siswa TB Aktif)
                </h3>
                <p className="text-xs text-[#0F172A] mt-0.5">
                  Siswa terkonfirmasi positif TB memerlukan penelusuran kontak erat di kelas &amp;
                  lingkungan sekolah sesuai pedoman Kemenkes RI &amp; WHO.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Ringkasan KPI Khusus Jejaring */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              {isPosyandu ? 'Balita (< 5 Thn) Terpantau' : 'Siswa/Remaja (5–18 Thn) Terpantau'}
            </p>
            <p className="text-3xl sm:text-4xl font-bold text-[#0F172A] mt-2">
              {jejaringKpis.focusGroupCount} Anak
            </p>
            <p className="text-xs text-[#475569] mt-2 font-medium">
              Dari total {jejaringKpis.totalSasaran} sasaran di jejaring {requiredSumber}.
            </p>
          </div>

          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Sudah Mulai / Tuntas TPT
            </p>
            <p className="text-3xl sm:text-4xl font-bold text-[#059669] mt-2">
              {jejaringKpis.sudahTpt} Orang
            </p>
            <p className="text-xs text-[#0F172A] mt-2 font-medium">
              Sasaran dari {requiredSumber} yang sudah mulai / tuntas TPT.
            </p>
          </div>

          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
              Belum TPT / Menunggu Skrining
            </p>
            <p className="text-3xl sm:text-4xl font-bold text-[#DC2626] mt-2">
              {jejaringKpis.belumTpt} Orang
            </p>
            <p className="text-xs text-[#0F172A] mt-2 font-semibold">
              {jejaringKpis.noShowCount > 0
                ? `⚠️ ${jejaringKpis.noShowCount} keluarga terlewat jadwal (No-Show)`
                : `Pantau jadwal kedatangan ke Poli TB ${PUSKESMAS_NAME}`}
            </p>
          </div>
        </div>

        {/* Filter Pill Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-[#FFFFFF] p-2 rounded-2xl border border-[#E2E8F0]">
          {[
            { id: 'all' as const, label: `Semua Temuan (${scopedPatients.length})` },
            {
              id: 'pending' as const,
              label: `Perlu Tindak Lanjut (${
                scopedPatients.filter((p) => evaluatePatientTPTStatus(p).warningActive).length
              })`,
            },
            {
              id: 'completed' as const,
              label: `Sudah Terpenuhi (${
                scopedPatients.filter((p) => !evaluatePatientTPTStatus(p).warningActive).length
              })`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateJejaring(tab.id, null)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                filterTab === tab.id && !focusedClusterPatientId
                  ? 'bg-[#0F766E] text-[#FFFFFF]'
                  : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Daftar Kasus Khusus Jejaring */}
        {displayedPatients.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={`Belum Ada Kasus pada Kategori Ini (${requiredSumber})`}
            description={`Gunakan tombol "Lapor Temuan Kontak / Skrining Baru" di atas apabila ditemukan ${
              isPosyandu ? 'balita atau keluarga' : 'siswa atau wali murid'
            } dengan kontak serumah TB.`}
            tone="white"
          />
        ) : (
          <div className="space-y-5">
            {displayedPatients.map((patient) => {
              const st = evaluatePatientTPTStatus(patient);
              const pic = getPatientJejaringContact(patient);
              const clusterActive = isSchoolClusterActive(patient);
              const schoolContacts = patient.schoolCloseContacts || [];
              const pVisual = getPatientCardVisualState(patient);
              const pTheme = getCardThemeClasses(pVisual.tier);

              const focusMembers = patient.familyMembers.filter((m) => {
                const age = Number(m.age);
                return isPosyandu ? age < 5 : age >= 5 && age <= 18;
              });

              return (
                <div
                  key={patient.id}
                  className={`rounded-2xl overflow-hidden ${pTheme.cardClass}`}
                >
                  <div
                    className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${pTheme.ribbonClass}`}
                  >
                    <span>{pVisual.ribbonText}</span>
                    <span>
                      {patient.rmNumber} • {patient.rw}
                    </span>
                  </div>

                  {/* Header Kartu */}
                  <div className={`p-5 sm:p-6 ${pTheme.headerClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-0.5 rounded-full bg-[#0F766E] text-[#FFFFFF] text-xs font-bold">
                          {patient.rw}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold ${getJejaringBadgeClass(
                            patient.sumberJejaring
                          )}`}
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          {pic.namaUnit} ({pic.namaPic})
                        </span>
                        {clusterActive && (
                          <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#DC2626] text-[#FFFFFF] text-xs font-bold">
                            <School className="w-3.5 h-3.5" />
                            Klaster Sekolah — {patient.schoolName || pic.namaUnit}
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          st.warningActive
                            ? 'bg-[#FFFFFF] border border-[#FECACA] text-[#DC2626]'
                            : 'bg-[#059669] text-[#FFFFFF]'
                        }`}
                      >
                        {st.statusLabel}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#0F172A]">
                      Keluarga {patient.name}{' '}
                      <span className="text-sm font-normal text-[#475569]">
                        ({patient.rmNumber})
                      </span>
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] mt-1 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>{patient.address}</span>
                    </p>

                    {focusMembers.length > 0 && (
                      <div className="mt-3 inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs font-bold text-[#0F172A]">
                        <Users className="w-4 h-4 text-[#0F766E]" />
                        <span>
                          {isPosyandu
                            ? `Fokus Balita (<5 thn): ${focusMembers
                                .map((m) => `${m.name} (${m.age} thn)`)
                                .join(', ')}`
                            : `Fokus Usia Sekolah/Remaja (5–18 thn): ${focusMembers
                                .map((m) => `${m.name} (${m.age} thn)`)
                                .join(', ')}`}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Daftar Sasaran Kontak & Pelaporan Efek Samping */}
                    <div className="space-y-2.5">
                      <h4 className="text-sm font-bold text-[#0F172A] uppercase">
                        Daftar Sasaran TPT &amp; Pemantauan Keluhan
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {patient.familyMembers.map((m) => {
                          const ev = evaluateTptEligibility(m);
                          const effStatus = getEffectiveTptStatus(m);
                          const diag = getEffectiveDiagnosticResult(m);
                          const mVisual = getMemberCardVisualState(m);
                          const mTheme = getCardThemeClasses(mVisual.tier);
                          const mildList = m.sideEffects?.mild || [];
                          const severeList = m.sideEffects?.severe || [];

                          return (
                            <div
                              key={m.id}
                              className={`rounded-xl overflow-hidden ${mTheme.cardClass}`}
                            >
                              <div className={`px-4 py-1.5 text-[11px] font-bold ${mTheme.ribbonClass}`}>
                                {mVisual.ribbonText}
                              </div>
                              <div className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-bold text-sm text-[#0F172A]">
                                    {m.name} ({m.age} thn — {m.relation})
                                  </p>
                                  <p className="text-xs text-[#475569]">{ev.category}</p>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                    ev.eligible
                                      ? getTptOutcomeBadgeClass(effStatus)
                                      : 'bg-[#E2E8F0] text-[#475569]'
                                  }`}
                                >
                                  {ev.eligible
                                    ? effStatus === 'not_started'
                                      ? 'Menunggu TPT'
                                      : getTptOutcomeLabel(effStatus)
                                    : 'Dikecualikan'}
                                </span>
                              </div>

                              {m.referral?.status === 'referred' && (
                                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DC2626] text-[#FFFFFF] text-[11px] font-bold">
                                  <Hospital className="w-3.5 h-3.5" />
                                  Dirujuk ke {getReferralDisplayHospital(m.referral)}
                                </div>
                              )}

                              {/* Khusus Mode Sekolah: Status Diagnostik Siswa Bergejala untuk Aktivasi Klaster Sekolah */}
                              {!isPosyandu && Number(m.age) >= 5 && Number(m.age) <= 22 && (
                                <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-2.5 space-y-1.5">
                                  <p className="text-[11px] font-bold text-[#0F172A]">
                                    Hasil Pemeriksaan TB Siswa (UKS / Puskesmas):
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(
                                      [
                                        ['pending', 'Menunggu TCM'],
                                        ['negative_ruled_out', 'Negatif TB'],
                                        ['positive_active_tb', 'Positif TB Aktif (Klaster)'],
                                      ] as [DiagnosticEvaluationResult, string][]
                                    ).map(([val, lbl]) => (
                                      <button
                                        key={val}
                                        type="button"
                                        onClick={() => handleSetStudentDiag(patient.id, m, val)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                          diag === val
                                            ? val === 'positive_active_tb'
                                              ? 'bg-[#DC2626] border-[#DC2626] text-[#FFFFFF]'
                                              : val === 'negative_ruled_out'
                                              ? 'bg-[#059669] border-[#059669] text-[#FFFFFF]'
                                              : 'bg-[#D97706] border-[#D97706] text-[#FFFFFF]'
                                            : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                                        }`}
                                      >
                                        {lbl}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {m.tptGiven && (
                                <div className="space-y-2 pt-1">
                                  {severeList.length > 0 && (
                                    <p className="text-xs font-bold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] p-2 rounded-lg">
                                      ⚠️ Gejala Berat: {severeList.join(', ')} (Segera lapor ke
                                      Puskesmas!)
                                    </p>
                                  )}
                                  {mildList.length > 0 && severeList.length === 0 && (
                                    <p className="text-xs font-semibold text-[#059669] bg-[#FFFFFF] border border-[#A7F3D0] p-2 rounded-lg">
                                      ℹ️ Keluhan Ringan: {mildList.join(', ')}
                                    </p>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenSideEffect(
                                        {
                                          patientId: patient.id,
                                          memberId: m.id,
                                          memberName: m.name,
                                        },
                                        m
                                      )
                                    }
                                    className="w-full py-2 px-3 rounded-xl border border-[#0F766E] bg-[#FFFFFF] hover:bg-[#F0FDFA] text-[#0F766E] text-xs font-bold cursor-pointer"
                                  >
                                    Lapor Keluhan / Efek Samping Obat
                                  </button>
                                </div>
                              )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* MODUL PENELUSURAN KONTAK ERAT LINGKUNGAN SEKOLAH (KHUSUS KLASTER SEKOLAH) */}
                    {!isPosyandu && clusterActive && (
                      <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm sm:text-base font-bold text-[#DC2626] flex items-center gap-2">
                              <School className="w-5 h-5 shrink-0" />
                              Alert Klaster Sekolah: Penelusuran Kontak Erat di Lingkungan Sekolah
                            </h4>
                            <p className="text-xs text-[#0F172A] mt-0.5">
                              Siswa positif: <strong>{patient.positiveStudentName}</strong> (
                              {patient.schoolName || pic.namaUnit}). Data kontak erat di bawah
                              otomatis terhubung ke Dashboard &amp; Rekam Medis Nakes{' '}
                              {PUSKESMAS_NAME}.
                            </p>
                          </div>
                          {!focusedClusterPatientId && (
                            <button
                              type="button"
                              onClick={() => navigateJejaring(filterTab, patient.id)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#FECACA] text-[#DC2626] text-xs font-bold cursor-pointer shrink-0 self-start"
                            >
                              Fokus Klaster Ini
                            </button>
                          )}
                        </div>

                        {/* Daftar Kontak Erat Sekolah */}
                        {schoolContacts.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {schoolContacts.map((sc) => {
                              const scElig = evaluateTptEligibility({
                                age: sc.age,
                                livesTogether: true,
                                riskFactor: sc.riskFactor,
                                healthConditions: sc.healthConditions || ['Sehat'],
                                schoolExposureType: sc.exposureType,
                              });
                              const scStatus = getEffectiveTptStatus(sc);
                              const scKader =
                                sc.isWilayahCiracas && sc.rw
                                  ? KADER_DIRECTORY.find((k) => k.rw === sc.rw)
                                  : undefined;
                              const linkedEmr = sc.linkedPatientId
                                ? patients.find((pt) => pt.id === sc.linkedPatientId)
                                : undefined;
                              const syncedMemberStatus = linkedEmr?.familyMembers[0]
                                ? getEffectiveTptStatus(linkedEmr.familyMembers[0])
                                : scStatus;

                              return (
                                <div
                                  key={sc.id}
                                  className={`bg-[#FFFFFF] rounded-xl border-2 p-3.5 text-xs space-y-2 transition-all duration-200 ${
                                    syncedMemberStatus === 'completed'
                                      ? 'border-[#6EE7B7] border-l-8 border-l-[#059669]'
                                      : syncedMemberStatus === 'on_tpt'
                                      ? 'border-[#FCD34D] border-l-8 border-l-[#D97706]'
                                      : 'border-[#FCA5A5] border-l-8 border-l-[#DC2626]'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-bold text-[#0F172A]">
                                      {sc.name} ({sc.age} th • {sc.className})
                                    </p>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getTptOutcomeBadgeClass(
                                        syncedMemberStatus
                                      )}`}
                                    >
                                      {getTptOutcomeLabel(syncedMemberStatus)}
                                    </span>
                                  </div>
                                  <p className="text-[#0F766E] font-semibold">{sc.exposureType}</p>
                                  {sc.alamatRumah && (
                                    <p className="text-[11px] text-[#0F172A]">
                                      <strong>Alamat:</strong> {sc.alamatRumah}
                                    </p>
                                  )}
                                  {sc.isWilayahCiracas && sc.rw ? (
                                    <div className="space-y-1.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669] text-[10px] font-bold">
                                          Wilayah Puskesmas Ciracas • {sc.rw}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-[10px] font-bold">
                                          Tersinkron ke EMR Puskesmas Ciracas
                                        </span>
                                      </div>
                                      {scKader && (
                                        <p className="text-[11px] text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1">
                                          PIC Wilayah: <strong>{scKader.shortName}</strong> — Kader{' '}
                                          {sc.rw} ({scKader.phoneDisplay})
                                        </p>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          sendWhatsAppToKaderByRw(sc.rw as RwCode, {
                                            schoolName: patient.schoolName || pic.namaUnit,
                                            positiveStudentName:
                                              patient.positiveStudentName || patient.name,
                                            contactName: sc.name,
                                            contactClass: sc.className,
                                            contactAddress: sc.alamatRumah,
                                            linkedPatientId: sc.linkedPatientId,
                                          })
                                        }
                                        className="w-full py-1.5 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-[11px] font-bold cursor-pointer"
                                      >
                                        Hubungi Kader {sc.rw} (Jemput Bola WA)
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#F1F5F9] border border-[#CBD5E1] text-[#475569] text-[10px] font-bold">
                                      Luar Wilayah Kerja Ciracas (Perlu Koordinasi Puskesmas
                                      Domisili)
                                    </span>
                                  )}
                                  <p className="text-[#475569]">
                                    Kelayakan TPT: <strong>{scElig.category}</strong>
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Form Input Kontak Erat Sekolah */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const studentMember =
                              patient.familyMembers.find(
                                (fm) => getEffectiveDiagnosticResult(fm) === 'positive_active_tb'
                              ) || patient.familyMembers[0];
                            if (!studentMember) return;
                            const ok = addSchoolCloseContact(
                              patient.id,
                              studentMember.id,
                              schoolForm
                            );
                            if (ok) {
                              setSchoolForm({
                                name: '',
                                age: '13',
                                className: 'Kelas 7B',
                                exposureType: SCHOOL_EXPOSURE_OPTIONS[0],
                                alamatRumah: '',
                                isWilayahCiracas: true,
                                rw: currentUser?.rw || 'RW 03',
                                riskFactor: 'Tidak Ada',
                                hasCoughOrSymptoms: false,
                              });
                            }
                          }}
                          className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3"
                        >
                          <p className="text-xs font-bold text-[#0F172A]">
                            + Tambah Kontak Erat Sekolah (Siswa Sekelas / Sebangku / Guru /
                            Ekskul):
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              required
                              placeholder="Nama siswa/guru..."
                              value={schoolForm.name}
                              onChange={(e) =>
                                setSchoolForm((s) => ({ ...s, name: e.target.value }))
                              }
                              className="px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                            />
                            <input
                              type="number"
                              required
                              min={4}
                              max={80}
                              placeholder="Usia (th)"
                              value={schoolForm.age}
                              onChange={(e) =>
                                setSchoolForm((s) => ({ ...s, age: e.target.value }))
                              }
                              className="px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                            />
                            <input
                              type="text"
                              required
                              placeholder="Kelas / Guru..."
                              value={schoolForm.className}
                              onChange={(e) =>
                                setSchoolForm((s) => ({ ...s, className: e.target.value }))
                              }
                              className="px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                            />
                            <select
                              value={schoolForm.exposureType}
                              onChange={(e) =>
                                setSchoolForm((s) => ({
                                  ...s,
                                  exposureType: e.target.value as SchoolExposureType,
                                }))
                              }
                              className="sm:col-span-2 px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                            >
                              {SCHOOL_EXPOSURE_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            <select
                              value={schoolForm.riskFactor}
                              onChange={(e) =>
                                setSchoolForm((s) => ({
                                  ...s,
                                  riskFactor: e.target.value as RiskFactor,
                                }))
                              }
                              className="px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                            >
                              <option value="Tidak Ada">Risiko: Tidak Ada</option>
                              <option value="ODHIV">ODHIV</option>
                              <option value="Diabetes Melitus">Diabetes Melitus</option>
                              <option value="Gizi Buruk">Gizi Buruk</option>
                            </select>
                            <input
                              type="text"
                              required
                              placeholder="Alamat lengkap rumah siswa/kontak..."
                              value={schoolForm.alamatRumah}
                              onChange={(e) =>
                                setSchoolForm((s) => ({ ...s, alamatRumah: e.target.value }))
                              }
                              className="sm:col-span-3 px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                            />
                            <select
                              value={schoolForm.isWilayahCiracas ? 'ciracas' : 'luar'}
                              onChange={(e) =>
                                setSchoolForm((s) => ({
                                  ...s,
                                  isWilayahCiracas: e.target.value === 'ciracas',
                                  rw: e.target.value === 'ciracas' ? s.rw || 'RW 03' : '',
                                }))
                              }
                              className="sm:col-span-2 px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                            >
                              <option value="ciracas">
                                Masuk Wilayah Kerja Puskesmas Kec. Ciracas
                              </option>
                              <option value="luar">Luar Wilayah Ciracas</option>
                            </select>
                            {schoolForm.isWilayahCiracas && (
                              <select
                                value={schoolForm.rw}
                                onChange={(e) =>
                                  setSchoolForm((s) => ({ ...s, rw: e.target.value as RwCode }))
                                }
                                className="px-3 py-2 bg-[#F0FDFA] border border-[#0F766E] rounded-xl text-xs font-bold text-[#0F766E]"
                              >
                                {RW_LIST.map((rw) => (
                                  <option key={rw} value={rw}>
                                    Domisili {rw}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={schoolForm.hasCoughOrSymptoms}
                                onChange={(e) =>
                                  setSchoolForm((s) => ({
                                    ...s,
                                    hasCoughOrSymptoms: e.target.checked,
                                  }))
                                }
                                className="accent-[#DC2626] cursor-pointer"
                              />
                              Memiliki gejala batuk / curiga TB (Hard-Stop skrining TCM)
                            </label>
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                            >
                              Simpan Kontak Sekolah ke Puskesmas
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* Form Edukasi, Jadwal Datang & Penolakan */}
                    <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4 sm:p-5 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs font-bold text-[#0F172A] mb-2">
                            Status Edukasi Orang Tua / Wali Murid:
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                saveKaderScheduleAndEdu(patient.id, { kaderEducated: false })
                              }
                              className={`py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                                !patient.kaderEducated
                                  ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                                  : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                              }`}
                            >
                              Belum Diedukasi
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                saveKaderScheduleAndEdu(patient.id, { kaderEducated: true })
                              }
                              className={`py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                                patient.kaderEducated
                                  ? 'bg-[#059669] text-[#FFFFFF] border-[#059669]'
                                  : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                              }`}
                            >
                              ✓ Sudah Diedukasi
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#0F172A] mb-2">
                            Tanggal Rencana Datang ke Puskesmas (Sinkron Widget Jadwal &amp;
                            No-Show):
                          </label>
                          <input
                            type="date"
                            value={patient.plannedVisitDate || ''}
                            onChange={(e) =>
                              updatePatientFields(patient.id, { plannedVisitDate: e.target.value })
                            }
                            className="w-full px-3.5 py-2 text-sm font-bold bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                          />
                        </div>
                      </div>

                      {/* Alasan Penolakan / Hambatan */}
                      <div className="bg-[#FFFFFF] rounded-xl p-4 border border-[#E2E8F0] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F172A]">
                            Apakah Orang Tua/Wali Menolak atau Menunda TPT?
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updatePatientFields(patient.id, {
                                refusedTPT: !patient.refusedTPT,
                                refusalReasons: !patient.refusedTPT
                                  ? patient.refusalReasons || []
                                  : [],
                              })
                            }
                            className={`px-4 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                              patient.refusedTPT
                                ? 'bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]'
                                : 'bg-[#ECFDF5] border-[#059669] text-[#059669]'
                            }`}
                          >
                            {patient.refusedTPT
                              ? '✕ Ya, Menolak / Menunda'
                              : 'Tidak Menolak (Klik jika Menolak)'}
                          </button>
                        </div>

                        {patient.refusedTPT && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {TPT_BARRIER_REASONS.map((reason) => {
                              const checked = (patient.refusalReasons || []).includes(reason);
                              return (
                                <button
                                  key={reason}
                                  type="button"
                                  onClick={() => toggleRefusalReason(patient.id, reason)}
                                  className={`text-left px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 cursor-pointer ${
                                    checked
                                      ? 'bg-[#D97706] text-[#FFFFFF] border-[#D97706]'
                                      : 'bg-[#FFFBEB] text-[#0F172A] border-[#FDE68A]'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  <span>{reason}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                        <div className="flex-1">
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Catatan Tindak Lanjut {isPosyandu ? 'Posyandu' : 'UKS Sekolah'}:
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Wali murid setuju datang hari Kamis pagi..."
                            value={patient.plannedVisitNotes || ''}
                            onChange={(e) =>
                              updatePatientFields(patient.id, {
                                plannedVisitNotes: e.target.value,
                              })
                            }
                            className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              patient.refusedTPT &&
                              (!patient.refusalReasons || patient.refusalReasons.length === 0)
                            ) {
                              showToast(
                                'Pilih minimal 1 alasan penolakan/hambatan terlebih dahulu.',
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
                          }}
                          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
                        >
                          <Send className="w-4 h-4" />
                          <span>Simpan &amp; Sinkronkan</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 pb-4 flex flex-wrap items-center justify-center gap-3 text-xs text-[#475569]">
          <span>
            SI-PITA CIRACAS • Portal Jejaring {requiredSumber} ({currentUser?.namaUnit})
          </span>
          <span aria-hidden="true">•</span>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Data Simulasi
          </button>
        </div>
      </main>

      {/* Sticky Bottom WA Bar Mobile */}
      <div className="fixed bottom-0 inset-x-0 z-30 sm:hidden bg-[#FFFFFF] border-t-2 border-[#0F766E] p-3">
        <button
          type="button"
          onClick={handleOpenConsultProgrammerWA}
          className="w-full min-h-[50px] bg-[#0F766E] text-[#FFFFFF] text-sm font-bold rounded-full px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Phone className="w-4 h-4 text-[#A7F3D0] shrink-0" />
          <span>Hubungi Programmer TB Puskesmas (WA)</span>
        </button>
      </div>

      <JejaringFindingModal
        open={showNewFindingModal}
        mode={mode}
        onClose={() => setShowNewFindingModal(false)}
      />

      {sideEffectTarget && (
        <SideEffectModal
          target={sideEffectTarget.target}
          initialMild={sideEffectTarget.mild}
          initialSevere={sideEffectTarget.severe}
          initialNotes={sideEffectTarget.notes}
          onClose={() => setSideEffectTarget(null)}
          variant="nakes"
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
