'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Baby,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Copy,
  GraduationCap,
  HeartHandshake,
  Hospital,
  Lock,
  MessageSquare,
  Plus,
  Scale,
  School,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TrendingDown,
  UserCheck,
} from 'lucide-react';
import {
  FIELD_HEALTH_CONDITIONS,
  HOSPITAL_OPTIONS,
  KADER_DIRECTORY,
  RW_LIST,
  SCHOOL_EXPOSURE_OPTIONS,
  TB_RO_REGIMEN_OPTIONS,
  TB_SO_REGIMEN_OPTIONS,
  TPT_BARRIER_REASONS,
} from '@/data/mockData';
import type {
  BcgStatus,
  DiagnosticEvaluationResult,
  FamilyMember,
  HospitalDestination,
  IndexPatient,
  JejaringContact,
  NewSchoolCloseContactForm,
  RiskFactor,
  RwCode,
  SchoolExposureType,
  SideEffectModalTarget,
  SymptomChecklist,
  TptOutcomeStatus,
  TptProgressStage,
} from '@/types/tpt';
import { useTpt } from '@/context/TptContext';
import {
  buildFamilyPmoInviteMessage,
  canStartTpt,
  checkDoseAdjustmentAlert,
  evaluatePatientTPTStatus,
  evaluateTptEligibility,
  evaluateWeightFaltering,
  formatDateIndo,
  getCardThemeClasses,
  getEffectiveDiagnosticResult,
  getEffectiveTptStatus,
  getJejaringBadgeClass,
  getMemberCardVisualState,
  getNextControlInfo,
  getPatientCardVisualState,
  getPatientJejaringContact,
  getPediatricWeightBand,
  getReferralDisplayHospital,
  getRegimenRecommendation,
  getSafeRegimen,
  getTodayDateStr,
  getTptOutcomeBadgeClass,
  getTptOutcomeLabel,
  hasActiveTbSymptoms,
  isSchoolClusterActive,
  isTbRoCase,
} from '@/utils/tptEngine';

interface PatientDetailViewProps {
  patient: IndexPatient;
  onOpenAddFamily: () => void;
  onOpenClinicalGuide: () => void;
  onOpenSideEffect: (target: SideEffectModalTarget) => void;
  onOpenWhatsApp: (
    patient: IndexPatient,
    channel: 'kader' | 'jejaring',
    jejaringContact?: JejaringContact
  ) => void;
}

const OUTCOME_OPTIONS: { value: TptOutcomeStatus; label: string; hint: string }[] = [
  { value: 'on_tpt', label: '1. Sedang Berjalan (On TPT)', hint: 'Sedang minum TPT rutin' },
  { value: 'completed', label: '2. Tuntas TPT (Completed)', hint: 'Menyelesaikan paket penuh' },
  { value: 'ltfu', label: '3. Putus Berobat / LTFU', hint: 'Berhenti di tengah jalan' },
  {
    value: 'failed_active_tb',
    label: '4. Gagal TPT (Jadi TB Aktif)',
    hint: 'Stop TPT & masuk OAT',
  },
  {
    value: 'stopped_medical',
    label: '5. Dihentikan Medis (ESO/KI)',
    hint: 'Alasan efek samping berat / medis',
  },
];

export function PatientDetailView({
  patient,
  onOpenAddFamily,
  onOpenClinicalGuide,
  onOpenSideEffect,
  onOpenWhatsApp,
}: PatientDetailViewProps) {
  const {
    patients,
    goBackNakes,
    openPatientDetail,
    sendWhatsAppToKaderByRw,
    updatePatientEducation,
    updatePatientFields,
    toggleRefusalReason,
    updateFamilyMember,
    updateMemberTptOutcome,
    referMemberToHospital,
    recordHospitalReturnStable,
    addSchoolCloseContact,
    updateSchoolCloseContact,
    toggleKaderConsent,
    toggleHasSmartphone,
    recordPosyanduWeighing,
    requestPosyanduMonitoring,
    showToast,
  } = useTpt();

  const [educationNotesDraft, setEducationNotesDraft] = useState(patient.educationNotes || '');
  const [inlineWeightByMember, setInlineWeightByMember] = useState<
    Record<string, { kg: string; bcg: BcgStatus }>
  >({});

  // State UI Rujukan RS per member
  const [referFormOpenId, setReferFormOpenId] = useState<string | null>(null);
  const [hospitalChoice, setHospitalChoice] = useState<HospitalDestination>('RSUD Ciracas');
  const [customHospitalName, setCustomHospitalName] = useState('');
  const [referralReason, setReferralReason] = useState('');
  const [referralDate, setReferralDate] = useState(getTodayDateStr());

  // State UI Rujuk Balik RS per member
  const [returnFormOpenId, setReturnFormOpenId] = useState<string | null>(null);
  const [returnDate, setReturnDate] = useState(getTodayDateStr());
  const [specialistNote, setSpecialistNote] = useState('');

  // State Draft TPT Outcome & Regimen per member
  const [outcomeDraftByMember, setOutcomeDraftByMember] = useState<
    Record<string, { status: TptOutcomeStatus; progress: TptProgressStage; stopReason: string }>
  >({});

  // State Tambah Kontak Erat Sekolah (Klaster Sekolah)
  const [showAddSchoolForm, setShowAddSchoolForm] = useState(false);
  const [schoolForm, setSchoolForm] = useState<NewSchoolCloseContactForm>({
    name: '',
    age: '13',
    className: 'Kelas 7B',
    exposureType: SCHOOL_EXPOSURE_OPTIONS[0],
    alamatRumah: '',
    isWilayahCiracas: true,
    rw: patient.rw || 'RW 03',
    riskFactor: 'Tidak Ada',
    hasCoughOrSymptoms: false,
  });

  const st = evaluatePatientTPTStatus(patient);
  const patientVisual = getPatientCardVisualState(patient);
  const patientTheme = getCardThemeClasses(patientVisual.tier);
  const roCase = isTbRoCase(patient.geneXpertResult);
  const kader = KADER_DIRECTORY.find((k) => k.rw === patient.rw);
  const pic = getPatientJejaringContact(patient);
  const clusterActive = isSchoolClusterActive(patient);
  const schoolContacts = patient.schoolCloseContacts || [];

  const handleSymptomToggle = (
    member: FamilyMember,
    key: keyof SymptomChecklist,
    checked: boolean
  ) => {
    const nextSymptoms: SymptomChecklist = { ...member.symptoms, [key]: checked };
    const stillHasSymptoms = hasActiveTbSymptoms(nextSymptoms);

    updateFamilyMember(patient.id, member.id, () => ({
      symptoms: nextSymptoms,
      diagnosticResult: stillHasSymptoms ? getEffectiveDiagnosticResult(member) : 'pending',
      excludedActiveTB: stillHasSymptoms ? member.excludedActiveTB : false,
      tptGiven: stillHasSymptoms
        ? getEffectiveDiagnosticResult(member) === 'negative_ruled_out'
          ? member.tptGiven
          : false
        : member.tptGiven,
    }));
  };

  const handleDiagnosticResultChange = (
    member: FamilyMember,
    result: DiagnosticEvaluationResult
  ) => {
    if (result === 'pending') {
      updateFamilyMember(
        patient.id,
        member.id,
        () => ({
          diagnosticResult: 'pending',
          excludedActiveTB: false,
          tptGiven: false,
        }),
        `Status ${member.name} diubah: Menunggu Hasil TCM/Foto Toraks (TPT ditunda).`
      );
      return;
    }

    if (result === 'negative_ruled_out') {
      updateFamilyMember(
        patient.id,
        member.id,
        () => ({
          diagnosticResult: 'negative_ruled_out',
          excludedActiveTB: false,
        }),
        `Hasil TCM/Foto Toraks ${member.name} NEGATIF — TB aktif disingkirkan, TPT siap diberikan.`
      );
      return;
    }

    updateFamilyMember(
      patient.id,
      member.id,
      () => ({
        diagnosticResult: 'positive_active_tb',
        excludedActiveTB: true,
        tptGiven: false,
        tptStatus: 'failed_active_tb',
        tptRegimen: '',
        tptStartDate: '',
        tptOutcomeDate: getTodayDateStr(),
      }),
      `${member.name} terkonfirmasi TB Aktif — dieksklusi dari sasaran TPT & masuk pengobatan OAT.`
    );
  };

  const handleOpenReferForm = (memberId: string) => {
    setReferFormOpenId(memberId);
    setHospitalChoice('RSUD Ciracas');
    setCustomHospitalName('');
    setReferralReason('');
    setReferralDate(getTodayDateStr());
  };

  const handleSubmitRefer = (e: React.FormEvent, memberId: string) => {
    e.preventDefault();
    if (!referralReason.trim()) {
      showToast('Mohon isi alasan klinis rujukan RS terlebih dahulu.', 'warning');
      return;
    }
    if (hospitalChoice === 'RS Tipe C/B Lainnya' && !customHospitalName.trim()) {
      showToast('Mohon ketik nama Rumah Sakit tujuan.', 'warning');
      return;
    }
    referMemberToHospital(patient.id, memberId, {
      hospitalName: hospitalChoice,
      customHospitalName: hospitalChoice === 'RS Tipe C/B Lainnya' ? customHospitalName : undefined,
      reason: referralReason.trim(),
      referredAt: referralDate || getTodayDateStr(),
    });
    setReferFormOpenId(null);
  };

  const handleOpenReturnForm = (memberId: string) => {
    setReturnFormOpenId(memberId);
    setReturnDate(getTodayDateStr());
    setSpecialistNote(
      'Kondisi klinis stabil. Dapat melanjutkan TPT / evaluasi Puskesmas sesuai jadwal.'
    );
  };

  const handleSubmitReturn = (e: React.FormEvent, memberId: string) => {
    e.preventDefault();
    if (!specialistNote.trim()) {
      showToast('Mohon isi rekomendasi dokter spesialis RS.', 'warning');
      return;
    }
    recordHospitalReturnStable(patient.id, memberId, {
      returnedAt: returnDate || getTodayDateStr(),
      specialistRecommendation: specialistNote.trim(),
    });
    setReturnFormOpenId(null);
  };

  const handleAddSchoolContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const studentMember =
      patient.familyMembers.find((m) => getEffectiveDiagnosticResult(m) === 'positive_active_tb') ||
      patient.familyMembers[0];
    if (!studentMember) return;
    const ok = addSchoolCloseContact(patient.id, studentMember.id, schoolForm);
    if (ok) {
      setSchoolForm({
        name: '',
        age: '13',
        className: 'Kelas 7B',
        exposureType: SCHOOL_EXPOSURE_OPTIONS[0],
        alamatRumah: '',
        isWilayahCiracas: true,
        rw: patient.rw || 'RW 03',
        riskFactor: 'Tidak Ada',
        hasCoughOrSymptoms: false,
      });
      setShowAddSchoolForm(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar dengan Tombol Kembali */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={goBackNakes}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] text-sm font-bold text-[#0F172A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenClinicalGuide}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] text-xs font-semibold transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#0F766E]" />
            Panduan Klinis
          </button>
          {pic && (
            <button
              type="button"
              onClick={() => onOpenWhatsApp(patient, 'jejaring', pic)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold hover:bg-[#CCFBF1] transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              WA PIC Jejaring
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenWhatsApp(patient, 'kader')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            WA {kader?.shortName || 'Kader'}
          </button>
        </div>
      </div>

      {/* Patient Summary Header dengan Pita Status Dinamis */}
      <div className={`rounded-2xl overflow-hidden ${patientTheme.cardClass}`}>
        <div
          className={`px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${patientTheme.ribbonClass}`}
        >
          <span>{patientVisual.ribbonText}</span>
          <span>
            {patient.isSchoolCloseContactEmr
              ? `Jemput Bola Kontak Erat Sekolah • ${patient.rw}`
              : `${patient.rmNumber} • ${patient.rw}`}
          </span>
        </div>
        <div className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#0F172A] font-mono text-xs font-bold">
                {patient.rmNumber}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold">
                {patient.rw}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${getJejaringBadgeClass(
                  patient.sumberJejaring
                )}`}
              >
                {patient.sumberJejaring}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  roCase
                    ? 'bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]'
                    : 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]'
                }`}
              >
                {patient.geneXpertResult}
              </span>
              {clusterActive && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DC2626] text-[#FFFFFF] text-xs font-bold">
                  <School className="w-3.5 h-3.5" />
                  Klaster Sekolah — {patient.schoolName || pic?.namaUnit || 'Sekolah'}
                </span>
              )}
              {patient.fieldVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-xs font-bold">
                  <UserCheck className="w-3.5 h-3.5" />
                  Terverifikasi {patient.fieldVerifiedBy} ({patient.fieldVerifiedAt})
                </span>
              )}
            </div>

            <h2 className="text-2xl font-bold text-[#0F172A]">
              {patient.name}{' '}
              <span className="text-base font-normal text-[#475569]">
                ({patient.gender}, {patient.age} th)
              </span>
            </h2>
            <p className="text-sm text-[#475569]">
              {patient.address} • Tgl Diagnosis: {formatDateIndo(patient.diagnosisDate)} •{' '}
              <span className="font-semibold text-[#0F766E]">{patient.kkSyncStatus}</span>
            </p>
            {(patient.namaSekolah || patient.namaPosyandu) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {patient.namaSekolah && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#FCD34D] text-[#B45309] text-xs font-bold">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {patient.namaSekolah}
                    {patient.kelas ? ` • ${patient.kelas}` : ''}
                    {patient.tipeKasusTbAnak === 'tb_paru_bakteriologis'
                      ? ' • TB Paru Bakteriologis (Prioritas Tinggi)'
                      : patient.tipeKasusTbAnak === 'tb_paru_klinis'
                      ? ' • TB Paru Klinis (Pausibasiler)'
                      : patient.tipeKasusTbAnak === 'tb_ekstraparu'
                      ? ' • TB Ekstraparu'
                      : ''}
                  </span>
                )}
                {patient.namaPosyandu && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669] text-xs font-bold">
                    <Baby className="w-3.5 h-3.5" />
                    {patient.namaPosyandu}
                    {patient.statusBcg ? ` • BCG: ${patient.statusBcg}` : ''}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* PIC Jejaring Box */}
          {pic && (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 lg:max-w-sm shrink-0">
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-[#0F766E] uppercase tracking-wider text-[10px]">
                    PIC Jejaring Asal Penemuan
                  </p>
                  <p className="font-bold text-[#0F172A] text-sm mt-0.5">{pic.namaUnit}</p>
                  <p className="text-[#475569]">
                    {pic.namaPic} — {pic.jabatan}
                  </p>
                  <p className="font-mono text-[#0F172A] mt-0.5">WA: {pic.phoneDisplay}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clinical Safety / CDSS Banner */}
        <div className="mt-5 space-y-2.5">
          {roCase && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
              <div className="text-xs text-[#0F172A]">
                <p className="font-bold text-[#DC2626] text-sm">
                  PERHATIAN TB RESISTEN OBAT (TB RO): Penguncian Regimen Klinis Aktif
                </p>
                <p className="mt-0.5">
                  Kontak serumah pasien TB RO <strong>DILARANG</strong> diberikan 3HP/3HR/6H. Sistem
                  otomatis mengunci pilihan ke <strong>6Lfx (Levofloksasin 6 Bulan)</strong> atau
                  rujuk Dokter Spesialis Paru.
                </p>
              </div>
            </div>
          )}

          {st.warningActive ? (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#DC2626] text-sm">
                    Warning Kaskade: {st.statusLabel}
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Lengkapi skrining gejala TB aktif, verifikasi rujukan RS bila ada, dan tetapkan
                    regimen TPT bagi sasaran yang memenuhi syarat.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#DC2626] text-[#FFFFFF] text-xs font-bold shrink-0 self-start sm:self-center">
                {st.completedMembers.length}/
                {Math.max(st.eligibleMembers.length - st.excludedMembers.length, 0)} TPT
              </span>
            </div>
          ) : (
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" />
                <div>
                  <p className="font-bold text-[#059669] text-sm">
                    {st.statusLabel}
                  </p>
                  <p className="text-xs text-[#0F172A]">
                    Tetap pantau kepatuhan minum obat bulanan hingga status Tuntas TPT.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#059669] text-[#FFFFFF] text-xs font-bold shrink-0">
                Terlindungi
              </span>
            </div>
          )}
        </div>
      </div>

      {/* PANEL PRIVASI (INFORMED CONSENT) & AKSES PORTAL KELUARGA (PMO MANDIRI) */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-[#0F766E]" />
              Portal Keluarga (PMO Mandiri) &amp; Pengaturan Privasi (Informed Consent)
            </h3>
            <p className="text-xs text-[#475569]">
              Kelola tautan akses keluarga tanpa password (Kode + PIN 4 Angka) serta batas privasi
              medis sesuai UU Kesehatan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-mono font-bold">
              Kode: {patient.familyCode || 'CIRACAS-01'} • PIN: {patient.familyPin || '1234'}
            </span>
            {patient.householdVerifiedAt ? (
              <span className="px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669] text-xs font-bold">
                Verifikasi Mandiri: {formatDateIndo(patient.householdVerifiedAt)}
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FCD34D] text-[#D97706] text-xs font-bold">
                Belum Verifikasi Mandiri Keluarga
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Saklar Informed Consent Kader RW */}
          <div
            className={`rounded-xl p-4 border-2 flex items-start justify-between gap-3 transition-all ${
              patient.kaderConsentGiven
                ? 'bg-[#ECFDF5] border-[#6EE7B7]'
                : 'bg-[#F8FAFC] border-[#CBD5E1]'
            }`}
          >
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#0F766E]" />
                Persetujuan Pasien (Informed Consent) untuk Pendampingan Kader
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                {patient.kaderConsentGiven
                  ? 'AKTIF: Pasien menyetujui Kader RW membantu pendampingan minum obat TPT/OAT.'
                  : 'NONAKTIF (Default Privasi Ketat): Seluruh diagnosis TB, GeneXpert, komorbid, & obat disembunyikan 100% dari Portal Kader RW.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(patient.kaderConsentGiven)}
              onClick={() => toggleKaderConsent(patient.id, !patient.kaderConsentGiven)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                patient.kaderConsentGiven
                  ? 'bg-[#059669] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] border-2 border-[#64748B] text-[#475569]'
              }`}
            >
              {patient.kaderConsentGiven ? 'Disetujui (ON)' : 'Privasi Ketat (OFF)'}
            </button>
          </div>

          {/* Saklar Status Smartphone & Link WA Keluarga */}
          <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#0F766E]" />
                  Kepemilikan Smartphone Keluarga
                </p>
                <p className="text-xs text-[#475569]">
                  {patient.hasSmartphone !== false
                    ? 'Memiliki HP: Gunakan tautan PMO mandiri di bawah.'
                    : 'Tanpa HP: Otomatis masuk tiket verifikasi netral di Portal Kader RW.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleHasSmartphone(patient.id, patient.hasSmartphone === false)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  patient.hasSmartphone !== false
                    ? 'bg-[#0F766E] text-[#FFFFFF]'
                    : 'bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626]'
                }`}
              >
                {patient.hasSmartphone !== false ? 'Punya HP' : 'Tanpa HP'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#99F6E4]">
              <button
                type="button"
                onClick={async () => {
                  const text = buildFamilyPmoInviteMessage(patient);
                  try {
                    await navigator.clipboard.writeText(text);
                    showToast(
                      `Link & PIN (${patient.familyCode} / ${patient.familyPin}) disalin ke clipboard!`,
                      'success'
                    );
                  } catch {
                    showToast('Gagal menyalin otomatis. Gunakan tombol Kirim WA.', 'warning');
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#0F766E] text-[#0F766E] hover:bg-[#CCFBF1] text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin Link &amp; PIN PMO
              </button>
              <button
                type="button"
                onClick={() => {
                  const text = buildFamilyPmoInviteMessage(patient);
                  const phone = patient.familyPhone || '6281299001101';
                  if (typeof window !== 'undefined') {
                    window.open(
                      `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
                      '_blank',
                      'noopener,noreferrer'
                    );
                  }
                  showToast(`Membuka WhatsApp Keluarga ${patient.name} dengan Link & PIN PMO.`, 'success');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Kirim Link &amp; PIN ke WA Keluarga
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KASKADE 1: EDUKASI & PENOLAKAN */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#0F766E]" />
              Kaskade 1 — Edukasi Konseling &amp; Pencatatan Hambatan / Penolakan TPT
            </h3>
            <p className="text-xs text-[#475569]">
              Sinkron dua arah dengan laporan kunjungan lapangan Kader RW ({kader?.name}).
            </p>
          </div>
          {patient.plannedVisitDate && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold">
              <CalendarCheck className="w-3.5 h-3.5" />
              Jadwal Datang: {formatDateIndo(patient.plannedVisitDate)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={patient.educated}
                onChange={(e) =>
                  updatePatientEducation(
                    patient.id,
                    {
                      educated: e.target.checked,
                      educationDate: e.target.checked ? getTodayDateStr() : patient.educationDate,
                    },
                    e.target.checked
                      ? `Status edukasi ${patient.name} ditandai SELESAI.`
                      : `Status edukasi ${patient.name} dibuka kembali.`
                  )
                }
                className="w-5 h-5 rounded accent-[#0F766E] cursor-pointer"
              />
              <span className="font-bold text-sm text-[#0F172A]">
                Pasien &amp; Keluarga Sudah Diberi Edukasi Manfaat TPT
              </span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Catatan Konseling Nakes:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={educationNotesDraft}
                  onChange={(e) => setEducationNotesDraft(e.target.value)}
                  placeholder="Catat respon atau kesepakatan jadwal keluarga..."
                  className="flex-1 px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
                />
                <button
                  type="button"
                  onClick={() =>
                    updatePatientEducation(
                      patient.id,
                      { educationNotes: educationNotesDraft },
                      'Catatan konseling berhasil disimpan.'
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl p-4 border space-y-3 ${
              patient.refusedTPT
                ? 'bg-[#FFFBEB] border-[#FDE68A]'
                : 'bg-[#F8FAFC] border-[#E2E8F0]'
            }`}
          >
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(patient.refusedTPT)}
                onChange={(e) =>
                  updatePatientEducation(
                    patient.id,
                    { refusedTPT: e.target.checked },
                    e.target.checked
                      ? `Penolakan TPT keluarga ${patient.name} dicatat ke analitik.`
                      : `Status penolakan TPT keluarga ${patient.name} dicabut.`
                  )
                }
                className="w-5 h-5 rounded accent-[#D97706] cursor-pointer"
              />
              <span className="font-bold text-sm text-[#0F172A]">
                Keluarga Menolak / Menunda Pemberian TPT (Masuk Analitik Penolakan)
              </span>
            </label>

            {patient.refusedTPT && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-[#92400E]">Pilih Alasan Penolakan:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {TPT_BARRIER_REASONS.map((reason) => {
                    const active = (patient.refusalReasons || []).includes(reason);
                    return (
                      <label
                        key={reason}
                        className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleRefusalReason(patient.id, reason)}
                          className="accent-[#D97706] cursor-pointer"
                        />
                        <span>{reason}</span>
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={patient.refusalOtherNote || ''}
                  onChange={(e) =>
                    updatePatientFields(patient.id, { refusalOtherNote: e.target.value })
                  }
                  placeholder="Catatan tambahan penolakan / rencana konseling ulang..."
                  className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs text-[#0F172A] focus:outline-none focus:border-[#D97706]"
                />
              </div>
            )}
          </div>
        </div>
      </div>
      </div>

      {/* KASKADE 2 & 3: DAFTAR KONTAK SERUMAH */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#0F172A]">
              Kaskade 2 &amp; 3 — Evaluasi Kontak Serumah ({patient.familyMembers.length} Orang)
            </h3>
            <p className="text-xs text-[#475569]">
              Setiap kontak melewati skrining 4 gejala TB (Hard-Stop 3 Status), opsi rujukan RSUD,
              dan pencatatan 5 status akhir TPT Kemenkes RI.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddFamily}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold transition-colors cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            Tambah Kontak Serumah
          </button>
        </div>

        {patient.familyMembers.map((member) => {
          const elig = evaluateTptEligibility(member);
          const hasSymptoms = hasActiveTbSymptoms(member.symptoms);
          const diagResult = getEffectiveDiagnosticResult(member);
          const startCheck = canStartTpt(member);
          const regimenRec = getRegimenRecommendation(member, patient.geneXpertResult);
          const safeRegimenValue = getSafeRegimen(member, patient.geneXpertResult);
          const regimenOptions = roCase
            ? TB_RO_REGIMEN_OPTIONS.map((v) => ({ value: v, label: v }))
            : TB_SO_REGIMEN_OPTIONS;
          const hasLiverContra = (member.healthConditions || []).includes('Gangguan Liver / Kuning');
          const effStatus = getEffectiveTptStatus(member);

          const draftState = outcomeDraftByMember[member.id] || {
            status: effStatus === 'not_started' ? 'on_tpt' : effStatus,
            progress: member.tptProgress || 'started',
            stopReason: member.tptStopReason || '',
          };

          const setDraftState = (
            patch: Partial<{
              status: TptOutcomeStatus;
              progress: TptProgressStage;
              stopReason: string;
            }>
          ) => {
            setOutcomeDraftByMember((prev) => ({
              ...prev,
              [member.id]: { ...draftState, ...patch },
            }));
          };

          const currentRegimen = member.tptRegimen || safeRegimenValue;
          const currentStartDate = member.tptStartDate || getTodayDateStr();
          const nextCtrl = getNextControlInfo(currentStartDate);
          const mVisual = getMemberCardVisualState(member);
          const mTheme = getCardThemeClasses(mVisual.tier);
          const isChildBalita = member.age < 5;
          const memberWeightHistory = member.riwayatBeratBadan || [];
          const memberDoseAlert = isChildBalita
            ? checkDoseAdjustmentAlert(memberWeightHistory)
            : null;
          const memberFaltering = isChildBalita
            ? evaluateWeightFaltering(memberWeightHistory)
            : null;
          const memberLatestKg =
            memberWeightHistory.length > 0
              ? [...memberWeightHistory].sort((a, b) => a.tanggal.localeCompare(b.tanggal))[
                  memberWeightHistory.length - 1
                ].beratKg
              : member.weightKg || null;
          const memberWeightBand =
            memberLatestKg && member.age <= 18 ? getPediatricWeightBand(memberLatestKg) : null;
          const inlineWeightDraft = inlineWeightByMember[member.id] || {
            kg: memberLatestKg ? String(memberLatestKg) : '',
            bcg: member.statusBcg || 'tidak_tahu',
          };

          return (
            <div
              key={member.id}
              className={`rounded-2xl overflow-hidden ${mTheme.cardClass}`}
            >
              <div
                className={`px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${mTheme.ribbonClass}`}
              >
                <span>{mVisual.ribbonText}</span>
                <span>{member.name}</span>
              </div>
              <div className="p-5 sm:p-6 space-y-5 bg-[#FFFFFF]/70">
              {/* Header Anggota Keluarga */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold text-[#0F172A]">{member.name}</h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-bold">
                      {member.relation} • {member.age} th
                      {member.weightKg ? ` • BB ${member.weightKg} kg` : ''}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        elig.eligible
                          ? 'bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E]'
                          : 'bg-[#F1F5F9] text-[#475569]'
                      }`}
                    >
                      {elig.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getTptOutcomeBadgeClass(
                        effStatus
                      )}`}
                    >
                      {getTptOutcomeLabel(effStatus)}
                    </span>

                    {member.referral?.status === 'referred' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DC2626] text-[#FFFFFF] text-xs font-bold">
                        <Hospital className="w-3.5 h-3.5" />
                        Dirujuk ke {getReferralDisplayHospital(member.referral)}
                      </span>
                    )}
                    {member.referral?.status === 'returned_stable' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-xs font-bold">
                        <Hospital className="w-3.5 h-3.5" />
                        Rujuk Balik RS (Stabil) — {getReferralDisplayHospital(member.referral)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#475569]">
                    {elig.label} • Faktor Risiko RM: <strong>{member.riskFactor}</strong>
                  </p>

                  {/* Info Institusi Anak/Balita: Posyandu, BCG, Pita Dosis, Weight Faltering, & Sekolah */}
                  {(isChildBalita || member.namaSekolah) && (
                    <div className="space-y-2 pt-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {isChildBalita && member.namaPosyandu && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[11px] font-bold">
                            <Baby className="w-3 h-3" />
                            {member.namaPosyandu}
                          </span>
                        )}
                        {isChildBalita && (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              member.statusBcg === 'belum'
                                ? 'bg-[#EA580C] text-[#FFFFFF]'
                                : member.statusBcg === 'sudah'
                                ? 'bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669]'
                                : 'bg-[#F1F5F9] text-[#475569]'
                            }`}
                          >
                            {member.statusBcg === 'belum'
                              ? 'BELUM BCG'
                              : member.statusBcg === 'sudah'
                              ? 'Sudah BCG'
                              : 'BCG Tidak Tahu'}
                          </span>
                        )}
                        {memberWeightBand && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-[11px] font-bold">
                            <Scale className="w-3 h-3" />
                            Pita Dosis: {memberWeightBand}
                          </span>
                        )}
                        {member.namaSekolah && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FCD34D] text-[#B45309] text-[11px] font-bold">
                            <GraduationCap className="w-3 h-3" />
                            {member.namaSekolah}
                            {member.kelas ? ` • ${member.kelas}` : ''}
                          </span>
                        )}
                      </div>

                      {memberFaltering?.status === 'red_flag_faltering' && (
                        <div className="px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#DC2626] flex items-center gap-2">
                          <TrendingDown className="w-4 h-4 shrink-0" />
                          <span>RED FLAG: {memberFaltering.message}</span>
                        </div>
                      )}

                      {memberDoseAlert?.needsDoseAdjustment && memberDoseAlert.message && (
                        <div className="px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-xs font-bold text-[#B45309]">
                          ALERT PENYESUAIAN DOSIS: {memberDoseAlert.message}
                        </div>
                      )}

                      {isChildBalita && (
                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-[#0F172A]">Catat BB / BCG:</span>
                          <input
                            type="number"
                            min={1}
                            max={40}
                            step="0.1"
                            placeholder="kg"
                            value={inlineWeightDraft.kg}
                            onChange={(e) =>
                              setInlineWeightByMember((prev) => ({
                                ...prev,
                                [member.id]: { ...inlineWeightDraft, kg: e.target.value },
                              }))
                            }
                            className="w-20 px-2 py-1 bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg font-bold text-[#0F172A]"
                          />
                          <select
                            aria-label={`Update BCG ${member.name}`}
                            value={inlineWeightDraft.bcg}
                            onChange={(e) =>
                              setInlineWeightByMember((prev) => ({
                                ...prev,
                                [member.id]: {
                                  ...inlineWeightDraft,
                                  bcg: e.target.value as BcgStatus,
                                },
                              }))
                            }
                            className="px-2 py-1 bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg font-semibold text-[#0F172A]"
                          >
                            <option value="sudah">Sudah BCG</option>
                            <option value="belum">Belum BCG</option>
                            <option value="tidak_tahu">Tidak Tahu</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              recordPosyanduWeighing(patient.id, member.id, {
                                beratKg: Number(inlineWeightDraft.kg),
                                statusBcg: inlineWeightDraft.bcg,
                                dicatatOleh: 'Nakes',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] font-bold cursor-pointer"
                          >
                            Simpan BB
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestPosyanduMonitoring(patient.id, member.id, {
                                posyanduId: member.posyanduId,
                                namaPosyandu: member.namaPosyandu,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#059669] text-[#059669] hover:bg-[#ECFDF5] font-bold cursor-pointer"
                          >
                            {member.posyanduMonitoringRequested
                              ? '✓ Pantau Posyandu Aktif'
                              : 'Minta Pantau Posyandu'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {member.healthConditions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {member.healthConditions.map((condId) => {
                        const opt = FIELD_HEALTH_CONDITIONS.find((c) => c.id === condId);
                        const chipClass =
                          opt?.type === 'contra' || opt?.type === 'suspect'
                            ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                            : opt?.type === 'high-risk' || opt?.type === 'caution'
                            ? 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
                            : 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]';
                        return (
                          <span
                            key={condId}
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${chipClass}`}
                          >
                            Kondisi Lapangan: {condId}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={member.arrivedAtPuskesmas}
                    onChange={(e) =>
                      updateFamilyMember(
                        patient.id,
                        member.id,
                        () => ({ arrivedAtPuskesmas: e.target.checked }),
                        e.target.checked
                          ? `${member.name} tercatat hadir di Puskesmas Kecamatan Ciracas.`
                          : undefined
                      )
                    }
                    className="w-4 h-4 accent-[#0F766E] cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[#0F172A]">
                    Sudah Datang ke Puskesmas
                  </span>
                </label>
              </div>

              {/* A. SKRINING SINGKIRKAN TB AKTIF (3-STATUS HARD-STOP) */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                    A. Skrining Singkirkan TB Aktif (Hard-Stop Klinis)
                  </h5>
                  {hasSymptoms ? (
                    <span className="text-xs font-bold text-[#DC2626]">
                      Terdeteksi Gejala Klinis
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#059669]">Tidak Ada Gejala TB</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['cough2Weeks', 'Batuk ≥ 2 minggu'],
                      ['fever', 'Demam tidak jelas'],
                      ['weightLoss', 'BB turun / tidak naik'],
                      ['nightSweats', 'Keringat malam'],
                    ] as [keyof SymptomChecklist, string][]
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        member.symptoms[key]
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                          : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#0F172A]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={member.symptoms[key]}
                        onChange={(e) => handleSymptomToggle(member, key, e.target.checked)}
                        className="accent-[#DC2626] cursor-pointer"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                {hasSymptoms && (
                  <div
                    className={`rounded-xl border p-4 space-y-3 ${
                      diagResult === 'negative_ruled_out'
                        ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                        : 'bg-[#FEF2F2] border-[#FECACA]'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold flex items-center gap-1.5 ${
                        diagResult === 'negative_ruled_out' ? 'text-[#059669]' : 'text-[#DC2626]'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      {diagResult === 'negative_ruled_out'
                        ? 'TB Aktif Disingkirkan (Hasil Negatif) — Riwayat gejala tetap tersimpan, TPT boleh diberikan.'
                        : diagResult === 'positive_active_tb'
                        ? 'Terkonfirmasi TB Aktif (Masuk Pengobatan OAT) — Dieksklusi dari sasaran TPT.'
                        : 'HARD-STOP KLINIS: Pemberian TPT dikunci hingga hasil pemeriksaan TCM / Foto Toraks ditetapkan.'}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {(
                        [
                          {
                            value: 'pending',
                            title: 'Menunggu Hasil TCM / Foto Toraks',
                            desc: 'TPT dikunci sementara',
                          },
                          {
                            value: 'negative_ruled_out',
                            title: 'Hasil Negatif (TB Aktif Disingkirkan)',
                            desc: 'Buka kunci & beri TPT',
                          },
                          {
                            value: 'positive_active_tb',
                            title: 'Terkonfirmasi TB Aktif (Positif)',
                            desc: 'Masuk OAT & Eksklusi TPT',
                          },
                        ] as {
                          value: DiagnosticEvaluationResult;
                          title: string;
                          desc: string;
                        }[]
                      ).map((opt) => (
                        <label
                          key={opt.value}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer bg-[#FFFFFF] ${
                            diagResult === opt.value
                              ? opt.value === 'negative_ruled_out'
                                ? 'border-[#059669]'
                                : 'border-[#DC2626]'
                              : 'border-[#E2E8F0]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`diag-${member.id}`}
                            checked={diagResult === opt.value}
                            onChange={() => handleDiagnosticResultChange(member, opt.value)}
                            className="mt-0.5 accent-[#0F766E] cursor-pointer"
                          />
                          <div className="text-xs">
                            <p className="font-bold text-[#0F172A]">{opt.title}</p>
                            <p className="text-[11px] text-[#475569]">{opt.desc}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RUJUKAN LANJUTAN KE RUMAH SAKIT & RUJUK BALIK RS */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                      <Hospital className="w-4 h-4 text-[#0F766E]" />
                      Rujukan Lanjutan RSUD / RS Tipe C-B &amp; Rujuk Balik
                    </h5>
                    <p className="text-[11px] text-[#475569]">
                      Untuk efek samping berat (hepatotoksisitas), komorbid kompleks, TB RO, atau
                      penegakan TB anak sulit.
                    </p>
                  </div>

                  {member.referral?.status !== 'referred' && (
                    <button
                      type="button"
                      onClick={() =>
                        referFormOpenId === member.id
                          ? setReferFormOpenId(null)
                          : handleOpenReferForm(member.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2] text-xs font-bold transition-colors cursor-pointer self-start"
                    >
                      <Hospital className="w-3.5 h-3.5" />
                      {referFormOpenId === member.id
                        ? 'Tutup Form Rujukan'
                        : 'Rujuk ke RSUD / RS Tipe C-B'}
                    </button>
                  )}
                </div>

                {/* Status sedang dirujuk */}
                {member.referral?.status === 'referred' && (
                  <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#DC2626]">
                          STATUS AKTIF: Dirujuk ke{' '}
                          {getReferralDisplayHospital(member.referral)} (Sejak{' '}
                          {formatDateIndo(member.referral.referredAt)})
                        </p>
                        <p className="text-xs text-[#0F172A] mt-0.5">
                          Alasan Rujukan: <strong>{member.referral.reason}</strong>
                        </p>
                        <p className="text-[11px] text-[#475569] mt-0.5">
                          Akses pemberian TPT Puskesmas dikunci sementara selama pasien ditangani RS.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          returnFormOpenId === member.id
                            ? setReturnFormOpenId(null)
                            : handleOpenReturnForm(member.id)
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#FFFFFF] text-xs font-bold cursor-pointer shrink-0 self-start"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Catat / Simulasikan Rujuk Balik (Stabil)
                      </button>
                    </div>

                    {returnFormOpenId === member.id && (
                      <form
                        onSubmit={(e) => handleSubmitReturn(e, member.id)}
                        className="bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl p-4 space-y-3"
                      >
                        <p className="text-xs font-bold text-[#059669]">
                          Form Rujuk Balik RS (Pasien Stabil — Buka Kembali Layanan TPT Puskesmas)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-[#475569] mb-1">
                              Tanggal Rujuk Balik
                            </label>
                            <input
                              type="date"
                              value={returnDate}
                              onChange={(e) => setReturnDate(e.target.value)}
                              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-[#475569] mb-1">
                              Rekomendasi Dokter Spesialis RS
                            </label>
                            <input
                              type="text"
                              value={specialistNote}
                              onChange={(e) => setSpecialistNote(e.target.value)}
                              placeholder="Contoh: Klinis & SGOT/SGPT stabil, lanjutkan TPT 6H/3HR..."
                              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A]"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReturnFormOpenId(null)}
                            className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                          >
                            Konfirmasi Rujuk Balik Stabil
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Status Rujuk Balik RS Stabil */}
                {member.referral?.status === 'returned_stable' && (
                  <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5 text-xs">
                    <p className="font-bold text-[#059669]">
                      Rujuk Balik RS (Stabil) dari {getReferralDisplayHospital(member.referral)} •{' '}
                      Tanggal Kembali: {formatDateIndo(member.referral.returnedAt || '')}
                    </p>
                    <p className="text-[#0F172A] mt-0.5">
                      Rekomendasi Dokter RS: &ldquo;{member.referral.specialistRecommendation}
                      &rdquo;
                    </p>
                  </div>
                )}

                {/* Form Buat Rujukan RS */}
                {referFormOpenId === member.id && (
                  <form
                    onSubmit={(e) => handleSubmitRefer(e, member.id)}
                    className="bg-[#FFFFFF] border border-[#FECACA] rounded-xl p-4 space-y-3"
                  >
                    <p className="text-xs font-bold text-[#DC2626]">
                      Formulir Rujukan Lanjutan ke Rumah Sakit
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#475569] mb-1">
                          Rumah Sakit Tujuan
                        </label>
                        <select
                          value={hospitalChoice}
                          onChange={(e) =>
                            setHospitalChoice(e.target.value as HospitalDestination)
                          }
                          className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A] cursor-pointer"
                        >
                          {HOSPITAL_OPTIONS.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                      {hospitalChoice === 'RS Tipe C/B Lainnya' && (
                        <div>
                          <label className="block text-[11px] font-bold text-[#475569] mb-1">
                            Nama RS Tujuan
                          </label>
                          <input
                            type="text"
                            value={customHospitalName}
                            onChange={(e) => setCustomHospitalName(e.target.value)}
                            placeholder="Contoh: RS Polri Kramat Jati"
                            className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A]"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-bold text-[#475569] mb-1">
                          Tanggal Rujukan
                        </label>
                        <input
                          type="date"
                          value={referralDate}
                          onChange={(e) => setReferralDate(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] mb-1">
                        Alasan Rujukan Klinis
                      </label>
                      <input
                        type="text"
                        value={referralReason}
                        onChange={(e) => setReferralReason(e.target.value)}
                        placeholder="Contoh: Mata ikterus / hepatotoksisitas, komorbid DM tak terkontrol, TB RO..."
                        className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#0F172A]"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReferFormOpenId(null)}
                        className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                      >
                        Simpan &amp; Kunci Layanan Rujukan RS
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* B. PANDUAN REGIMEN & 5 STATUS AKHIR TPT */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                    B. Panduan Regimen &amp; Pencatatan 5 Status TPT (Kemenkes RI / WHO)
                  </h5>
                  {hasLiverContra && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
                      Kontraindikasi / Waspada Liver: Evaluasi Fungsi Hati
                    </span>
                  )}
                </div>

                {!startCheck.allowed ? (
                  <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-center gap-3">
                    <Lock className="w-5 h-5 text-[#DC2626] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#DC2626]">{startCheck.reason}</p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        Tombol simpan &amp; pemberian TPT dinonaktifkan otomatis demi keselamatan
                        pasien.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Regimen & Start Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#475569] mb-1">
                          Regimen TPT{' '}
                          {roCase ? '(Terkunci Khusus TB RO)' : `(Rekomendasi: ${regimenRec.recommended})`}
                        </label>
                        <select
                          aria-label={`Regimen ${member.name}`}
                          value={currentRegimen}
                          onChange={(e) =>
                            updateFamilyMember(patient.id, member.id, () => ({
                              tptRegimen: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2.5 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0F766E] cursor-pointer"
                        >
                          {regimenOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-[#475569] mt-1">{regimenRec.summary}</p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#475569] mb-1">
                          Tanggal Mulai Minum Obat TPT
                        </label>
                        <input
                          type="date"
                          value={currentStartDate}
                          onChange={(e) =>
                            updateFamilyMember(patient.id, member.id, () => ({
                              tptStartDate: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2.5 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                        />
                      </div>
                    </div>

                    {/* 5 Status Outcome Radio Cards */}
                    <div>
                      <p className="text-xs font-semibold text-[#475569] mb-2">
                        Pilih Status Perjalanan / Hasil Akhir TPT (Standar Kemenkes RI &amp; WHO):
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                        {OUTCOME_OPTIONS.map((opt) => {
                          const selected = draftState.status === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setDraftState({ status: opt.value })}
                              className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                                selected
                                  ? opt.value === 'completed'
                                    ? 'bg-[#ECFDF5] border-[#059669] text-[#059669]'
                                    : opt.value === 'on_tpt' || opt.value === 'ltfu'
                                    ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                                    : 'bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]'
                                  : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#0F172A] hover:border-[#0F766E]'
                              }`}
                            >
                              <p className="text-xs font-bold">{opt.label}</p>
                              <p className="text-[10px] opacity-80 mt-0.5">{opt.hint}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Progres Bulanan jika On TPT */}
                    {draftState.status === 'on_tpt' && (
                      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F172A]">
                            Tahap Monitoring Bulanan:
                          </span>
                          {nextCtrl && (
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${nextCtrl.badgeClass}`}
                            >
                              Kontrol Berikutnya: {nextCtrl.dateText} ({nextCtrl.statusText})
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              ['started', 'Mulai Obat (Hari 1)'],
                              ['month1', 'Kontrol Bulan 1'],
                              ['month2', 'Kontrol Bulan 2'],
                              ['month3_6', 'Kontrol Bulan 3–6'],
                            ] as [TptProgressStage, string][]
                          ).map(([stage, label]) => (
                            <button
                              key={stage}
                              type="button"
                              onClick={() => setDraftState({ progress: stage })}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                                draftState.progress === stage
                                  ? 'bg-[#0F766E] border-[#0F766E] text-[#FFFFFF]'
                                  : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Alasan Stop jika LTFU / Gagal / Dihentikan Medis */}
                    {(draftState.status === 'ltfu' ||
                      draftState.status === 'failed_active_tb' ||
                      draftState.status === 'stopped_medical') && (
                      <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5 space-y-1.5">
                        <label className="block text-xs font-bold text-[#DC2626]">
                          Keterangan / Alasan Berhenti / Gagal TPT:
                        </label>
                        <input
                          type="text"
                          value={draftState.stopReason}
                          onChange={(e) => setDraftState({ stopReason: e.target.value })}
                          placeholder="Contoh: Pindah domisili (LTFU), BTA/TCM positif TB aktif (masuk OAT), atau ikterus..."
                          className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FECACA] rounded-xl text-xs text-[#0F172A]"
                        />
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSideEffect({
                            patientId: patient.id,
                            memberId: member.id,
                            memberName: member.name,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] text-[#D97706] hover:bg-[#FEF3C7] text-xs font-bold cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        Catat Efek Samping Obat
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updateMemberTptOutcome(patient.id, member.id, draftState.status, {
                            progress: draftState.progress,
                            stopReason: draftState.stopReason,
                            regimen: currentRegimen,
                            startDate: currentStartDate,
                          })
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Simpan &amp; Terapkan Status TPT
                      </button>
                    </div>
                  </div>
                )}
              </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* KLASTER SEKOLAH — PENELUSURAN KONTAK ERAT LINGKUNGAN SEKOLAH */}
      {(clusterActive || patient.sumberJejaring === 'Sekolah / UKS') && (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#FECACA] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <School className="w-5 h-5 text-[#DC2626]" />
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Penelusuran Kontak Erat di Lingkungan Sekolah (Pedoman Kemenkes RI &amp; WHO)
                </h3>
              </div>
              <p className="text-xs text-[#475569] mt-0.5">
                {clusterActive
                  ? `ALERT KLASTER AKTIF: ${patient.positiveStudentName || 'Siswa'} (${
                      patient.schoolName || pic?.namaUnit || 'Sekolah'
                    }) terkonfirmasi TB Aktif. Lacak kontak erat kelas, sebangku, guru, dan ekstrakurikuler.`
                  : 'Modul pemantauan kontak erat lingkungan sekolah untuk kasus temuan UKS.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSchoolForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-[#FFFFFF] text-xs font-bold cursor-pointer self-start"
            >
              <Plus className="w-4 h-4" />
              {showAddSchoolForm ? 'Tutup Form Kontak Sekolah' : 'Tambah Kontak Erat Sekolah'}
            </button>
          </div>

          {showAddSchoolForm && (
            <form
              onSubmit={handleAddSchoolContactSubmit}
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 space-y-3"
            >
              <p className="text-xs font-bold text-[#DC2626]">
                Tambah Kontak Erat Sekolah (Otomatis Dievaluasi Aturan Kelayakan TPT)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Nama Lengkap (Siswa / Guru)
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolForm.name}
                    onChange={(e) => setSchoolForm((s) => ({ ...s, name: e.target.value }))}
                    placeholder="Contoh: An. Bima Pratama"
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Usia (Tahun)
                  </label>
                  <input
                    type="number"
                    required
                    min={4}
                    max={80}
                    value={schoolForm.age}
                    onChange={(e) => setSchoolForm((s) => ({ ...s, age: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Kelas / Jabatan
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolForm.className}
                    onChange={(e) => setSchoolForm((s) => ({ ...s, className: e.target.value }))}
                    placeholder="Contoh: Kelas 7B / Wali Kelas 7B"
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Jenis Paparan Kontak Erat di Sekolah
                  </label>
                  <select
                    value={schoolForm.exposureType}
                    onChange={(e) =>
                      setSchoolForm((s) => ({
                        ...s,
                        exposureType: e.target.value as SchoolExposureType,
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs cursor-pointer"
                  >
                    {SCHOOL_EXPOSURE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Faktor Risiko Klinis
                  </label>
                  <select
                    value={schoolForm.riskFactor}
                    onChange={(e) =>
                      setSchoolForm((s) => ({ ...s, riskFactor: e.target.value as RiskFactor }))
                    }
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs cursor-pointer"
                  >
                    <option value="Tidak Ada">Tidak Ada</option>
                    <option value="ODHIV">ODHIV</option>
                    <option value="Diabetes Melitus">Diabetes Melitus</option>
                    <option value="Gizi Buruk">Gizi Buruk</option>
                    <option value="Imunokompromais Lain">Imunokompromais Lain</option>
                  </select>
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Alamat Rumah Lengkap Siswa / Kontak Erat *
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolForm.alamatRumah}
                    onChange={(e) => setSchoolForm((s) => ({ ...s, alamatRumah: e.target.value }))}
                    placeholder="Contoh: Jl. Lapangan Tembak No. 22, RT 04/RW 03, Ciracas"
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#475569] mb-1">
                    Status Wilayah Domisili *
                  </label>
                  <select
                    value={schoolForm.isWilayahCiracas ? 'ciracas' : 'luar'}
                    onChange={(e) =>
                      setSchoolForm((s) => ({
                        ...s,
                        isWilayahCiracas: e.target.value === 'ciracas',
                        rw: e.target.value === 'ciracas' ? s.rw || 'RW 03' : '',
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <option value="ciracas">Masuk Wilayah Kerja Puskesmas Kec. Ciracas</option>
                    <option value="luar">Luar Wilayah Ciracas (Perlu Koordinasi Puskesmas Lain)</option>
                  </select>
                </div>

                {schoolForm.isWilayahCiracas && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#475569] mb-1">
                      Pilih Wilayah RW (Ciracas) *
                    </label>
                    <select
                      value={schoolForm.rw}
                      onChange={(e) =>
                        setSchoolForm((s) => ({ ...s, rw: e.target.value as RwCode }))
                      }
                      className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#0F766E] rounded-xl text-xs font-bold text-[#0F766E] cursor-pointer"
                    >
                      {RW_LIST.map((rw) => (
                        <option key={rw} value={rw}>
                          {rw}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={schoolForm.hasCoughOrSymptoms}
                  onChange={(e) =>
                    setSchoolForm((s) => ({ ...s, hasCoughOrSymptoms: e.target.checked }))
                  }
                  className="accent-[#DC2626] cursor-pointer"
                />
                Kontak memiliki gejala batuk &ge; 2 minggu / curiga TB (aktifkan Hard-Stop TCM)
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  Simpan Kontak Erat Sekolah
                </button>
              </div>
            </form>
          )}

          {schoolContacts.length === 0 ? (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 text-xs text-[#475569]">
              Belum ada daftar kontak erat sekolah yang diinput untuk klaster ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {schoolContacts.map((sc) => {
                const scElig = evaluateTptEligibility({
                  age: sc.age,
                  livesTogether: true,
                  riskFactor: sc.riskFactor,
                  healthConditions: sc.healthConditions || ['Sehat'],
                  schoolExposureType: sc.exposureType,
                });
                const scHasSym = hasActiveTbSymptoms(sc.symptoms);
                const scDiag = getEffectiveDiagnosticResult(sc);
                const scStatus = getEffectiveTptStatus(sc);
                const scBlocked = (scHasSym && scDiag !== 'negative_ruled_out') || sc.excludedActiveTB;
                const scKader = sc.isWilayahCiracas && sc.rw
                  ? KADER_DIRECTORY.find((k) => k.rw === sc.rw)
                  : undefined;
                const linkedEmrRecord = sc.linkedPatientId
                  ? patients.find((pt) => pt.id === sc.linkedPatientId)
                  : undefined;

                return (
                  <div
                    key={sc.id}
                    className={`rounded-xl border-2 p-4 space-y-3 transition-all duration-200 ${
                      scBlocked
                        ? 'bg-[#FEF2F2] border-[#FCA5A5] border-l-8 border-l-[#DC2626]'
                        : scStatus === 'completed'
                        ? 'bg-[#ECFDF5] border-[#6EE7B7] border-l-8 border-l-[#059669]'
                        : scStatus === 'on_tpt'
                        ? 'bg-[#FFFBEB] border-[#FCD34D] border-l-8 border-l-[#D97706]'
                        : 'bg-[#FFFFFF] border-[#E2E8F0] border-l-8 border-l-[#DC2626]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-[#0F172A]">
                          {sc.name}{' '}
                          <span className="text-xs font-normal text-[#475569]">
                            ({sc.age} th • {sc.className})
                          </span>
                        </p>
                        <p className="text-[11px] font-semibold text-[#0F766E] mt-0.5">
                          {sc.exposureType}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getTptOutcomeBadgeClass(
                          scStatus
                        )}`}
                      >
                        {getTptOutcomeLabel(scStatus)}
                      </span>
                    </div>

                    {/* Alamat & Penanda Wilayah Ciracas + PIC Kader RW */}
                    <div className="space-y-2 bg-[#FFFFFF]/80 border border-[#E2E8F0] rounded-xl p-3">
                      {sc.alamatRumah && (
                        <p className="text-[11px] text-[#0F172A]">
                          <strong>Alamat Rumah:</strong> {sc.alamatRumah}
                        </p>
                      )}
                      {sc.isWilayahCiracas && sc.rw ? (
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669] text-[11px] font-bold">
                            Wilayah Puskesmas Ciracas • {sc.rw}
                          </span>
                          {scKader && (
                            <div className="text-[11px] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg px-2.5 py-1.5 text-[#0F172A]">
                              <span className="font-bold text-[#0F766E]">
                                PIC Wilayah: {scKader.shortName} ({scKader.name}) — Kader {sc.rw}
                              </span>
                              <span className="block text-[#475569] font-mono">
                                WA: {scKader.phoneDisplay}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F1F5F9] border border-[#CBD5E1] text-[#475569] text-[11px] font-bold">
                          Luar Wilayah Kerja Ciracas (Perlu Koordinasi Puskesmas Domisili)
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-[#475569]">
                      Evaluasi Kelayakan: <strong className="text-[#0F172A]">{scElig.category}</strong>
                    </p>

                    {scHasSym && (
                      <div className="bg-[#FFFFFF] border border-[#FECACA] rounded-lg p-2.5 space-y-1.5">
                        <p className="text-[11px] font-bold text-[#DC2626]">
                          Bergejala TB — Hasil TCM / Foto Toraks:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              ['pending', 'Menunggu TCM'],
                              ['negative_ruled_out', 'Negatif (Boleh TPT)'],
                              ['positive_active_tb', 'Positif TB (OAT)'],
                            ] as [DiagnosticEvaluationResult, string][]
                          ).map(([val, lbl]) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() =>
                                updateSchoolCloseContact(
                                  patient.id,
                                  sc.id,
                                  () => ({
                                    diagnosticResult: val,
                                    excludedActiveTB: val === 'positive_active_tb',
                                    tptGiven: val === 'positive_active_tb' ? false : sc.tptGiven,
                                    tptStatus:
                                      val === 'positive_active_tb' ? 'failed_active_tb' : sc.tptStatus,
                                  }),
                                  `Status diagnostik ${sc.name} diperbarui.`
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                scDiag === val
                                  ? val === 'negative_ruled_out'
                                    ? 'bg-[#059669] border-[#059669] text-[#FFFFFF]'
                                    : 'bg-[#DC2626] border-[#DC2626] text-[#FFFFFF]'
                                  : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                      <select
                        aria-label={`Status TPT ${sc.name}`}
                        disabled={scBlocked}
                        value={scStatus}
                        onChange={(e) => {
                          const next = e.target.value as TptOutcomeStatus;
                          updateSchoolCloseContact(
                            patient.id,
                            sc.id,
                            () => ({
                              tptStatus: next,
                              tptGiven: next === 'on_tpt' || next === 'completed',
                              tptRegimen:
                                next === 'on_tpt' || next === 'completed'
                                  ? sc.tptRegimen || (sc.age >= 15 ? '3HP' : '3HR')
                                  : sc.tptRegimen,
                              tptStartDate:
                                next === 'on_tpt' || next === 'completed'
                                  ? sc.tptStartDate || getTodayDateStr()
                                  : sc.tptStartDate,
                              tptProgress: next === 'completed' ? 'completed' : 'started',
                            }),
                            `Status TPT kontak sekolah ${sc.name} diperbarui: ${getTptOutcomeLabel(
                              next
                            )}.`
                          );
                        }}
                        className="px-3 py-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] disabled:opacity-50 cursor-pointer"
                      >
                        <option value="not_started">Belum Mulai TPT</option>
                        <option value="on_tpt">Sedang Berjalan (On TPT)</option>
                        <option value="completed">Tuntas TPT (Completed)</option>
                        <option value="ltfu">Putus Berobat / LTFU</option>
                        <option value="stopped_medical">Dihentikan Medis</option>
                      </select>

                      {sc.tptRegimen && (
                        <span className="text-[11px] font-bold text-[#0F766E]">
                          Regimen: {sc.tptRegimen}
                        </span>
                      )}
                    </div>

                    {/* 2 Tombol Aksi Langsung untuk Kontak Wilayah Ciracas */}
                    {sc.isWilayahCiracas && sc.rw && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0]">
                        {linkedEmrRecord && (
                          <button
                            type="button"
                            onClick={() => openPatientDetail(linkedEmrRecord.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-[11px] font-bold cursor-pointer"
                          >
                            Buka Halaman Rekam Medis &amp; Skrining TPT →
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            sendWhatsAppToKaderByRw(sc.rw as RwCode, {
                              schoolName: patient.schoolName || pic?.namaUnit,
                              positiveStudentName:
                                patient.positiveStudentName || patient.name,
                              contactName: sc.name,
                              contactClass: sc.className,
                              contactAddress: sc.alamatRumah,
                              linkedPatientId: sc.linkedPatientId,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#0F766E] bg-[#FFFFFF] hover:bg-[#F0FDFA] text-[#0F766E] text-[11px] font-bold cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Hubungi Kader {sc.rw} (Jemput Bola WA)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
