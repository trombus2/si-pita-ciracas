import {
  JEJARING_CONTACTS,
  JEJARING_LIST,
  KADER_DIRECTORY,
  PUSKESMAS_NAME,
  RW_LIST,
  TB_RO_REGIMEN_OPTIONS,
  TPT_BARRIER_REASONS,
} from '@/data/mockData';
import type {
  CanStartTptResult,
  CardVisualTier,
  DashboardAnalytics,
  DiagnosticEvaluationResult,
  EvaluatedFamilyMember,
  FamilyMember,
  HospitalReferral,
  IndexPatient,
  JejaringContact,
  KaderInfo,
  NextControlInfo,
  PatientTptStatus,
  RefusalByJejaringStat,
  RefusalByRwStat,
  RegimenRecommendation,
  ReturnedReferralNotification,
  RwCode,
  RwStat,
  SchoolClusterNotification,
  SchoolExposureType,
  SideEffectReportItem,
  SumberJejaring,
  SymptomChecklist,
  TptEligibilityResult,
  TptOutcomeStatus,
  UserAccount,
} from '@/types/tpt';
import { formatDateIndo, getRelativeDateStr, getTodayDateStr, parseLocalDate } from '@/utils/date';

export { formatDateIndo, getRelativeDateStr, getTodayDateStr, parseLocalDate };

export function getJejaringBadgeClass(sumber: SumberJejaring | string): string {
  switch (sumber) {
    case 'Posyandu':
      return 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]';
    case 'Sekolah / UKS':
      return 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]';
    case 'Puskesmas Pembantu (Pustu)':
      return 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]';
    case 'Klinik Pratama / DPM':
      return 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]';
    default:
      return 'bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1]';
  }
}

export function getTptOutcomeLabel(status: TptOutcomeStatus): string {
  switch (status) {
    case 'on_tpt':
      return 'Sedang Berjalan (On TPT)';
    case 'completed':
      return 'Tuntas TPT (Treatment Completed)';
    case 'ltfu':
      return 'Putus Berobat / LTFU';
    case 'failed_active_tb':
      return 'Gagal TPT (TB Aktif / OAT)';
    case 'stopped_medical':
      return 'Dihentikan Medis (Efek Samping / KI)';
    default:
      return 'Belum Mendapat TPT';
  }
}

export function getTptOutcomeBadgeClass(status: TptOutcomeStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]';
    case 'on_tpt':
      return 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]';
    case 'ltfu':
      return 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]';
    case 'failed_active_tb':
      return 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]';
    case 'stopped_medical':
      return 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]';
    default:
      return 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]';
  }
}

export function getEffectiveTptStatus(
  member: Pick<FamilyMember, 'tptGiven' | 'tptStatus' | 'tptProgress' | 'excludedActiveTB' | 'diagnosticResult'>
): TptOutcomeStatus {
  if (member.tptStatus && member.tptStatus !== 'not_started') {
    return member.tptStatus;
  }
  if (member.excludedActiveTB || member.diagnosticResult === 'positive_active_tb') {
    return 'failed_active_tb';
  }
  if (member.tptGiven) {
    return member.tptProgress === 'completed' ? 'completed' : 'on_tpt';
  }
  return 'not_started';
}

export function getReferralDisplayHospital(referral?: HospitalReferral): string {
  if (!referral) return '';
  if (referral.hospitalName === 'RS Tipe C/B Lainnya' && referral.customHospitalName?.trim()) {
    return referral.customHospitalName.trim();
  }
  return referral.hospitalName;
}

export function getPatientJejaringContact(
  patient: Pick<IndexPatient, 'sumberJejaring' | 'jejaringContactId'>
): JejaringContact {
  if (patient.jejaringContactId) {
    const exact = JEJARING_CONTACTS.find((c) => c.id === patient.jejaringContactId);
    if (exact) return exact;
  }
  const bySource = JEJARING_CONTACTS.find(
    (c) => c.sumberJejaring === (patient.sumberJejaring || 'Puskesmas Induk')
  );
  return bySource || JEJARING_CONTACTS[0];
}

export function isTbRoCase(geneXpertResult?: string): boolean {
  return Boolean(geneXpertResult && geneXpertResult.includes('Resisten'));
}

export function hasActiveTbSymptoms(symptoms?: SymptomChecklist): boolean {
  if (!symptoms) return false;
  return Boolean(
    symptoms.cough2Weeks || symptoms.fever || symptoms.weightLoss || symptoms.nightSweats
  );
}

/**
 * Mengembalikan status hasil evaluasi diagnostik TB aktif untuk anggota bergejala.
 */
export function getEffectiveDiagnosticResult(
  member: Pick<FamilyMember, 'excludedActiveTB' | 'diagnosticResult'>
): DiagnosticEvaluationResult {
  if (member.excludedActiveTB || member.diagnosticResult === 'positive_active_tb') {
    return 'positive_active_tb';
  }
  if (member.diagnosticResult === 'negative_ruled_out') {
    return 'negative_ruled_out';
  }
  return 'pending';
}

export function isMemberExcludedActiveTb(
  member: Pick<FamilyMember, 'excludedActiveTB' | 'diagnosticResult' | 'tptStatus'>
): boolean {
  return (
    getEffectiveDiagnosticResult(member) === 'positive_active_tb' ||
    member.tptStatus === 'failed_active_tb'
  );
}

/**
 * Fungsi tunggal evaluasi indikasi & kontraindikasi TPT sesuai Pedoman Kemenkes RI & WHO.
 * Mendukung kontak serumah (<= 3 bulan) maupun kontak erat lingkungan sekolah (paparan ruang tertutup).
 */
export function evaluateTptEligibility(
  member: Pick<
    FamilyMember,
    'age' | 'riskFactor' | 'healthConditions' | 'livesTogether' | 'livedTogetherLast3Months'
  > & { schoolExposureType?: SchoolExposureType }
): TptEligibilityResult {
  const age = Number(member.age);
  const conditions = member.healthConditions || [];
  const hasHIV = member.riskFactor === 'ODHIV' || conditions.includes('HIV');
  const hasImmuno =
    member.riskFactor === 'Imunokompromais' ||
    conditions.includes('Sakit Gula (DM)') ||
    conditions.includes('Cuci Darah');
  const hasLiverContra = conditions.includes('Gangguan Liver / Kuning');
  const hasSuspectTB = conditions.includes('Batuk Lama >=2 Minggu');
  const isPregnant = conditions.includes('Hamil / Menyusui');

  const alerts: string[] = [];
  if (hasLiverContra) alerts.push('Kontraindikasi/Perlu Evaluasi Dokter: Gangguan Liver');
  if (hasSuspectTB) alerts.push('Curiga TB Aktif (Batuk ≥2 mgg) — Skrining TCM dulu');
  if (isPregnant) alerts.push('Hamil/Menyusui — Pilih Regimen Aman (6H/3HR)');

  const extraNotes: string[] = [];
  if (member.riskFactor && member.riskFactor !== 'Tidak Ada') {
    extraNotes.push(member.riskFactor);
  }
  conditions
    .filter((c) => c !== 'Sehat')
    .forEach((c) => {
      if (!extraNotes.includes(c)) extraNotes.push(c);
    });
  const extraStr = extraNotes.length > 0 ? ` + ${extraNotes.join(', ')}` : '';

  // Kontak Erat Lingkungan Sekolah (Kemenkes RI & WHO)
  if (member.schoolExposureType) {
    const isIntensive =
      member.schoolExposureType.includes('Sebangku') ||
      member.schoolExposureType.includes('8 jam');
    return {
      eligible: true,
      excludedNotLivingTogether: false,
      priority: isIntensive || hasHIV || hasImmuno ? 2 : 3,
      category: isIntensive || hasHIV || hasImmuno ? 'Prioritas Tinggi' : 'Perluasan Sasaran',
      label: `Kontak Erat Sekolah: ${member.schoolExposureType}${extraStr}`,
      badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
      alerts,
    };
  }

  const isCurrentHousehold = Boolean(member.livesTogether);
  const isRecentHousehold = !isCurrentHousehold && Boolean(member.livedTogetherLast3Months);
  const isHouseholdContact = isCurrentHousehold || isRecentHousehold;
  const recentSuffix = isRecentHousehold ? ' (Kontak Serumah < 3 Bulan)' : '';

  // 1. Tidak tinggal serumah > 3 bulan DAN bukan ODHIV/Imunokompromais -> Dikecualikan
  if (!isHouseholdContact && !hasHIV && !hasImmuno) {
    return {
      eligible: false,
      excludedNotLivingTogether: true,
      priority: 5,
      category: 'Dikecualikan',
      label: 'Dikecualikan / Bukan Sasaran TPT',
      badgeClass: 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]',
      alerts,
    };
  }

  // 2. Prioritas Utama: Balita (< 5 tahun) yang tinggal serumah / baru pindah < 3 bulan
  if (isHouseholdContact && age < 5) {
    return {
      eligible: true,
      excludedNotLivingTogether: false,
      priority: 1,
      category: 'Prioritas Utama',
      label: `Balita Kontak Serumah${recentSuffix}${extraStr}`,
      badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
      alerts,
    };
  }

  // 3. Prioritas Tinggi: ODHIV atau Imunokompromais
  if (hasHIV || hasImmuno) {
    const riskName = hasHIV ? 'ODHIV' : 'Imunokompromais / DM / Dialisis';
    return {
      eligible: true,
      excludedNotLivingTogether: false,
      priority: 2,
      category: 'Prioritas Tinggi',
      label: isHouseholdContact
        ? `Kontak Serumah${recentSuffix} + ${riskName}`
        : `Faktor Risiko Mandiri (${riskName})`,
      badgeClass: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
      alerts,
    };
  }

  // 4. Perluasan Sasaran Kemenkes: Kontak serumah usia 5–14 tahun
  if (isHouseholdContact && age >= 5 && age <= 14) {
    return {
      eligible: true,
      excludedNotLivingTogether: false,
      priority: 3,
      category: 'Perluasan Sasaran',
      label: isRecentHousehold
        ? `Kontak Serumah < 3 Bulan (5–14 thn)${extraStr}`
        : `Anak/Remaja Kontak Serumah (5–14 thn)${extraStr}`,
      badgeClass: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
      alerts,
    };
  }

  // 5. Perluasan Sasaran Kemenkes: Kontak serumah usia >= 15 tahun
  return {
    eligible: true,
    excludedNotLivingTogether: false,
    priority: 4,
    category: 'Perluasan Sasaran',
    label: isRecentHousehold
      ? `Kontak Serumah < 3 Bulan (≥15 thn)${extraStr}`
      : `Dewasa Kontak Serumah (≥15 thn)${extraStr}`,
    badgeClass: 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
    alerts,
  };
}

/**
 * Hard-stop keselamatan klinis 3-status + Rujukan RS.
 */
export function canStartTpt(member: FamilyMember): CanStartTptResult {
  const ev = evaluateTptEligibility(member);
  if (!ev.eligible) {
    return {
      allowed: false,
      blockType: 'not_eligible',
      reason: 'Anggota keluarga bukan sasaran TPT (tidak tinggal serumah > 3 bulan).',
    };
  }

  if (member.referral?.status === 'referred') {
    return {
      allowed: false,
      blockType: 'referred_hospital',
      reason: `Sedang dirujuk ke ${getReferralDisplayHospital(
        member.referral
      )} — catat Rujuk Balik RS (Stabil) untuk membuka tatalaksana di Puskesmas.`,
    };
  }

  const diag = getEffectiveDiagnosticResult(member);
  if (diag === 'positive_active_tb') {
    return {
      allowed: false,
      blockType: 'active_tb_oat',
      reason: 'Dieksklusi: Masuk Pengobatan OAT (Terkonfirmasi TB Aktif).',
    };
  }

  if (hasActiveTbSymptoms(member.symptoms) && diag !== 'negative_ruled_out') {
    return {
      allowed: false,
      blockType: 'pending_diagnostic',
      reason:
        'HARD-STOP KLINIS: Ditemukan gejala suspek TB! Menunggu hasil pemeriksaan TCM/Foto Toraks atau pilih "Hasil Negatif / TB Aktif Disingkirkan" bila sudah terbukti negatif.',
    };
  }

  return { allowed: true, reason: null };
}

/**
 * Mengevaluasi status keseluruhan TPT & Warning untuk satu Kasus Indeks TB.
 */
export function evaluatePatientTPTStatus(patient: IndexPatient): PatientTptStatus {
  const isTBConfirmed = Boolean(
    patient.geneXpertResult && patient.geneXpertResult.startsWith('MTB Detected')
  );

  if (!isTBConfirmed) {
    return {
      isTBConfirmed: false,
      warningActive: false,
      severity: 'none',
      hasTargets: false,
      eligibleMembers: [],
      excludedNonTargetMembers: [],
      completedMembers: [],
      onTptMembers: [],
      tuntasMembers: [],
      ltfuMembers: [],
      failedMembers: [],
      stoppedMedicalMembers: [],
      excludedMembers: [],
      pendingMembers: [],
      statusLabel: 'Bukan Kasus TB',
    };
  }

  const evaluated: EvaluatedFamilyMember[] = (patient.familyMembers || []).map((m) => ({
    ...m,
    eval: evaluateTptEligibility(m),
  }));

  const eligibleMembers = evaluated.filter((m) => m.eval.eligible);
  const excludedNonTargetMembers = evaluated.filter((m) => !m.eval.eligible);

  const onTptMembers = eligibleMembers.filter(
    (m) => getEffectiveTptStatus(m) === 'on_tpt'
  );
  const tuntasMembers = eligibleMembers.filter(
    (m) => getEffectiveTptStatus(m) === 'completed'
  );
  const ltfuMembers = eligibleMembers.filter(
    (m) => getEffectiveTptStatus(m) === 'ltfu'
  );
  const failedMembers = eligibleMembers.filter((m) => isMemberExcludedActiveTb(m));
  const stoppedMedicalMembers = eligibleMembers.filter(
    (m) => getEffectiveTptStatus(m) === 'stopped_medical'
  );

  // Anggota yang tercakup TPT (Sedang Berjalan atau Tuntas)
  const completedMembers = [...onTptMembers, ...tuntasMembers];
  // Eksklusi dari denominator karena terkonfirmasi TB aktif (OAT)
  const excludedMembers = failedMembers;
  // Masih butuh intervensi / belum terlindungi TPT (belum mulai, LTFU, atau dihentikan medis)
  const pendingMembers = eligibleMembers.filter((m) => {
    const st = getEffectiveTptStatus(m);
    return st === 'not_started' || st === 'ltfu' || st === 'stopped_medical';
  });

  const schoolPendingCount = (patient.schoolCloseContacts || []).filter((sc) => {
    const st = sc.tptStatus || (sc.tptGiven ? 'on_tpt' : 'not_started');
    return st === 'not_started' || st === 'ltfu' || st === 'stopped_medical';
  }).length;

  if ((patient.familyMembers || []).length === 0) {
    return {
      isTBConfirmed: true,
      warningActive: true,
      severity: 'critical',
      hasTargets: null,
      eligibleMembers,
      excludedNonTargetMembers,
      completedMembers,
      onTptMembers,
      tuntasMembers,
      ltfuMembers,
      failedMembers,
      stoppedMedicalMembers,
      excludedMembers,
      pendingMembers,
      statusLabel: 'Belum Ada Data Kontak',
    };
  }

  if (eligibleMembers.length === 0 && schoolPendingCount === 0) {
    return {
      isTBConfirmed: true,
      warningActive: false,
      severity: 'safe',
      hasTargets: false,
      eligibleMembers,
      excludedNonTargetMembers,
      completedMembers,
      onTptMembers,
      tuntasMembers,
      ltfuMembers,
      failedMembers,
      stoppedMedicalMembers,
      excludedMembers,
      pendingMembers,
      statusLabel: 'TPT Keluarga Terpenuhi / Tidak Ada Sasaran Tersisa ✓',
    };
  }

  if (pendingMembers.length > 0 || schoolPendingCount > 0) {
    return {
      isTBConfirmed: true,
      warningActive: true,
      severity: patient.educated ? 'warning' : 'critical',
      hasTargets: true,
      eligibleMembers,
      excludedNonTargetMembers,
      completedMembers,
      onTptMembers,
      tuntasMembers,
      ltfuMembers,
      failedMembers,
      stoppedMedicalMembers,
      excludedMembers,
      pendingMembers,
      statusLabel:
        pendingMembers.length > 0
          ? `Belum TPT (${pendingMembers.length}/${eligibleMembers.length})`
          : `Klaster Sekolah (${schoolPendingCount} kontak belum TPT)`,
    };
  }

  return {
    isTBConfirmed: true,
    warningActive: false,
    severity: 'safe',
    hasTargets: true,
    eligibleMembers,
    excludedNonTargetMembers,
    completedMembers,
    onTptMembers,
    tuntasMembers,
    ltfuMembers,
    failedMembers,
    stoppedMedicalMembers,
    excludedMembers,
    pendingMembers,
    statusLabel: 'TPT Keluarga Terpenuhi ✓',
  };
}

/**
 * Rekomendasi Regimen TPT Cepat sesuai usia, komorbid, kehamilan, liver, dan status resistensi.
 */
export function getRegimenRecommendation(
  member: Pick<FamilyMember, 'age' | 'riskFactor' | 'healthConditions'>,
  indexGeneXpert?: string
): RegimenRecommendation {
  const age = Number(member.age);
  const conds = member.healthConditions || [];

  if (isTbRoCase(indexGeneXpert)) {
    return {
      recommended: TB_RO_REGIMEN_OPTIONS[0],
      summary:
        'Kasus Indeks TB RO: DILARANG menggunakan 3HP/3HR/6H. Evaluasi TPT Levofloksasin harian 6 bulan (6Lfx) atau rujuk konsultasi Dokter Spesialis Paru / Faskes TB RO.',
    };
  }
  if (conds.includes('Gangguan Liver / Kuning')) {
    return {
      recommended: '6H',
      summary:
        'PERHATIAN KONTRAINDIKASI: Terdeteksi riwayat Gangguan Liver/Penyakit Kuning di lapangan. Wajib evaluasi fungsi hati oleh dokter sebelum memulai TPT.',
    };
  }
  if (conds.includes('Hamil / Menyusui')) {
    return {
      recommended: '6H',
      summary:
        'Kondisi Hamil/Menyusui: Hindari 3HP pada kehamilan. Pilihan aman adalah 6H (+ Vitamin B6) atau 3HR sesuai pertimbangan dokter.',
    };
  }
  if (age < 2) {
    return {
      recommended: '3HR',
      summary:
        'Usia < 2 tahun: Direkomendasikan 3HR (INH + Rifampisin harian 3 bln) atau 6H (INH harian 6 bln). 3HP belum untuk <2 thn.',
    };
  }
  if (member.riskFactor === 'ODHIV' || conds.includes('HIV')) {
    return {
      recommended: '3HP',
      summary:
        'ODHIV ≥ 2 tahun: Pilihan utama 3HP (1x/minggu selama 3 bln; cek interaksi ARV) atau 6H harian.',
    };
  }
  return {
    recommended: '3HP',
    summary:
      'Usia ≥ 2 tahun: Pilihan utama 3HP (1x/minggu, 12 dosis) untuk kepatuhan tinggi, atau alternatif 3HR / 6H.',
  };
}

export function getSafeRegimen(
  member: Pick<FamilyMember, 'age' | 'riskFactor' | 'healthConditions' | 'tptRegimen'>,
  indexGeneXpert?: string
): string {
  const isRO = isTbRoCase(indexGeneXpert);
  if (isRO) {
    return TB_RO_REGIMEN_OPTIONS.includes(member.tptRegimen as (typeof TB_RO_REGIMEN_OPTIONS)[number])
      ? member.tptRegimen
      : TB_RO_REGIMEN_OPTIONS[0];
  }
  const rec = getRegimenRecommendation(member, indexGeneXpert);
  return member.tptRegimen || rec.recommended;
}

export function getNextControlInfo(startDateStr: string): NextControlInfo | null {
  if (!startDateStr) return null;
  const start = parseLocalDate(startDateStr);
  if (!start) return null;
  const next = new Date(start);
  next.setDate(next.getDate() + 30);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const formatted = next.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (diffDays < 0) {
    return {
      dateText: formatted,
      statusText: `Lewat ${Math.abs(diffDays)} hari`,
      badgeClass: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
    };
  }
  if (diffDays <= 7) {
    return {
      dateText: formatted,
      statusText: `${diffDays} hari lagi`,
      badgeClass: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
    };
  }
  return {
    dateText: formatted,
    statusText: 'Terjadwal',
    badgeClass: 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]',
  };
}

/**
 * Mengecek apakah jadwal rencana datang pasien sudah terlewat (No-Show)
 */
export function isVisitNoShow(patient: IndexPatient): boolean {
  if (!patient || !patient.plannedVisitDate) return false;
  const st = evaluatePatientTPTStatus(patient);
  if (!st.warningActive) return false;
  const hasPendingNotArrived = st.pendingMembers.some(
    (m) => !m.arrivedAtPuskesmas && !m.tptGiven
  );
  if (!hasPendingNotArrived && st.pendingMembers.length > 0) return false;
  const todayStr = getTodayDateStr();
  return patient.plannedVisitDate < todayStr;
}

export function isSchoolClusterActive(patient: IndexPatient): boolean {
  if (patient.schoolClusterActive) return true;
  if (patient.sumberJejaring === 'Sekolah / UKS') {
    return (patient.familyMembers || []).some(
      (m) => getEffectiveDiagnosticResult(m) === 'positive_active_tb'
    );
  }
  return false;
}

export interface CardThemeClasses {
  tier: CardVisualTier;
  cardClass: string;
  headerClass: string;
  ribbonClass: string;
  badgeClass: string;
}

export function getCardThemeClasses(tier: CardVisualTier): CardThemeClasses {
  switch (tier) {
    case 'red':
      return {
        tier,
        cardClass:
          'bg-[#FEF2F2] border-2 border-[#FCA5A5] border-l-8 border-l-[#DC2626] transition-all duration-200',
        headerClass: 'bg-[#FEF2F2] border-b border-[#FCA5A5]',
        ribbonClass: 'bg-[#DC2626] text-[#FFFFFF]',
        badgeClass: 'bg-[#FFFFFF] text-[#DC2626] border border-[#FCA5A5]',
      };
    case 'amber':
      return {
        tier,
        cardClass:
          'bg-[#FFFBEB] border-2 border-[#FCD34D] border-l-8 border-l-[#D97706] transition-all duration-200',
        headerClass: 'bg-[#FFFBEB] border-b border-[#FCD34D]',
        ribbonClass: 'bg-[#D97706] text-[#FFFFFF]',
        badgeClass: 'bg-[#FFFFFF] text-[#92400E] border border-[#FCD34D]',
      };
    case 'green':
      return {
        tier,
        cardClass:
          'bg-[#ECFDF5] border-2 border-[#6EE7B7] border-l-8 border-l-[#059669] transition-all duration-200',
        headerClass: 'bg-[#ECFDF5] border-b border-[#6EE7B7]',
        ribbonClass: 'bg-[#059669] text-[#FFFFFF]',
        badgeClass: 'bg-[#FFFFFF] text-[#059669] border border-[#6EE7B7]',
      };
    default:
      return {
        tier: 'neutral',
        cardClass:
          'bg-[#F1F5F9] border border-[#CBD5E1] border-l-8 border-l-[#64748B] transition-all duration-200',
        headerClass: 'bg-[#F1F5F9] border-b border-[#CBD5E1]',
        ribbonClass: 'bg-[#64748B] text-[#FFFFFF]',
        badgeClass: 'bg-[#FFFFFF] text-[#475569] border border-[#CBD5E1]',
      };
  }
}

export function getPatientCardVisualState(patient: IndexPatient): {
  tier: CardVisualTier;
  ribbonText: string;
} {
  const st = evaluatePatientTPTStatus(patient);
  const noShow = isVisitNoShow(patient);
  const clusterActive = isSchoolClusterActive(patient);
  const eligible = st.eligibleMembers;

  const hasPendingHardStop = eligible.some(
    (m) => hasActiveTbSymptoms(m.symptoms) && getEffectiveDiagnosticResult(m) === 'pending'
  );
  const hasFailedTpt = eligible.some(
    (m) =>
      getEffectiveTptStatus(m) === 'failed_active_tb' &&
      (Boolean(m.tptStartDate) || Boolean(m.tptStopReason?.includes('Berkembang')))
  );
  const hasActiveReferral = eligible.some((m) => m.referral?.status === 'referred');
  const hasReturnedStable = eligible.some((m) => m.referral?.status === 'returned_stable');
  const hasOnTpt = eligible.some((m) => getEffectiveTptStatus(m) === 'on_tpt');
  const pendingSchool = (patient.schoolCloseContacts || []).filter((sc) => {
    const s = sc.tptStatus || (sc.tptGiven ? 'on_tpt' : 'not_started');
    return s === 'not_started' || s === 'ltfu' || s === 'stopped_medical';
  }).length;

  // MERAH: No-Show, Menolak TPT, Klaster Sekolah Aktif (belum tuntas), Hard-Stop pending, Gagal TPT, atau kasus baru belum tertangani
  if (noShow) {
    return {
      tier: 'red',
      ribbonText: `PERLU TINDAKAN SEGERA — Terlewat Jadwal (${formatDateIndo(
        patient.plannedVisitDate
      )})`,
    };
  }
  if (patient.refusedTPT) {
    return {
      tier: 'red',
      ribbonText: 'PERLU TINDAKAN — Keluarga Menolak / Menunda TPT',
    };
  }
  if (clusterActive && pendingSchool > 0) {
    return {
      tier: 'red',
      ribbonText: `KLASTER SEKOLAH POSITIF — ${pendingSchool} Kontak Erat Belum TPT`,
    };
  }
  if (hasFailedTpt) {
    return {
      tier: 'red',
      ribbonText: 'PERLU TINDAKAN — Gagal TPT (Berkembang Menjadi TB Aktif / OAT)',
    };
  }
  if (hasPendingHardStop) {
    return {
      tier: 'red',
      ribbonText: 'HARD-STOP KLINIS — Ada Gejala TB Aktif (Menunggu TCM/Foto Toraks)',
    };
  }
  if (
    (patient.familyMembers || []).length === 0 ||
    (st.pendingMembers.length > 0 &&
      !patient.educated &&
      !patient.kaderEducated &&
      !patient.plannedVisitDate)
  ) {
    return {
      tier: 'red',
      ribbonText: 'PERLU TINDAKAN — Kasus Baru Belum Tertangani / Belum Edukasi',
    };
  }

  // KUNING / AMBER: Dalam Proses Edukasi / Terjadwal / On TPT / Dirujuk RS
  if (hasActiveReferral) {
    return {
      tier: 'amber',
      ribbonText: 'DALAM PEMANTAUAN — Pasien Sedang Dirujuk ke RSUD / RS',
    };
  }
  if (st.warningActive) {
    return {
      tier: 'amber',
      ribbonText: patient.plannedVisitDate
        ? `DALAM PROSES — Terjadwal Datang ${formatDateIndo(patient.plannedVisitDate)}`
        : 'DALAM PROSES — Sudah Diedukasi, Menunggu Pemberian TPT',
    };
  }
  if (hasOnTpt) {
    return {
      tier: 'amber',
      ribbonText: 'DALAM PEMANTAUAN — Anggota Keluarga Sedang Menjalani TPT (On TPT)',
    };
  }

  // HIJAU: Aman / Tuntas / Rujuk Balik Stabil
  if (hasReturnedStable) {
    return {
      tier: 'green',
      ribbonText: 'AMAN — Rujuk Balik RS (Pasien Stabil) & Sasaran Terlindungi',
    };
  }
  return {
    tier: 'green',
    ribbonText: 'AMAN / TUNTAS — Seluruh Sasaran Keluarga Terlindungi TPT',
  };
}

export function getMemberCardVisualState(member: FamilyMember): {
  tier: CardVisualTier;
  ribbonText: string;
} {
  const ev = evaluateTptEligibility(member);
  const hasSymptoms = hasActiveTbSymptoms(member.symptoms);
  const diag = getEffectiveDiagnosticResult(member);
  const effStatus = getEffectiveTptStatus(member);

  // ABU-ABU NETRAL: Tidak eligibel (>3 bln) atau TB aktif awal dialihkan OAT
  if (!ev.eligible) {
    return {
      tier: 'neutral',
      ribbonText: 'DIKECUALIKAN — Tidak Tinggal Serumah (> 3 Bulan) / Non-Sasaran',
    };
  }

  if (
    effStatus === 'failed_active_tb' &&
    (Boolean(member.tptStartDate) || Boolean(member.tptStopReason?.includes('Berkembang')))
  ) {
    return {
      tier: 'red',
      ribbonText: 'GAGAL TPT — Berkembang Jadi TB Aktif (Dialihkan ke OAT)',
    };
  }

  if (diag === 'positive_active_tb' || member.excludedActiveTB) {
    return {
      tier: 'neutral',
      ribbonText: 'EKSKLUSI TPT — Terkonfirmasi TB Aktif (Masuk Pengobatan OAT)',
    };
  }

  // KUNING: Dirujuk RS
  if (member.referral?.status === 'referred') {
    return {
      tier: 'amber',
      ribbonText: `DIRUJUK KE ${getReferralDisplayHospital(member.referral).toUpperCase()} — Layanan Puskesmas Dikunci`,
    };
  }

  // MERAH: Hard-Stop gejala menunggu pemeriksaan
  if (hasSymptoms && diag === 'pending') {
    return {
      tier: 'red',
      ribbonText: 'HARD-STOP GEJALA TB — Menunggu Pemeriksaan TCM / Foto Toraks',
    };
  }

  // HIJAU: Tuntas TPT / Rujuk Balik RS Stabil / TB Aktif Disingkirkan (Negatif)
  if (effStatus === 'completed') {
    return {
      tier: 'green',
      ribbonText: 'TUNTAS TPT — Paket Terapi Pencegahan Selesai',
    };
  }
  if (member.referral?.status === 'returned_stable' && effStatus !== 'ltfu' && effStatus !== 'stopped_medical') {
    return {
      tier: 'green',
      ribbonText: `RUJUK BALIK RS STABIL (${getReferralDisplayHospital(
        member.referral
      )}) — Siap TPT Puskesmas`,
    };
  }
  if (hasSymptoms && diag === 'negative_ruled_out' && effStatus === 'not_started') {
    return {
      tier: 'green',
      ribbonText: 'TB AKTIF DISINGKIRKAN (NEGATIF) — Memenuhi Syarat Diberikan TPT',
    };
  }

  // KUNING: Sedang TPT
  if (effStatus === 'on_tpt') {
    return {
      tier: 'amber',
      ribbonText: `SEDANG MENJALANI TPT (${member.tptRegimen || 'TPT'}) — Pemantauan Kepatuhan`,
    };
  }

  // MERAH: Belum TPT / LTFU / Dihentikan Medis
  if (effStatus === 'ltfu') {
    return {
      tier: 'red',
      ribbonText: 'PERLU TINDAK LANJUT — Putus Berobat (LTFU)',
    };
  }
  if (effStatus === 'stopped_medical') {
    return {
      tier: 'red',
      ribbonText: 'PERLU EVALUASI — TPT Dihentikan Medis',
    };
  }
  return {
    tier: 'red',
    ribbonText: `BELUM MENDAPAT TPT (${ev.category}) — Perlu Skrining & Inisiasi`,
  };
}

export function computeDashboardAnalytics(
  patients: IndexPatient[],
  dashboardRwFilter: RwCode | 'ALL'
): DashboardAnalytics {
  const tbPatients = patients.filter(
    (p) => p.geneXpertResult && p.geneXpertResult.startsWith('MTB Detected')
  );

  const filteredTbPatients =
    dashboardRwFilter === 'ALL'
      ? tbPatients
      : tbPatients.filter((p) => p.rw === dashboardRwFilter);

  let totalTargets = 0;
  let totalTptGiven = 0;
  let totalExcludedTB = 0;
  let totalPending = 0;
  let totalEducated = 0;
  let activeWarningsCount = 0;

  let countOnTpt = 0;
  let countCompleted = 0;
  let countLtfu = 0;
  let countFailedActiveTb = 0;
  let countStoppedMedical = 0;

  let activeReferralsCount = 0;
  const returnedReferrals: ReturnedReferralNotification[] = [];
  const schoolClusters: SchoolClusterNotification[] = [];

  filteredTbPatients.forEach((p) => {
    const st = evaluatePatientTPTStatus(p);
    totalTargets += st.eligibleMembers.length;
    totalTptGiven += st.completedMembers.length;
    totalExcludedTB += st.excludedMembers.length;
    totalPending += st.pendingMembers.length;
    if (p.educated || p.kaderEducated) totalEducated += 1;
    if (st.warningActive) activeWarningsCount += 1;

    countOnTpt += st.onTptMembers.length;
    countCompleted += st.tuntasMembers.length;
    countLtfu += st.ltfuMembers.length;
    countFailedActiveTb += st.failedMembers.length;
    countStoppedMedical += st.stoppedMedicalMembers.length;

    // Rujukan RS & Rujuk Balik RS
    (p.familyMembers || []).forEach((m) => {
      if (m.referral?.status === 'referred') {
        activeReferralsCount += 1;
      } else if (m.referral?.status === 'returned_stable') {
        returnedReferrals.push({
          patientId: p.id,
          patientName: p.name,
          rw: p.rw,
          memberId: m.id,
          memberName: m.name,
          hospitalLabel: getReferralDisplayHospital(m.referral),
          returnedAt: m.referral.returnedAt || '-',
          specialistRecommendation: m.referral.specialistRecommendation || '',
        });
      }
    });

    // Klaster Sekolah Positif
    if (isSchoolClusterActive(p)) {
      const pic = getPatientJejaringContact(p);
      const schoolContacts = p.schoolCloseContacts || [];
      const pendingSchool = schoolContacts.filter((sc) => {
        const s = sc.tptStatus || (sc.tptGiven ? 'on_tpt' : 'not_started');
        return s === 'not_started' || s === 'ltfu' || s === 'stopped_medical';
      }).length;
      const positiveStudent =
        p.positiveStudentName ||
        (p.familyMembers || []).find((m) => getEffectiveDiagnosticResult(m) === 'positive_active_tb')
          ?.name ||
        'Siswa Terkonfirmasi TB';

      schoolClusters.push({
        patientId: p.id,
        patientName: p.name,
        rw: p.rw,
        schoolName: p.schoolName || pic.namaUnit,
        positiveStudentName: positiveStudent,
        totalSchoolContacts: schoolContacts.length,
        pendingSchoolContacts: pendingSchool,
      });
    }
  });

  const effectiveTargets = Math.max(totalTargets - totalExcludedTB, 0);
  const pctTptGiven =
    effectiveTargets > 0 ? Math.round((totalTptGiven / effectiveTargets) * 100) : 0;
  const pctPending = effectiveTargets > 0 ? 100 - pctTptGiven : 0;
  const pctEducated =
    filteredTbPatients.length > 0
      ? Math.round((totalEducated / filteredTbPatients.length) * 100)
      : 0;

  const outcomeDenom = Math.max(
    countOnTpt + countCompleted + countLtfu + countFailedActiveTb + countStoppedMedical,
    0
  );
  const toOutcomePct = (val: number) =>
    outcomeDenom > 0 ? Math.round((val / outcomeDenom) * 100) : 0;

  const tptOutcomeStats = {
    totalInitiatedOrDone: outcomeDenom,
    onTpt: countOnTpt,
    onTptPct: toOutcomePct(countOnTpt),
    completed: countCompleted,
    completedPct: toOutcomePct(countCompleted),
    ltfu: countLtfu,
    ltfuPct: toOutcomePct(countLtfu),
    failedActiveTb: countFailedActiveTb,
    failedActiveTbPct: toOutcomePct(countFailedActiveTb),
    stoppedMedical: countStoppedMedical,
    stoppedMedicalPct: toOutcomePct(countStoppedMedical),
  };

  // Breakdown per RW
  const rwStatsRaw = RW_LIST.map((rw) => {
    const rwPatients = tbPatients.filter((p) => p.rw === rw);
    let rwTargets = 0;
    let rwSudah = 0;
    let rwBelum = 0;
    let rwExcluded = 0;
    let rwEducated = 0;
    let rwActiveWarnings = 0;

    rwPatients.forEach((p) => {
      const st = evaluatePatientTPTStatus(p);
      rwTargets += st.eligibleMembers.length;
      rwSudah += st.completedMembers.length;
      rwBelum += st.pendingMembers.length;
      rwExcluded += st.excludedMembers.length;
      if (p.educated || p.kaderEducated) rwEducated += 1;
      if (st.warningActive) rwActiveWarnings += 1;
    });

    const eff = Math.max(rwTargets - rwExcluded, 0);
    const coverage =
      eff > 0 ? Math.round((rwSudah / eff) * 100) : rwPatients.length > 0 ? 100 : 0;

    return {
      rw,
      kasusIndeks: rwPatients.length,
      totalSasaran: rwTargets,
      sudahTPT: rwSudah,
      belumTPT: rwBelum,
      eksklusiTB: rwExcluded,
      sudahEdukasi: rwEducated,
      warningAktif: rwActiveWarnings,
      cakupanPct: coverage,
    };
  });

  const maxBelumTPT = Math.max(...rwStatsRaw.map((r) => r.belumTPT), 0);
  const rwStats: RwStat[] = rwStatsRaw.map((r) => ({
    ...r,
    isPriorityZone: maxBelumTPT > 0 && r.belumTPT === maxBelumTPT,
  }));

  const pieData = [
    { name: 'Tuntas TPT', value: countCompleted, color: '#059669' },
    { name: 'Sedang TPT', value: countOnTpt, color: '#D97706' },
    { name: 'Belum / Putus / Dihentikan', value: totalPending, color: '#DC2626' },
    ...(totalExcludedTB > 0
      ? [{ name: 'Gagal TPT / TB Aktif (OAT)', value: totalExcludedTB, color: '#475569' }]
      : []),
  ].filter((d) => d.value > 0);

  // Daftar Jadwal Kedatangan Pasien
  const scheduledVisits = tbPatients
    .filter((p) => {
      const st = evaluatePatientTPTStatus(p);
      return Boolean(p.plannedVisitDate) && st.warningActive;
    })
    .map((p) => ({
      ...p,
      isNoShow: isVisitNoShow(p),
    }))
    .sort((a, b) => {
      if (a.isNoShow !== b.isNoShow) return a.isNoShow ? -1 : 1;
      return a.plannedVisitDate.localeCompare(b.plannedVisitDate);
    });

  // Analisis Distribusi Alasan Penolakan / Hambatan TPT
  const barrierCounts = TPT_BARRIER_REASONS.map((reason) => {
    const count = filteredTbPatients.filter(
      (p) => p.refusedTPT && Array.isArray(p.refusalReasons) && p.refusalReasons.includes(reason)
    ).length;
    return {
      reason,
      shortReason: reason.length > 30 ? `${reason.slice(0, 28)}…` : reason,
      jumlah: count,
    };
  }).sort((a, b) => b.jumlah - a.jumlah);

  const refusingPatients = filteredTbPatients.filter((p) => p.refusedTPT);
  const totalRefusalCases = refusingPatients.length;
  const refusalPct =
    filteredTbPatients.length > 0
      ? Math.round((totalRefusalCases / filteredTbPatients.length) * 100)
      : 0;
  const totalRefusalIndividuals = refusingPatients.reduce(
    (sum, p) => sum + evaluatePatientTPTStatus(p).eligibleMembers.length,
    0
  );

  // Kontribusi & Penolakan per Sumber Jejaring
  const shortNameMap: Record<SumberJejaring, string> = {
    'Puskesmas Induk': 'Pkm Induk',
    'Puskesmas Pembantu (Pustu)': 'Pustu',
    Posyandu: 'Posyandu',
    'Sekolah / UKS': 'Sekolah/UKS',
    'Klinik Pratama / DPM': 'Klinik/DPM',
  };

  const jejaringStats = JEJARING_LIST.map((sumber) => {
    const group = filteredTbPatients.filter(
      (p) => (p.sumberJejaring || 'Puskesmas Induk') === sumber
    );
    let jTargets = 0;
    let jSudah = 0;
    let jBelum = 0;
    let jExcluded = 0;
    group.forEach((p) => {
      const st = evaluatePatientTPTStatus(p);
      jTargets += st.eligibleMembers.length;
      jSudah += st.completedMembers.length;
      jBelum += st.pendingMembers.length;
      jExcluded += st.excludedMembers.length;
    });
    const eff = Math.max(jTargets - jExcluded, 0);
    const pct = eff > 0 ? Math.round((jSudah / eff) * 100) : group.length > 0 ? 100 : 0;
    return {
      sumber,
      shortLabel: shortNameMap[sumber] || sumber,
      kasusIndeks: group.length,
      totalSasaran: jTargets,
      sudahTPT: jSudah,
      belumTPT: jBelum,
      cakupanPct: pct,
    };
  });

  const refusalByJejaring: RefusalByJejaringStat[] = JEJARING_LIST.map((sumber) => {
    const group = filteredTbPatients.filter(
      (p) => (p.sumberJejaring || 'Puskesmas Induk') === sumber
    );
    const groupRefusals = group.filter((p) => p.refusedTPT);
    const reasonFreq = new Map<string, number>();
    groupRefusals.forEach((p) => {
      (p.refusalReasons || []).forEach((r) => {
        reasonFreq.set(r, (reasonFreq.get(r) || 0) + 1);
      });
    });

    const rwBreakdown = RW_LIST.map((rw) => ({
      rw,
      jumlah: groupRefusals.filter((p) => p.rw === rw).length,
    })).filter((item) => item.jumlah > 0);

    let topReason = 'Tidak ada penolakan';
    let topCount = 0;
    reasonFreq.forEach((cnt, r) => {
      if (cnt > topCount) {
        topCount = cnt;
        topReason = r;
      }
    });
    if (groupRefusals.length > 0 && topCount === 0) {
      topReason = 'Belum merinci alasan penolakan';
    }

    return {
      sumber,
      shortLabel: shortNameMap[sumber] || sumber,
      totalKasus: group.length,
      kasusMenolak: groupRefusals.length,
      persentaseMenolak:
        group.length > 0 ? Math.round((groupRefusals.length / group.length) * 100) : 0,
      alasanDominan: topReason,
      jumlahAlasanDominan: topCount,
      rwBreakdown,
    };
  });

  // Breakdown Akumulasi Penolakan TPT per Wilayah RW (RW 01 - RW 06)
  const refusalByRw: RefusalByRwStat[] = RW_LIST.map((rw) => {
    const rwPatients = tbPatients.filter((p) => p.rw === rw);
    const rwRefusals = rwPatients.filter((p) => p.refusedTPT);
    const reasonFreq = new Map<string, number>();
    rwRefusals.forEach((p) => {
      (p.refusalReasons || []).forEach((r) => {
        reasonFreq.set(r, (reasonFreq.get(r) || 0) + 1);
      });
    });

    let topReason = 'Tidak ada penolakan';
    let topCount = 0;
    reasonFreq.forEach((cnt, r) => {
      if (cnt > topCount) {
        topCount = cnt;
        topReason = r;
      }
    });
    if (rwRefusals.length > 0 && topCount === 0) {
      topReason = 'Belum merinci alasan penolakan';
    }

    const kader = KADER_DIRECTORY.find((k) => k.rw === rw) || KADER_DIRECTORY[0];
    return {
      rw,
      totalKasus: rwPatients.length,
      kasusMenolak: rwRefusals.length,
      persentaseMenolak:
        rwPatients.length > 0 ? Math.round((rwRefusals.length / rwPatients.length) * 100) : 0,
      alasanDominan: topReason,
      jumlahAlasanDominan: topCount,
      kaderName: kader.name,
      kaderShortName: kader.shortName,
      kaderPhone: kader.phone,
    };
  });

  // Daftar Notifikasi Keluhan / Efek Samping TPT
  const sideEffectReports: SideEffectReportItem[] = [];
  filteredTbPatients.forEach((p) => {
    (p.familyMembers || []).forEach((m) => {
      const mild = m.sideEffects?.mild || [];
      const severe = m.sideEffects?.severe || [];
      if (mild.length > 0 || severe.length > 0) {
        sideEffectReports.push({
          patientId: p.id,
          patientName: p.name,
          rw: p.rw,
          memberId: m.id,
          memberName: m.name,
          memberAge: m.age,
          regimen: m.tptRegimen,
          mild,
          severe,
          isSevere: severe.length > 0,
          reportedAt: m.sideEffects?.reportedAt || '-',
          reportedBy: m.sideEffects?.reportedBy || '-',
          notes: m.sideEffects?.notes || '',
        });
      }
    });
  });
  sideEffectReports.sort((a, b) => (a.isSevere === b.isSevere ? 0 : a.isSevere ? -1 : 1));

  return {
    totalTbPatients: filteredTbPatients.length,
    allTbPatientsCount: tbPatients.length,
    totalTargets,
    effectiveTargets,
    totalTptGiven,
    totalExcludedTB,
    totalPending,
    totalEducated,
    activeWarningsCount,
    pctTptGiven,
    pctPending,
    pctEducated,
    rwStats,
    pieData,
    scheduledVisits,
    barrierCounts,
    totalRefusalCases,
    refusalPct,
    totalRefusalIndividuals,
    refusalByJejaring,
    refusalByRw,
    tptOutcomeStats,
    returnedReferrals,
    activeReferralsCount,
    schoolClusters,
    jejaringStats,
    sideEffectReports,
  };
}

export function buildSchoolKaderWhatsAppMessage(params: {
  kader: KaderInfo;
  schoolName: string;
  positiveStudentName: string;
  contactName: string;
  contactClass: string;
  contactAddress: string;
  rw: RwCode;
}): string {
  return `Yth. ${params.kader.name} (Kader Kesehatan ${params.rw}),

Salam sehat dari Tim TB ${PUSKESMAS_NAME} (*SI-PITA CIRACAS*).
Kami menginformasikan adanya *Jemput Bola Kontak Erat Sekolah* dari klaster *${params.schoolName}* (kontak dari siswa terkonfirmasi TB a.n. ${params.positiveStudentName}):

• Nama Kontak Erat: *${params.contactName}* (${params.contactClass})
• Domisili: *${params.rw}* — ${params.contactAddress}

Mohon bantuan ${params.kader.shortName} untuk menghubungi/mengunjungi rumah keluarga tersebut agar segera datang melakukan skrining TPT gratis di Poli TB ${PUSKESMAS_NAME}.
Kartu tugas sudah masuk otomatis ke Portal Kader ${params.rw} di aplikasi *SI-PITA CIRACAS*. Terima kasih. 🙏`;
}

export function buildWhatsAppMessage(patient: IndexPatient, kader: KaderInfo): string {
  const status = evaluatePatientTPTStatus(patient);
  const pending = status.pendingMembers;
  const balitaCount = pending.filter((m) => Number(m.age) < 5).length;
  const anakCount = pending.filter((m) => Number(m.age) >= 5 && Number(m.age) <= 14).length;
  const dewasaCount = pending.filter((m) => Number(m.age) >= 15).length;

  const breakdownParts: string[] = [];
  if (balitaCount > 0) breakdownParts.push(`${balitaCount} balita (<5 thn)`);
  if (anakCount > 0) breakdownParts.push(`${anakCount} anak/remaja`);
  if (dewasaCount > 0) breakdownParts.push(`${dewasaCount} dewasa`);

  const targetDesc =
    breakdownParts.length > 0
      ? breakdownParts.join(', ')
      : 'anggota keluarga serumah yang belum terdata';

  const initials = patient.name
    .split(' ')
    .map((part, idx) => (idx === 0 ? part : `${part[0]}.`))
    .join(' ');

  const eduStatus = patient.educated
    ? `Sudah diedukasi petugas (${patient.educationDate || 'tercatat'}) namun keluarga belum datang skrining`
    : 'Belum mendapatkan edukasi keluarga lengkap di Puskesmas';

  return `Yth. ${kader.name} (Kader Kesehatan ${patient.rw}),

Salam sehat dari Tim TB ${PUSKESMAS_NAME}.
Mohon bantuan pendampingan *Jemput Bola* untuk keluarga warga binaan di wilayah *${patient.rw}* (${patient.address}, a.n. Keluarga ${initials}).

Ringkasan Kebutuhan Skrining Pencegahan (TPT):
• Sasaran Keluarga: *${pending.length || 'Perlu pendataan'} orang* (${targetDesc})
• Sumber Jejaring: ${patient.sumberJejaring || 'Puskesmas Induk'}
• Status Edukasi: ${eduStatus}

Mohon kesediaan Bapak/Ibu Kader untuk membuka aplikasi *SI-PITA CIRACAS*, melakukan verifikasi anggota keluarga di rumah, serta menginput jadwal rencana kedatangan ke Poli TB ${PUSKESMAS_NAME}.

Terima kasih banyak atas kerja samanya. 🙏`;
}

export function buildJejaringWhatsAppMessage(
  patient: IndexPatient,
  pic: JejaringContact
): string {
  const status = evaluatePatientTPTStatus(patient);
  const pending = status.pendingMembers;
  const balitaCount = pending.filter((m) => Number(m.age) < 5).length;
  const schoolCount = pending.filter((m) => Number(m.age) >= 5 && Number(m.age) <= 18).length;

  const initials = patient.name
    .split(' ')
    .map((part, idx) => (idx === 0 ? part : `${part[0]}.`))
    .join(' ');

  const visitLine = patient.plannedVisitDate
    ? `• Rencana Kedatangan ke Puskesmas: ${formatDateIndo(patient.plannedVisitDate)}`
    : '• Rencana Kedatangan: Belum terjadwal — mohon konfirmasi jadwal dengan keluarga/wali';

  if (pic.sumberJejaring === 'Sekolah / UKS') {
    const clusterNotice = isSchoolClusterActive(patient)
      ? `\n• ⚠️ KLASTER SEKOLAH AKTIF: Terdapat siswa terkonfirmasi TB (${patient.positiveStudentName || 'Siswa'}) dengan ${(patient.schoolCloseContacts || []).length} kontak erat sekolah yang perlu penjadwalan skrining massal.`
      : '';
    return `Yth. ${pic.namaPic} (${pic.jabatan} — ${pic.namaUnit}),

Salam sehat dari Tim TB ${PUSKESMAS_NAME}.
Terdapat tindak lanjut skrining Terapi Pencegahan TB (TPT) dari jejaring *${pic.namaUnit}* untuk kasus indeks a.n. Keluarga ${initials} (${patient.rw}).

Ringkasan Kontak Siswa / Keluarga:
• Sasaran belum TPT: *${pending.length} orang* (${schoolCount > 0 ? `${schoolCount} usia sekolah/remaja` : 'kontak serumah'})${clusterNotice}
${visitLine}

Mohon bantuan Bapak/Ibu Pembina UKS untuk memantau kehadiran & mengingatkan siswa/wali murid melalui komunikasi UKS atau Portal Sekolah *SI-PITA CIRACAS*.

Terima kasih atas sinergi lintas jejaring sekolah. 🙏`;
  }

  if (pic.sumberJejaring === 'Posyandu') {
    return `Yth. ${pic.namaPic} (${pic.jabatan} — ${pic.namaUnit}),

Salam sehat dari Tim TB ${PUSKESMAS_NAME}.
Mohon bantuan koordinasi pemantauan kunjungan TPT untuk temuan jejaring *${pic.namaUnit}* a.n. Keluarga ${initials} (${patient.rw}, ${patient.address}).

Ringkasan Sasaran Posyandu:
• Sasaran belum TPT: *${pending.length} orang* (${balitaCount > 0 ? `${balitaCount} balita <5 tahun` : 'kontak keluarga'})
${visitLine}

Mohon dibantu mengingatkan orang tua/balita pada kegiatan Posyandu atau memperbarui jadwal datang melalui Portal Posyandu *SI-PITA CIRACAS*.

Terima kasih atas kerja samanya. 🙏`;
  }

  if (pic.sumberJejaring === 'Puskesmas Pembantu (Pustu)') {
    return `Yth. ${pic.namaPic} (${pic.jabatan}),

Salam sehat dari Tim TB ${PUSKESMAS_NAME}.
Mohon koordinasi tindak lanjut pelacakan kontak TPT dari *${pic.namaUnit}* untuk Keluarga ${initials} (${patient.rw}, ${patient.address}).

• Sasaran belum TPT: *${pending.length} orang*
${visitLine}

Mohon bantuan pemantauan kehadiran sasaran di Poli TB Puskesmas atau pendataan lanjutan bila pasien datang ke Pustu. Terima kasih. 🙏`;
  }

  if (pic.sumberJejaring === 'Klinik Pratama / DPM') {
    return `Yth. ${pic.namaPic} (${pic.jabatan} — ${pic.namaUnit}),

Salam sehat dari Tim TB ${PUSKESMAS_NAME}.
Menindaklanjuti rujukan temuan kasus indeks dari *${pic.namaUnit}* a.n. Keluarga ${initials} (${patient.rw}), saat ini masih terdapat *${pending.length} kontak serumah* yang belum mendapatkan skrining/TPT.

${visitLine}

Mohon dukungan edukasi lanjutan apabila pasien/keluarga kontrol ke klinik agar segera melengkapi skrining TPT gratis di ${PUSKESMAS_NAME}. Terima kasih. 🙏`;
  }

  return `Yth. ${pic.namaPic} (${pic.jabatan}),

Salam sehat. Berikut koordinasi tindak lanjut TPT melalui *SI-PITA CIRACAS* untuk kasus indeks ${patient.id} a.n. Keluarga ${initials} (${patient.rw} • ${pic.namaUnit}).
• Sasaran belum TPT: *${pending.length} orang*
${visitLine}

Mohon penjadwalan layanan skrining TPT di Poli TB ${PUSKESMAS_NAME}. Terima kasih. 🙏`;
}

export function buildKaderConsultMessage(currentUser: UserAccount | null): string {
  if (currentUser?.role === 'posyandu') {
    return `Halo Ns. Rina Kartika (Programmer TB ${PUSKESMAS_NAME}), saya ${currentUser.name} (${
      currentUser.namaUnit || 'Posyandu'
    }). Saya ingin konsultasi terkait tindak lanjut TPT balita / keluarga temuan Posyandu di SI-PITA CIRACAS...`;
  }
  if (currentUser?.role === 'sekolah') {
    return `Halo Ns. Rina Kartika (Programmer TB ${PUSKESMAS_NAME}), saya ${currentUser.name} (${
      currentUser.namaUnit || 'Sekolah / UKS'
    }). Saya ingin konsultasi terkait tindak lanjut skrining TPT siswa / kontak erat sekolah di SI-PITA CIRACAS...`;
  }
  return `Halo Petugas TB ${PUSKESMAS_NAME}, saya ${currentUser?.name || 'Kader'} (Kader ${
    currentUser?.rw || ''
  }). Saya sedang di lapangan dan ingin konsultasi terkait pertanyaan warga mengenai TPT...`;
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRwSummaryCSV(rwStats: RwStat[]): string {
  const headers = [
    'RW',
    'Kasus Indeks TB',
    'Pasien Diedukasi',
    'Total Sasaran TPT',
    'Sudah / Sedang TPT',
    'Belum TPT',
    'Eksklusi TB Aktif (OAT)',
    'Cakupan TPT (%)',
    'Status Prioritas',
  ];
  const rows = rwStats.map((r) => [
    r.rw,
    r.kasusIndeks,
    r.sudahEdukasi,
    r.totalSasaran,
    r.sudahTPT,
    r.belumTPT,
    r.eksklusiTB,
    `${r.cakupanPct}%`,
    r.isPriorityZone ? 'Zona Merah / Prioritas Intervensi' : 'Normal',
  ]);
  const filename = `SIPITA_Ciracas_Rekap_RW_${getTodayDateStr()}.csv`;
  downloadCSV(filename, headers, rows);
  return filename;
}

export function exportIndividualTargetsCSV(patients: IndexPatient[]): string {
  const headers = [
    'ID Kasus Indeks',
    'Nama Pasien Indeks',
    'RW',
    'Sumber Jejaring',
    'PIC Jejaring',
    'Hasil GeneXpert',
    'Verifikasi Lapangan Kader',
    'Tanggal Rencana Datang',
    'Nama Sasaran / Kontak',
    'Usia (Thn)',
    'Hubungan / Paparan',
    'Tinggal Serumah',
    'Faktor Risiko / Kondisi Lapangan',
    'Kategori Sasaran TPT',
    'Status Akhir TPT (Kemenkes/WHO)',
    'Alasan Berhenti / Rujukan RS',
    'Regimen TPT',
    'Tanggal Mulai TPT',
  ];
  const rows: (string | number)[][] = [];
  patients.forEach((p) => {
    if (!p.geneXpertResult.startsWith('MTB Detected')) return;
    const pic = getPatientJejaringContact(p);

    p.familyMembers.forEach((m) => {
      const ev = evaluateTptEligibility(m);
      if (!ev.eligible) return;
      const tptOutcome = getEffectiveTptStatus(m);
      const statusStr = getTptOutcomeLabel(tptOutcome);
      const referralStr =
        m.referral && m.referral.status !== 'none'
          ? `${m.referral.status === 'referred' ? 'Dirujuk ke' : 'Rujuk Balik Stabil'} ${getReferralDisplayHospital(
              m.referral
            )}${m.referral.reason ? ` (${m.referral.reason})` : ''}`
          : '';
      const reasonCol = [m.tptStopReason || '', referralStr].filter(Boolean).join(' | ') || '-';

      rows.push([
        p.id,
        p.name,
        p.rw,
        p.sumberJejaring || 'Puskesmas Induk',
        `${pic.namaPic} (${pic.namaUnit})`,
        p.geneXpertResult,
        p.fieldVerified ? `Terverifikasi (${p.fieldVerifiedBy})` : 'Belum Diverifikasi',
        p.plannedVisitDate || '-',
        m.name,
        m.age,
        m.relation,
        m.livesTogether ? 'Ya' : m.livedTogetherLast3Months ? 'Serumah < 3 Bln' : 'Tidak',
        (m.healthConditions || [m.riskFactor]).join('; '),
        ev.label,
        statusStr,
        reasonCol,
        m.tptGiven || tptOutcome !== 'not_started' ? m.tptRegimen || '-' : '-',
        m.tptStartDate || '-',
      ]);
    });

    // Sertakan Kontak Erat Sekolah bila Klaster Sekolah aktif
    (p.schoolCloseContacts || []).forEach((sc) => {
      const ev = evaluateTptEligibility({
        age: sc.age,
        riskFactor: sc.riskFactor,
        healthConditions: sc.healthConditions,
        livesTogether: false,
        schoolExposureType: sc.exposureType,
      });
      const st = sc.tptStatus || (sc.tptGiven ? 'on_tpt' : 'not_started');
      rows.push([
        p.id,
        p.name,
        p.rw,
        `Klaster Sekolah — ${p.schoolName || pic.namaUnit}`,
        `${pic.namaPic} (${pic.namaUnit})`,
        p.geneXpertResult,
        'Pelacakan Kontak Erat Sekolah',
        p.plannedVisitDate || '-',
        sc.name,
        sc.age,
        `${sc.className} (${sc.exposureType})`,
        'Kontak Sekolah',
        (sc.healthConditions || [sc.riskFactor]).join('; '),
        ev.label,
        getTptOutcomeLabel(st),
        sc.tptStopReason || '-',
        sc.tptRegimen || '-',
        sc.tptStartDate || '-',
      ]);
    });
  });

  const filename = `SIPITA_Ciracas_Sasaran_Individu_${getTodayDateStr()}.csv`;
  downloadCSV(filename, headers, rows);
  return filename;
}
