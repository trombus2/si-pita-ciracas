'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellPlus,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Droplets,
  Eye,
  HeartPulse,
  Home,
  LogOut,
  Pill,
  Plus,
  RefreshCw,
  Scale,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  FAMILY_SYMPTOM_TRIAGE_OPTIONS,
  JEJARING_CONTACTS,
  PUSKESMAS_NAME,
  type FamilySymptomTriageOption,
} from '@/data/mockData';
import type {
  BcgStatus,
  FamilySymptomTriageId,
  IndexPatient,
  JenjangPendidikan,
} from '@/types/tpt';
import {
  downloadMedicationIcs,
  formatDateIndo,
  getCardThemeClasses,
  getDefaultTotalDosesForRegimen,
  getEffectiveTptStatus,
  getPediatricWeightBand,
  getTodayDateStr,
  hasTakenMedicationToday,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';
import { SipitaLogo } from '@/components/ui/SipitaLogo';
import { ResetConfirmModal } from '@/components/ui/ResetConfirmModal';

type FamilyViewStep = 'verify' | 'pmo' | 'symptom';

const FAMILY_POSYANDU_OPTIONS = JEJARING_CONTACTS.filter((c) => c.sumberJejaring === 'Posyandu');
const FAMILY_SEKOLAH_OPTIONS = JEJARING_CONTACTS.filter((c) => c.sumberJejaring === 'Sekolah / UKS');

interface DraftSelfMember {
  id?: string;
  name: string;
  age: string;
  relation: string;
  livesTogether: boolean;
  weightKg: string;
  posyanduId: string;
  namaPosyandu: string;
  statusBcg: BcgStatus;
  sekolahId: string;
  namaSekolah: string;
  jenjangPendidikan: JenjangPendidikan;
  kelas: string;
}

interface FamilyPortalProps {
  onExitToHome?: () => void;
}

export function FamilyPortal({ onExitToHome }: FamilyPortalProps) {
  const {
    currentUser,
    patients,
    logout,
    saveFamilySelfVerification,
    recordFamilyMedicationTaken,
    reportFamilySymptomTriage,
    showToast,
    resetDemoData,
  } = useTpt();

  const patient: IndexPatient | undefined = useMemo(() => {
    if (!currentUser) return undefined;
    if (currentUser.familyPatientId) {
      return patients.find((p) => p.id === currentUser.familyPatientId);
    }
    if (currentUser.familyCode) {
      return patients.find(
        (p) => (p.familyCode || '').toUpperCase() === currentUser.familyCode?.toUpperCase()
      );
    }
    return patients[0];
  }, [currentUser, patients]);

  const [step, setStep] = useState<FamilyViewStep>(() =>
    patient && !patient.householdVerifiedAt ? 'verify' : 'pmo'
  );
  const [stepHistory, setStepHistory] = useState<FamilyViewStep[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<'INDEX_OAT' | string>('INDEX_OAT');
  const [selectedSymptomResult, setSelectedSymptomResult] =
    useState<FamilySymptomTriageOption | null>(null);
  const [symptomNotes, setSymptomNotes] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);

  // Draft untuk Langkah 1: Verifikasi Mandiri Penghuni Rumah
  const [indexWeightDraft, setIndexWeightDraft] = useState<string>(
    patient?.oatTherapy?.weightKg ? String(patient.oatTherapy.weightKg) : '60'
  );
  const [plannedVisitDraft, setPlannedVisitDraft] = useState<string>(
    patient?.plannedVisitDate || ''
  );
  const [draftMembers, setDraftMembers] = useState<DraftSelfMember[]>(() =>
    (patient?.familyMembers || []).map((m) => ({
      id: m.id,
      name: m.name,
      age: String(m.age),
      relation: m.relation,
      livesTogether: m.livesTogether,
      weightKg: m.weightKg ? String(m.weightKg) : '',
      posyanduId: m.posyanduId || (m.namaPosyandu ? 'MANUAL' : 'JC-POS-01'),
      namaPosyandu: m.namaPosyandu || '',
      statusBcg: m.statusBcg || 'tidak_tahu',
      sekolahId: m.sekolahId || (m.namaSekolah ? 'MANUAL' : 'JC-UKS-01'),
      namaSekolah: m.namaSekolah || '',
      jenjangPendidikan: m.jenjangPendidikan || (m.age >= 12 ? 'SMP/MTs' : 'SD/MI'),
      kelas: m.kelas || '',
    }))
  );
  const [newMember, setNewMember] = useState({
    name: '',
    age: '',
    relation: 'Anak',
    weightKg: '',
    posyanduId: 'JC-POS-01',
    namaPosyandu: '',
    statusBcg: 'sudah' as BcgStatus,
    sekolahId: 'JC-UKS-01',
    namaSekolah: '',
    jenjangPendidikan: 'SD/MI' as JenjangPendidikan,
    kelas: '',
  });

  // Switcher Anggota Keluarga (1 Keluarga 1 Aplikasi: OAT Indeks + TPT Anggota)
  const switcherTargets = useMemo(() => {
    if (!patient) return [];
    const list: {
      id: 'INDEX_OAT' | string;
      name: string;
      subtitle: string;
      therapyType: 'OAT' | 'TPT';
      regimen: string;
      phase?: string;
      currentDose: number;
      totalDoses: number;
      remainingStock: number;
      takenToday: boolean;
      adherenceLogs: { id: string; date: string; time: string }[];
      hasCriticalAlert: boolean;
      criticalLabel?: string;
      weightKg?: number;
      needsScreeningOnly?: boolean;
    }[] = [];

    if (patient.oatTherapy) {
      const oat = patient.oatTherapy;
      list.push({
        id: 'INDEX_OAT',
        name: patient.name,
        subtitle: 'Pengobatan TB (OAT)',
        therapyType: 'OAT',
        regimen: oat.regimen,
        phase: oat.phase,
        currentDose: oat.currentDose,
        totalDoses: oat.totalDoses,
        remainingStock: oat.remainingStock,
        takenToday: hasTakenMedicationToday(oat.adherenceLogs),
        adherenceLogs: oat.adherenceLogs || [],
        hasCriticalAlert: Boolean(
          oat.lastSymptomAlert &&
            oat.lastSymptomAlert.severity === 'critical_alert' &&
            !oat.lastSymptomAlert.resolved
        ),
        criticalLabel: oat.lastSymptomAlert?.symptomLabel,
        weightKg: oat.weightKg,
      });
    }

    (patient.familyMembers || [])
      .filter((m) => m.livesTogether && !m.excludedActiveTB)
      .forEach((m) => {
        const effSt = getEffectiveTptStatus(m);
        const total = m.totalDoses || getDefaultTotalDosesForRegimen(m.tptRegimen || '3HP');
        const curr = m.currentDose ?? 0;
        const stock = m.remainingStock ?? Math.max(total - curr, 0);
        list.push({
          id: m.id,
          name: m.name,
          subtitle:
            effSt === 'on_tpt' || effSt === 'completed'
              ? 'Terapi Pencegahan (TPT)'
              : 'Menunggu Skrining TPT',
          therapyType: 'TPT',
          regimen: m.tptRegimen || '3HP',
          currentDose: curr,
          totalDoses: total,
          remainingStock: stock,
          takenToday: hasTakenMedicationToday(m.adherenceLogs),
          adherenceLogs: m.adherenceLogs || [],
          hasCriticalAlert: Boolean(
            m.lastFamilySymptomAlert &&
              m.lastFamilySymptomAlert.severity === 'critical_alert' &&
              !m.lastFamilySymptomAlert.resolved
          ),
          criticalLabel: m.lastFamilySymptomAlert?.symptomLabel,
          weightKg: m.weightKg,
          needsScreeningOnly: effSt === 'not_started',
        });
      });

    return list;
  }, [patient]);

  if (!patient) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-6 max-w-md w-full text-center space-y-4">
          <p className="text-lg font-bold text-[#0F172A]">Data keluarga tidak ditemukan.</p>
          <button
            type="button"
            onClick={() => {
              logout();
              onExitToHome?.();
            }}
            className="w-full py-3 rounded-xl bg-[#0F766E] text-[#FFFFFF] font-bold cursor-pointer"
          >
            Kembali ke Halaman Login
          </button>
        </div>
      </div>
    );
  }

  const navigateStep = (next: FamilyViewStep) => {
    if (next === step) return;
    setStepHistory((prev) => [...prev.slice(-15), step]);
    setStep(next);
    if (next !== 'symptom') {
      setSelectedSymptomResult(null);
      setSymptomNotes('');
    }
  };

  const goBackStep = () => {
    setStepHistory((prev) => {
      if (prev.length === 0) {
        setStep('pmo');
        return prev;
      }
      const last = prev[prev.length - 1];
      setStep(last);
      setSelectedSymptomResult(null);
      return prev.slice(0, -1);
    });
  };

  const activeTarget =
    switcherTargets.find((t) => t.id === selectedTargetId) || switcherTargets[0];

  const handleAddHouseholdMember = () => {
    const ageNum = Number(newMember.age);
    if (!newMember.name.trim() || newMember.age === '' || Number.isNaN(ageNum)) {
      showToast('Isi nama dan umur penghuni rumah terlebih dahulu.', 'warning');
      return;
    }
    setDraftMembers((prev) => [
      ...prev,
      {
        name: newMember.name.trim(),
        age: String(ageNum),
        relation: newMember.relation,
        livesTogether: true,
        weightKg: newMember.weightKg,
        posyanduId: newMember.posyanduId,
        namaPosyandu: newMember.namaPosyandu,
        statusBcg: newMember.statusBcg,
        sekolahId: newMember.sekolahId,
        namaSekolah: newMember.namaSekolah,
        jenjangPendidikan: newMember.jenjangPendidikan,
        kelas: newMember.kelas,
      },
    ]);
    setNewMember({
      name: '',
      age: '',
      relation: 'Anak',
      weightKg: '',
      posyanduId: 'JC-POS-01',
      namaPosyandu: '',
      statusBcg: 'sudah',
      sekolahId: 'JC-UKS-01',
      namaSekolah: '',
      jenjangPendidikan: 'SD/MI',
      kelas: '',
    });
    showToast(`${newMember.name.trim()} ditambahkan ke daftar rumah.`, 'success');
  };

  const handleSaveSelfVerify = (e: React.FormEvent) => {
    e.preventDefault();
    saveFamilySelfVerification(patient.id, {
      indexWeightKg: indexWeightDraft ? Number(indexWeightDraft) : undefined,
      members: draftMembers.map((m) => {
        const ageNum = Number(m.age) || 0;
        return {
          id: m.id,
          name: m.name,
          age: ageNum,
          relation: m.relation,
          livesTogether: m.livesTogether,
          weightKg: m.weightKg ? Number(m.weightKg) : undefined,
          posyanduId: ageNum < 5 ? m.posyanduId : undefined,
          namaPosyandu: ageNum < 5 && m.posyanduId === 'MANUAL' ? m.namaPosyandu : undefined,
          statusBcg: ageNum < 5 ? m.statusBcg : undefined,
          sekolahId: ageNum >= 5 && ageNum <= 18 ? m.sekolahId : undefined,
          namaSekolah:
            ageNum >= 5 && ageNum <= 18 && m.sekolahId === 'MANUAL' ? m.namaSekolah : undefined,
          jenjangPendidikan: ageNum >= 5 && ageNum <= 18 ? m.jenjangPendidikan : undefined,
          kelas: ageNum >= 5 && ageNum <= 18 ? m.kelas : undefined,
        };
      }),
      plannedVisitDate: plannedVisitDraft,
    });
    navigateStep('pmo');
  };

  const handleSelectSymptom = (opt: FamilySymptomTriageOption) => {
    if (!activeTarget) return;
    reportFamilySymptomTriage(patient.id, activeTarget.id, opt.id as FamilySymptomTriageId, symptomNotes);
    setSelectedSymptomResult(opt);
  };

  const activeCardTier = !activeTarget
    ? 'neutral'
    : activeTarget.hasCriticalAlert || activeTarget.remainingStock <= 5
    ? 'red'
    : activeTarget.takenToday
    ? 'green'
    : 'amber';
  const activeCardTheme = getCardThemeClasses(activeCardTier);

  const visibleTriageOptions = FAMILY_SYMPTOM_TRIAGE_OPTIONS.filter(
    (opt) => !opt.oatOnly || activeTarget?.therapyType === 'OAT'
  );

  const todayStr = getTodayDateStr();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-16">
      {/* Header Mobile-First Sederhana */}
      <header className="bg-[#0F766E] text-[#FFFFFF] px-4 py-4 sticky top-0 z-30 border-b border-[#115E59]">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SipitaLogo size="sm" onDarkHeader />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#CCFBF1]">
                SI-PITA CIRACAS • 1 Keluarga 1 Aplikasi
              </p>
              <h1 className="text-base sm:text-lg font-bold truncate">
                Keluarga {patient.name}
              </h1>
              <p className="text-[11px] text-[#CCFBF1]">
                Kode: <strong className="font-mono">{patient.familyCode}</strong> • {patient.rw}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              onExitToHome?.();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] text-[#0F766E] hover:bg-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-5">
        {/* Tombol Kembali Riwayat */}
        {stepHistory.length > 0 && (
          <div>
            <button
              type="button"
              onClick={goBackStep}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border-2 border-[#CBD5E1] hover:border-[#0F766E] text-sm font-bold text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          </div>
        )}

        {/* Navigasi 2 Langkah Besar (Verifikasi Rumah vs Kartu Obat PMO) */}
        <div className="grid grid-cols-2 gap-2 bg-[#FFFFFF] p-2 rounded-2xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => navigateStep('verify')}
            className={`min-h-[50px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 px-2 cursor-pointer transition-colors ${
              step === 'verify'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>1. Data Rumah</span>
            {patient.householdVerifiedAt && <CheckCircle2 className="w-3.5 h-3.5 text-[#6EE7B7]" />}
          </button>
          <button
            type="button"
            onClick={() => navigateStep('pmo')}
            className={`min-h-[50px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 px-2 cursor-pointer transition-colors ${
              step === 'pmo' || step === 'symptom'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
            }`}
          >
            <Pill className="w-4 h-4 shrink-0" />
            <span>2. Minum Obat (OAT &amp; TPT)</span>
          </button>
        </div>

        {/* ============================================================ */}
        {/* LANGKAH 1: VERIFIKASI MANDIRI PENGHUNI RUMAH                 */}
        {/* ============================================================ */}
        {step === 'verify' && (
          <form onSubmit={handleSaveSelfVerify} className="space-y-5">
            <div className="bg-[#F0FDFA] border-2 border-[#99F6E4] rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-[#0F766E]">
                <ClipboardCheck className="w-5 h-5 shrink-0" />
                <h2 className="text-lg font-bold">Langkah 1: Verifikasi Anggota Rumah</h2>
              </div>
              <p className="text-sm text-[#0F172A] leading-relaxed">
                Bantu dokter {PUSKESMAS_NAME} memastikan siapa saja yang tinggal serumah saat ini
                serta berat badannya agar dosis obat tepat.
              </p>
              {patient.householdVerifiedAt && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-[#059669] text-xs font-bold">
                  <UserCheck className="w-3.5 h-3.5" />
                  Terakhir diverifikasi: {formatDateIndo(patient.householdVerifiedAt)}
                </span>
              )}
            </div>

            {/* Berat Badan Pasien Utama */}
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
              <p className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0F766E]" />
                Berat Badan Pasien Utama ({patient.name})
              </p>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={5}
                  max={200}
                  step="0.5"
                  value={indexWeightDraft}
                  onChange={(e) => setIndexWeightDraft(e.target.value)}
                  placeholder="Contoh: 62"
                  className="w-32 min-h-[48px] px-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-base font-bold text-[#0F172A]"
                />
                <span className="text-sm font-semibold text-[#475569]">
                  kg (untuk penyesuaian dosis tablet KDT/FDC OAT)
                </span>
              </div>
            </div>

            {/* Daftar Anggota Serumah */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#475569]">
                Daftar Penghuni Serumah Saat Ini ({draftMembers.length} Orang)
              </h3>
              {draftMembers.map((dm, idx) => (
                <div
                  key={dm.id || idx}
                  className={`rounded-2xl border-2 p-4 space-y-3 transition-all duration-200 ${
                    dm.livesTogether
                      ? 'bg-[#ECFDF5] border-[#6EE7B7] border-l-8 border-l-[#059669]'
                      : 'bg-[#F1F5F9] border-[#CBD5E1] border-l-8 border-l-[#64748B]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-base text-[#0F172A]">
                        {dm.name}{' '}
                        <span className="text-xs font-normal text-[#475569]">
                          ({dm.age} th • {dm.relation})
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftMembers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, livesTogether: !item.livesTogether } : item
                          )
                        )
                      }
                      className={`min-h-[42px] px-3.5 py-1.5 rounded-full text-xs font-bold border-2 cursor-pointer ${
                        dm.livesTogether
                          ? 'bg-[#059669] border-[#059669] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] border-[#64748B] text-[#475569]'
                      }`}
                    >
                      {dm.livesTogether
                        ? '✓ Masih Tinggal Serumah'
                        : '✕ Sudah Pindah / Tidak Serumah'}
                    </button>
                  </div>

                  {dm.livesTogether && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-xs font-bold text-[#0F172A]">
                          Berat Badan Terakhir (kg):
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={200}
                          step="0.1"
                          placeholder="kg"
                          value={dm.weightKg}
                          onChange={(e) =>
                            setDraftMembers((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, weightKg: e.target.value } : item
                              )
                            )
                          }
                          className="w-28 min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]"
                        />
                        <span className="text-xs text-[#475569]">kg</span>
                        {Number(dm.age) < 18 && dm.weightKg && Number(dm.weightKg) > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-[#FFFFFF] border border-[#059669] text-[11px] font-bold text-[#059669]">
                            Pita BB: {getPediatricWeightBand(Number(dm.weightKg))}
                          </span>
                        )}
                      </div>

                      {/* Pertanyaan Kondisional Balita (< 5 tahun) */}
                      {dm.age !== '' && !Number.isNaN(Number(dm.age)) && Number(dm.age) < 5 && (
                        <div className="bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl p-3 space-y-2.5">
                          <p className="text-xs font-bold text-[#059669]">
                            Info Balita (&lt; 5 tahun) untuk Pemantauan Posyandu &amp; BCG:
                          </p>
                          <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                              Terdaftar di Posyandu mana?
                            </label>
                            <select
                              aria-label={`Posyandu untuk ${dm.name}`}
                              value={dm.posyanduId}
                              onChange={(e) =>
                                setDraftMembers((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, posyanduId: e.target.value } : item
                                  )
                                )
                              }
                              className="w-full min-h-[44px] px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                            >
                              {FAMILY_POSYANDU_OPTIONS.map((pos) => (
                                <option key={pos.id} value={pos.id}>
                                  {pos.namaUnit}
                                </option>
                              ))}
                              <option value="MANUAL">Luar Ciracas / Posyandu Lainnya</option>
                            </select>
                            {dm.posyanduId === 'MANUAL' && (
                              <input
                                type="text"
                                placeholder="Ketik nama Posyandu..."
                                value={dm.namaPosyandu}
                                onChange={(e) =>
                                  setDraftMembers((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, namaPosyandu: e.target.value } : item
                                    )
                                  )
                                }
                                className="mt-2 w-full min-h-[42px] px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                              />
                            )}
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                              Sudah imunisasi BCG?
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { val: 'sudah', label: 'Sudah' },
                                  { val: 'belum', label: 'Belum' },
                                  { val: 'tidak_tahu', label: 'Tidak Tahu' },
                                ] as { val: BcgStatus; label: string }[]
                              ).map((opt) => (
                                <button
                                  key={opt.val}
                                  type="button"
                                  onClick={() =>
                                    setDraftMembers((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, statusBcg: opt.val } : item
                                      )
                                    )
                                  }
                                  className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                                    dm.statusBcg === opt.val
                                      ? 'bg-[#0F766E] border-[#0F766E] text-[#FFFFFF]'
                                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Pertanyaan Kondisional Anak / Remaja Sekolah (5–18 tahun) */}
                      {dm.age !== '' &&
                        !Number.isNaN(Number(dm.age)) &&
                        Number(dm.age) >= 5 &&
                        Number(dm.age) <= 18 && (
                          <div className="bg-[#FFFFFF] border border-[#FDE68A] rounded-xl p-3 space-y-2.5">
                            <p className="text-xs font-bold text-[#B45309]">
                              Info Sekolah Anak/Remaja (5–18 tahun):
                            </p>
                            <div>
                              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                Sekolah di mana?
                              </label>
                              <select
                                aria-label={`Sekolah untuk ${dm.name}`}
                                value={dm.sekolahId}
                                onChange={(e) =>
                                  setDraftMembers((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, sekolahId: e.target.value } : item
                                    )
                                  )
                                }
                                className="w-full min-h-[44px] px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                              >
                                {FAMILY_SEKOLAH_OPTIONS.map((sch) => (
                                  <option key={sch.id} value={sch.id}>
                                    {sch.namaUnit}
                                  </option>
                                ))}
                                <option value="MANUAL">Luar Ciracas / Sekolah Lainnya</option>
                              </select>
                              {dm.sekolahId === 'MANUAL' && (
                                <input
                                  type="text"
                                  placeholder="Ketik nama sekolah..."
                                  value={dm.namaSekolah}
                                  onChange={(e) =>
                                    setDraftMembers((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, namaSekolah: e.target.value } : item
                                      )
                                    )
                                  }
                                  className="mt-2 w-full min-h-[42px] px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                                />
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                  Kelas berapa?
                                </label>
                                <input
                                  type="text"
                                  placeholder="Misal: Kelas 4B"
                                  value={dm.kelas}
                                  onChange={(e) =>
                                    setDraftMembers((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, kelas: e.target.value } : item
                                      )
                                    )
                                  }
                                  className="w-full min-h-[42px] px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                                  Jenjang
                                </label>
                                <select
                                  aria-label={`Jenjang untuk ${dm.name}`}
                                  value={dm.jenjangPendidikan}
                                  onChange={(e) =>
                                    setDraftMembers((prev) =>
                                      prev.map((item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              jenjangPendidikan: e.target.value as JenjangPendidikan,
                                            }
                                          : item
                                      )
                                    )
                                  }
                                  className="w-full min-h-[42px] px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                                >
                                  <option value="PAUD/TK">PAUD/TK</option>
                                  <option value="SD/MI">SD/MI</option>
                                  <option value="SMP/MTs">SMP/MTs</option>
                                  <option value="SMA/SMK/MA">SMA/SMK/MA</option>
                                  <option value="Pesantren/Lainnya">Pesantren/Lainnya</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Tambah Penghuni Baru yang Belum Masuk KK */}
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#0F766E]" />
                Ada Penghuni Lain di Rumah yang Belum Masuk Kartu Keluarga?
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Nama lengkap"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  className="col-span-2 min-h-[46px] px-3.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                />
                <input
                  type="number"
                  min={0}
                  max={120}
                  placeholder="Umur (th)"
                  value={newMember.age}
                  onChange={(e) => setNewMember({ ...newMember, age: e.target.value })}
                  className="min-h-[46px] px-3.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                />
                <input
                  type="number"
                  min={2}
                  max={200}
                  step="0.5"
                  placeholder="Berat badan (kg)"
                  value={newMember.weightKg}
                  onChange={(e) => setNewMember({ ...newMember, weightKg: e.target.value })}
                  className="min-h-[46px] px-3.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                />
                <select
                  aria-label="Hubungan penghuni baru"
                  value={newMember.relation}
                  onChange={(e) => setNewMember({ ...newMember, relation: e.target.value })}
                  className="col-span-2 min-h-[46px] px-3.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                >
                  <option value="Anak">Anak</option>
                  <option value="Istri / Suami">Istri / Suami</option>
                  <option value="Orang Tua">Orang Tua</option>
                  <option value="Cucu / Keponakan">Cucu / Keponakan</option>
                  <option value="Saudara / Penghuni Lain">Saudara / Penghuni Lain</option>
                </select>

                {/* Input kondisional penghuni baru usia balita */}
                {newMember.age !== '' &&
                  !Number.isNaN(Number(newMember.age)) &&
                  Number(newMember.age) < 5 && (
                    <div className="col-span-2 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3 space-y-2">
                      <p className="text-xs font-bold text-[#059669]">
                        Pertanyaan Balita (&lt; 5 th): Posyandu &amp; BCG
                      </p>
                      <select
                        aria-label="Posyandu penghuni baru"
                        value={newMember.posyanduId}
                        onChange={(e) => setNewMember({ ...newMember, posyanduId: e.target.value })}
                        className="w-full min-h-[42px] px-3 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-semibold"
                      >
                        {FAMILY_POSYANDU_OPTIONS.map((pos) => (
                          <option key={pos.id} value={pos.id}>
                            {pos.namaUnit}
                          </option>
                        ))}
                        <option value="MANUAL">Luar Ciracas / Posyandu Lainnya</option>
                      </select>
                      {newMember.posyanduId === 'MANUAL' && (
                        <input
                          type="text"
                          placeholder="Nama Posyandu..."
                          value={newMember.namaPosyandu}
                          onChange={(e) =>
                            setNewMember({ ...newMember, namaPosyandu: e.target.value })
                          }
                          className="w-full min-h-[40px] px-3 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs"
                        />
                      )}
                      <select
                        aria-label="Status BCG penghuni baru"
                        value={newMember.statusBcg}
                        onChange={(e) =>
                          setNewMember({ ...newMember, statusBcg: e.target.value as BcgStatus })
                        }
                        className="w-full min-h-[42px] px-3 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-semibold"
                      >
                        <option value="sudah">Sudah Imunisasi BCG</option>
                        <option value="belum">Belum Imunisasi BCG</option>
                        <option value="tidak_tahu">Tidak Tahu Status BCG</option>
                      </select>
                    </div>
                  )}

                {/* Input kondisional penghuni baru usia sekolah */}
                {newMember.age !== '' &&
                  !Number.isNaN(Number(newMember.age)) &&
                  Number(newMember.age) >= 5 &&
                  Number(newMember.age) <= 18 && (
                    <div className="col-span-2 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3 space-y-2">
                      <p className="text-xs font-bold text-[#B45309]">
                        Pertanyaan Anak/Remaja (5–18 th): Sekolah &amp; Kelas
                      </p>
                      <select
                        aria-label="Sekolah penghuni baru"
                        value={newMember.sekolahId}
                        onChange={(e) => setNewMember({ ...newMember, sekolahId: e.target.value })}
                        className="w-full min-h-[42px] px-3 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-semibold"
                      >
                        {FAMILY_SEKOLAH_OPTIONS.map((sch) => (
                          <option key={sch.id} value={sch.id}>
                            {sch.namaUnit}
                          </option>
                        ))}
                        <option value="MANUAL">Luar Ciracas / Sekolah Lainnya</option>
                      </select>
                      {newMember.sekolahId === 'MANUAL' && (
                        <input
                          type="text"
                          placeholder="Nama Sekolah..."
                          value={newMember.namaSekolah}
                          onChange={(e) =>
                            setNewMember({ ...newMember, namaSekolah: e.target.value })
                          }
                          className="w-full min-h-[40px] px-3 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs"
                        />
                      )}
                      <input
                        type="text"
                        placeholder="Kelas berapa? (misal: Kelas 5A)"
                        value={newMember.kelas}
                        onChange={(e) => setNewMember({ ...newMember, kelas: e.target.value })}
                        className="w-full min-h-[40px] px-3 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs"
                      />
                    </div>
                  )}
              </div>
              <button
                type="button"
                onClick={handleAddHouseholdMember}
                className="w-full min-h-[46px] rounded-xl border-2 border-[#0F766E] text-[#0F766E] hover:bg-[#F0FDFA] text-sm font-bold cursor-pointer"
              >
                + Tambahkan Penghuni Rumah
              </button>
            </div>

            {/* Tanggal Rencana Skrining ke Puskesmas */}
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-4 space-y-2">
              <label className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0F766E]" />
                Tanggal Rencana Datang Skrining ke {PUSKESMAS_NAME}:
              </label>
              <p className="text-xs text-[#475569]">
                Untuk anggota keluarga yang belum pernah diperiksa di Puskesmas.
              </p>
              <input
                type="date"
                value={plannedVisitDraft}
                onChange={(e) => setPlannedVisitDraft(e.target.value)}
                className="w-full min-h-[48px] px-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-base font-bold text-[#0F172A]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[58px] rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-base font-bold cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              <span>Simpan Data Rumah &amp; Lanjut ke Kartu Obat</span>
            </button>
          </form>
        )}

        {/* ============================================================ */}
        {/* LANGKAH 2: SATU LAYAR, DUA TOMBOL BESAR (OAT & TPT)          */}
        {/* ============================================================ */}
        {step === 'pmo' && activeTarget && (
          <div className="space-y-5">
            {/* Switcher Anggota Keluarga */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                  Pilih Anggota Keluarga ({switcherTargets.length} Terdaftar):
                </p>
                <button
                  type="button"
                  onClick={() => navigateStep('verify')}
                  className="text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
                >
                  Perbarui Data Anggota Rumah
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {switcherTargets.map((t) => {
                  const isActive = t.id === activeTarget.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTargetId(t.id)}
                      className={`shrink-0 min-h-[56px] px-4 py-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#0F766E] border-[#0F766E] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] border-[#CBD5E1] text-[#0F172A] hover:border-[#0F766E]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{t.name}</span>
                        {t.takenToday && (
                          <CheckCircle2
                            className={`w-4 h-4 ${isActive ? 'text-[#6EE7B7]' : 'text-[#059669]'}`}
                          />
                        )}
                      </div>
                      <span
                        className={`block text-[11px] font-semibold mt-0.5 ${
                          isActive ? 'text-[#CCFBF1]' : 'text-[#475569]'
                        }`}
                      >
                        {t.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kartu Ringkas Penghitung Obat & Stok (Warna Dinamis) */}
            <div className={`rounded-2xl overflow-hidden ${activeCardTheme.cardClass}`}>
              <div
                className={`px-5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold ${activeCardTheme.ribbonClass}`}
              >
                <span>
                  {activeTarget.hasCriticalAlert
                    ? 'PERINGATAN KRITIS — SEGERA KE PUSKESMAS HARI INI'
                    : activeTarget.takenToday
                    ? '✓ SUDAH MINUM OBAT HARI INI'
                    : activeTarget.remainingStock <= 5
                    ? 'STOK OBAT MENIPIS — JADWALKAN AMBIL OBAT'
                    : `BELUM MINUM OBAT HARI INI (${formatDateIndo(todayStr)})`}
                </span>
                <span>{activeTarget.therapyType}</span>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        activeTarget.therapyType === 'OAT'
                          ? 'bg-[#0F766E] text-[#FFFFFF]'
                          : 'bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E]'
                      }`}
                    >
                      {activeTarget.therapyType === 'OAT'
                        ? 'Obat TB Harian (OAT)'
                        : 'Obat Pencegahan (TPT)'}
                    </span>
                    <h2 className="text-xl font-bold text-[#0F172A] mt-2">{activeTarget.name}</h2>
                    <p className="text-sm font-semibold text-[#475569]">
                      Regimen: <strong className="text-[#0F172A]">{activeTarget.regimen}</strong>
                      {activeTarget.phase ? ` • ${activeTarget.phase}` : ''}
                    </p>
                    {activeTarget.weightKg && (
                      <p className="text-xs text-[#475569] mt-0.5">
                        Berat badan tercatat: <strong>{activeTarget.weightKg} kg</strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* Angka Dosis & Sisa Stok */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-3.5">
                    <p className="text-xs font-semibold text-[#475569]">Progres Dosis</p>
                    <p className="text-2xl font-bold text-[#0F172A] mt-1">
                      Ke-{activeTarget.currentDose}{' '}
                      <span className="text-sm font-medium text-[#475569]">
                        / {activeTarget.totalDoses}
                      </span>
                    </p>
                    <div className="w-full bg-[#E2E8F0] rounded-full h-2 mt-2 overflow-hidden">
                      <div
                        className="bg-[#0F766E] h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            Math.round((activeTarget.currentDose / Math.max(activeTarget.totalDoses, 1)) * 100),
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div
                    className={`rounded-xl p-3.5 border ${
                      activeTarget.remainingStock <= 5
                        ? 'bg-[#FEF2F2] border-[#FCA5A5]'
                        : 'bg-[#FFFFFF] border-[#E2E8F0]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#475569]">Sisa Obat di Rumah</p>
                    <p
                      className={`text-2xl font-bold mt-1 ${
                        activeTarget.remainingStock <= 5 ? 'text-[#DC2626]' : 'text-[#059669]'
                      }`}
                    >
                      {activeTarget.remainingStock}{' '}
                      <span className="text-sm font-medium">dosis/butir</span>
                    </p>
                    <p className="text-[11px] font-semibold mt-1 text-[#475569]">
                      {activeTarget.remainingStock <= 5
                        ? 'Segera ambil obat gratis'
                        : 'Stok masih cukup'}
                    </p>
                  </div>
                </div>

                {/* Peringatan Stok Menipis <= 5 */}
                {activeTarget.remainingStock <= 5 && (
                  <div className="bg-[#DC2626] text-[#FFFFFF] rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm font-bold">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>
                      Stok Obat Menipis ({activeTarget.remainingStock} dosis tersisa) — Jadwalkan
                      Ambil Obat ke {PUSKESMAS_NAME} agar obat tidak terputus!
                    </span>
                  </div>
                )}

                {/* Alert Kritis Aktif */}
                {activeTarget.hasCriticalAlert && (
                  <div className="bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3.5 text-xs sm:text-sm font-bold text-[#DC2626]">
                    ⚠️ Keluhan Bahaya Terlaporkan ({activeTarget.criticalLabel}): Hentikan obat
                    sementara dan segera periksa ke dokter {PUSKESMAS_NAME} hari ini!
                  </div>
                )}

                {/* Tombol Pengingat Kalender .ics */}
                <button
                  type="button"
                  onClick={() => {
                    downloadMedicationIcs({
                      name: activeTarget.name,
                      therapyType: activeTarget.therapyType,
                      regimen: activeTarget.regimen,
                      remainingStock: activeTarget.remainingStock,
                    });
                    showToast(
                      'File jadwal alarm (.ics) berhasil diunduh! Buka file untuk menyimpan ke Kalender HP.',
                      'success'
                    );
                  }}
                  className="w-full min-h-[48px] rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#0F766E] text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BellPlus className="w-4 h-4 text-[#0F766E]" />
                  <span>Pasang Pengingat di Alarm / Kalender HP (.ics)</span>
                </button>
              </div>
            </div>

            {/* ======================================================= */}
            {/* DUA TOMBOL RAKSASA PMO                                  */}
            {/* ======================================================= */}
            <div className="space-y-3">
              {/* TOMBOL HIJAU RAKSASA (>= 64px) */}
              <button
                type="button"
                disabled={activeTarget.takenToday || activeTarget.needsScreeningOnly}
                onClick={() => recordFamilyMedicationTaken(patient.id, activeTarget.id)}
                className={`w-full min-h-[68px] rounded-2xl px-6 py-4 text-lg sm:text-xl font-bold flex items-center justify-center gap-3 transition-all cursor-pointer ${
                  activeTarget.takenToday
                    ? 'bg-[#059669] text-[#FFFFFF] opacity-95 cursor-default'
                    : activeTarget.needsScreeningOnly
                    ? 'bg-[#CBD5E1] text-[#475569] cursor-not-allowed'
                    : 'bg-[#059669] hover:bg-[#047857] text-[#FFFFFF]'
                }`}
              >
                <CheckCircle2 className="w-7 h-7 shrink-0" />
                <span>
                  {activeTarget.takenToday
                    ? '✓ SUDAH MINUM OBAT HARI INI'
                    : activeTarget.needsScreeningOnly
                    ? 'MENUNGGU SKRINING DOKTER PUSKESMAS'
                    : 'SUDAH MINUM OBAT HARI INI'}
                </span>
              </button>

              {/* TOMBOL KUNING RAKSASA (>= 56px) */}
              <button
                type="button"
                onClick={() => navigateStep('symptom')}
                className="w-full min-h-[60px] rounded-2xl px-6 py-3.5 bg-[#FFFBEB] hover:bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] text-base sm:text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <HeartPulse className="w-6 h-6 text-[#D97706] shrink-0" />
                <span>LAPOR KELUHAN / EFEK OBAT</span>
              </button>
            </div>

            {/* Riwayat Log Minum Obat Terbaru */}
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#475569] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0F766E]" />
                Catatan Minum Obat Terakhir ({activeTarget.name})
              </p>
              {activeTarget.adherenceLogs.length === 0 ? (
                <p className="text-sm text-[#475569]">
                  Belum ada catatan minum obat digital. Tekan tombol hijau di atas setelah minum
                  obat.
                </p>
              ) : (
                <ul className="space-y-2">
                  {activeTarget.adherenceLogs.slice(0, 5).map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between text-sm bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl px-3.5 py-2"
                    >
                      <span className="font-bold text-[#059669]">✓ Sudah Minum Obat</span>
                      <span className="text-xs font-mono text-[#0F172A]">
                        {formatDateIndo(log.date)} • pukul {log.time}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* LAYAR TRIAGE KELUHAN / EFEK OBAT BERGAMBAR BAHASA AWAM       */}
        {/* ============================================================ */}
        {step === 'symptom' && activeTarget && (
          <div className="space-y-4">
            <div className="bg-[#FFFBEB] border-2 border-[#FCD34D] rounded-2xl p-5 space-y-1.5">
              <h2 className="text-lg font-bold text-[#92400E] flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-[#D97706]" />
                Lapor Keluhan / Efek Obat — {activeTarget.name}
              </h2>
              <p className="text-sm text-[#0F172A]">
                Pilih keluhan yang sedang dirasakan. Sistem langsung memberi petunjuk aman dan
                menghubungkan ke dokter {PUSKESMAS_NAME}.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] mb-1">
                Catatan Tambahan (Opsional):
              </label>
              <input
                type="text"
                value={symptomNotes}
                onChange={(e) => setSymptomNotes(e.target.value)}
                placeholder="Contoh: Muncul sejak tadi pagi setelah sarapan..."
                className="w-full min-h-[46px] px-4 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm"
              />
            </div>

            <div className="space-y-3">
              {visibleTriageOptions.map((opt) => {
                const isCritical = opt.severity === 'critical_alert';
                const isNormal = opt.severity === 'normal_education';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectSymptom(opt)}
                    className={`w-full text-left p-4 rounded-2xl border-2 flex items-start gap-3.5 transition-all cursor-pointer ${
                      isCritical
                        ? 'bg-[#FEF2F2] border-[#FCA5A5] hover:border-[#DC2626]'
                        : isNormal
                        ? 'bg-[#ECFDF5] border-[#6EE7B7] hover:border-[#059669]'
                        : 'bg-[#FFFBEB] border-[#FCD34D] hover:border-[#D97706]'
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isCritical
                          ? 'bg-[#DC2626] text-[#FFFFFF]'
                          : isNormal
                          ? 'bg-[#059669] text-[#FFFFFF]'
                          : 'bg-[#D97706] text-[#FFFFFF]'
                      }`}
                    >
                      {opt.id === 'red_urine' ? (
                        <Droplets className="w-5 h-5" />
                      ) : opt.id === 'blurred_vision_ethambutol' ? (
                        <Eye className="w-5 h-5" />
                      ) : isCritical ? (
                        <ShieldAlert className="w-5 h-5" />
                      ) : (
                        <Sparkles className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-base text-[#0F172A]">{opt.title}</p>
                      <p className="text-xs text-[#475569] mt-0.5">{opt.shortDesc}</p>
                      {opt.oatOnly && (
                        <span className="inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DC2626] text-[#FFFFFF]">
                          Khusus Pasien OAT (Etambutol)
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Hasil Triage Klinis Otomatis */}
            {selectedSymptomResult && (
              <div
                className={`rounded-2xl border-2 p-5 space-y-2 ${
                  selectedSymptomResult.severity === 'critical_alert'
                    ? 'bg-[#FEF2F2] border-[#DC2626]'
                    : selectedSymptomResult.severity === 'normal_education'
                    ? 'bg-[#ECFDF5] border-[#059669]'
                    : 'bg-[#FFFBEB] border-[#D97706]'
                }`}
              >
                <p
                  className={`text-base font-bold ${
                    selectedSymptomResult.severity === 'critical_alert'
                      ? 'text-[#DC2626]'
                      : selectedSymptomResult.severity === 'normal_education'
                      ? 'text-[#059669]'
                      : 'text-[#92400E]'
                  }`}
                >
                  {selectedSymptomResult.guidanceTitle}
                </p>
                <p className="text-sm text-[#0F172A] leading-relaxed">
                  {selectedSymptomResult.guidanceMessage}
                </p>
                <button
                  type="button"
                  onClick={() => navigateStep('pmo')}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-[#0F766E] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  Kembali ke Kartu Obat
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-[#475569]">
          <span>SI-PITA CIRACAS • {PUSKESMAS_NAME}</span>
          <span>•</span>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </main>

      <ResetConfirmModal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={resetDemoData}
      />
    </div>
  );
}
