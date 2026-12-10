export type RwCode = 'RW 01' | 'RW 02' | 'RW 03' | 'RW 04' | 'RW 05' | 'RW 06';

export type SumberJejaring =
  | 'Puskesmas Induk'
  | 'Puskesmas Pembantu (Pustu)'
  | 'Posyandu'
  | 'Sekolah / UKS'
  | 'Klinik Pratama / DPM';

export interface JejaringOption {
  value: SumberJejaring;
  label: string;
}

export interface JejaringContact {
  id: string;
  sumberJejaring: SumberJejaring;
  namaUnit: string;
  namaPic: string;
  jabatan: string;
  noWa: string;
  phoneDisplay: string;
  wilayahRw: RwCode | 'Lintas RW';
}

export type GeneXpertResult =
  | 'MTB Detected - Rifampisin Sensitif'
  | 'MTB Detected - Rifampisin Resisten'
  | 'MTB Not Detected';

export type Gender = 'L' | 'P';

export type RiskFactor = 'Tidak Ada' | 'ODHIV' | 'Imunokompromais' | 'Gizi Buruk';

export type FieldHealthConditionId =
  | 'Sehat'
  | 'Hamil / Menyusui'
  | 'Sakit Gula (DM)'
  | 'Cuci Darah'
  | 'Gangguan Liver / Kuning'
  | 'HIV'
  | 'Batuk Lama >=2 Minggu';

export interface FieldHealthConditionOption {
  id: FieldHealthConditionId;
  label: string;
  type: 'safe' | 'caution' | 'high-risk' | 'contra' | 'suspect';
}

export type DiagnosticEvaluationResult =
  | 'pending'
  | 'negative_ruled_out'
  | 'positive_active_tb';

export type TptProgressStage = 'started' | 'month1' | 'month2' | 'month3_6' | 'completed';

/**
 * 5 Status Akhir TPT standar Pedoman Kemenkes RI (Juknis ILTB) & WHO (+ 'not_started')
 */
export type TptOutcomeStatus =
  | 'not_started'
  | 'on_tpt'
  | 'completed'
  | 'ltfu'
  | 'failed_active_tb'
  | 'stopped_medical';

export type HospitalDestination =
  | 'RSUD Ciracas'
  | 'RSUD Pasar Rebo'
  | 'RS Tipe C/B Lainnya';

export type ReferralStatus = 'none' | 'referred' | 'returned_stable';

export interface HospitalReferral {
  status: ReferralStatus;
  hospitalName: HospitalDestination;
  customHospitalName?: string;
  reason: string;
  referredAt: string;
  returnedAt?: string;
  specialistRecommendation?: string;
}

export type SchoolExposureType =
  | 'Teman Sekelas (Satu Ruangan >= 8 jam/hari)'
  | 'Teman Duduk Sebangku / Kelompok Belajar Intensif'
  | 'Guru / Wali Kelas Pengajar'
  | 'Kontak Ekstrakurikuler / Asrama / Antar-Jemput';

export type TptBarrierReason =
  | 'Merasa sehat / tidak merasa sakit'
  | 'Takut efek samping obat'
  | 'Khawatir stigma tetangga / lingkungan'
  | 'Tidak ada waktu / sibuk bekerja ke Puskesmas'
  | 'Kendala biaya transportasi / jarak'
  | 'Lainnya';

export type TbSoRegimen = '3HP' | '3HR' | '6H';

export type TbRoRegimen =
  | '6Lfx (Levofloksasin 6 Bulan — Khusus Kontak TB RO)'
  | 'Rujuk Konsultasi Dokter Spesialis Paru / Faskes TB RO';

export type TptRegimen = TbSoRegimen | TbRoRegimen | '';

export interface SymptomChecklist {
  cough2Weeks: boolean;
  fever: boolean;
  weightLoss: boolean;
  nightSweats: boolean;
}

export interface SideEffectsRecord {
  mild: string[];
  severe: string[];
  reportedAt: string;
  reportedBy: string;
  notes: string;
}

export type OatPhase = 'Fase Intensif' | 'Fase Lanjutan';

export type FamilySymptomTriageId =
  | 'red_urine'
  | 'mild_nausea'
  | 'jaundice_severe_vomit'
  | 'blurred_vision_ethambutol';

export type FamilySymptomSeverity = 'normal_education' | 'mild_watch' | 'critical_alert';

export interface AdherenceLogEntry {
  id: string;
  date: string;
  time: string;
  therapyType: 'OAT' | 'TPT';
  takenByName: string;
}

export interface FamilySymptomAlert {
  id: string;
  patientId: string;
  patientName: string;
  rw: RwCode;
  memberId: string;
  memberName: string;
  therapyType: 'OAT' | 'TPT';
  symptomId: FamilySymptomTriageId;
  symptomLabel: string;
  severity: FamilySymptomSeverity;
  reportedAt: string;
  notes?: string;
  resolved?: boolean;
}

export interface OatTherapyRecord {
  regimen: string;
  phase: OatPhase;
  currentDose: number;
  totalDoses: number;
  remainingStock: number;
  weightKg?: number;
  adherenceLogs: AdherenceLogEntry[];
  lastSymptomAlert?: FamilySymptomAlert | null;
}

export interface PmoStockAlertItem {
  patientId: string;
  patientName: string;
  rw: RwCode;
  familyCode: string;
  familyPhone: string;
  targetId: string;
  targetName: string;
  therapyType: 'OAT' | 'TPT';
  regimen: string;
  remainingStock: number;
  currentDose: number;
  totalDoses: number;
  takenToday: boolean;
  hasSmartphone: boolean;
}

export type BcgStatus = 'sudah' | 'belum' | 'tidak_tahu';

export type WeightRecorderRole = 'Nakes' | 'Keluarga' | 'Posyandu';

export interface WeightHistoryEntry {
  id: string;
  tanggal: string;
  beratKg: number;
  dicatatOleh: WeightRecorderRole;
  catatan?: string;
}

export type JenjangPendidikan =
  | 'PAUD/TK'
  | 'SD/MI'
  | 'SMP/MTs'
  | 'SMA/SMK/MA'
  | 'Pesantren/Lainnya';

export type TipeKasusTbAnak =
  | 'tb_paru_bakteriologis'
  | 'tb_paru_klinis'
  | 'tb_ekstraparu';

export type PediatricWeightBand =
  | '< 4 kg (Konsultasi Dokter)'
  | '4–7 kg'
  | '8–11 kg'
  | '12–15 kg'
  | '16–24 kg'
  | '≥ 25 kg';

export interface DoseAdjustmentResult {
  currentBand: PediatricWeightBand | null;
  previousBand: PediatricWeightBand | null;
  needsDoseAdjustment: boolean;
  message: string | null;
}

export interface WeightFalteringResult {
  status: 'normal' | 'insufficient_data' | 'red_flag_faltering';
  latestKg: number | null;
  deltaLastKg: number | null;
  message: string;
  neutralPosyanduMessage: string;
}

export interface SchoolClusterMemberItem {
  patientId: string;
  memberId: string | 'INDEX';
  name: string;
  age: number;
  kelas: string;
  jenjang: string;
  isActiveTb: boolean;
  tipeKasusTbAnak?: TipeKasusTbAnak;
  tptStatusLabel: string;
  rw: RwCode;
}

export interface SchoolClusterStratifiedGroup {
  normalizedKey: string;
  namaSekolah: string;
  sekolahId?: string;
  pic?: JejaringContact;
  priority: 'TINGGI' | 'SEDANG';
  priorityReason: string;
  activeTbCount: number;
  contactTptCount: number;
  classesAffected: string[];
  members: SchoolClusterMemberItem[];
  penjaringanTriggered: boolean;
  penjaringanDate?: string;
  penjaringanConfirmedDate?: string;
  penjaringanReadyCount?: number;
  primaryPatientId: string;
}

export interface PosyanduBalitaItem {
  patientId: string;
  patientName: string;
  memberId: string | 'INDEX';
  name: string;
  age: number;
  rw: RwCode;
  posyanduId?: string;
  namaPosyandu: string;
  statusBcg: BcgStatus;
  latestWeightKg: number | null;
  weightBand: PediatricWeightBand | null;
  doseAlert: DoseAdjustmentResult;
  faltering: WeightFalteringResult;
  riwayatBeratBadan: WeightHistoryEntry[];
  posyanduMonitoringRequested: boolean;
  kaderConsentGiven: boolean;
}

export interface PosyanduGroupSummary {
  namaPosyandu: string;
  posyanduId?: string;
  pic?: JejaringContact;
  totalBalita: number;
  doseAlertCount: number;
  falteringCount: number;
  belumBcgCount: number;
  items: PosyanduBalitaItem[];
}

export interface FamilyMember {
  id: string;
  name: string;
  age: number;
  relation: string;
  livesTogether: boolean;
  livedTogetherLast3Months?: boolean;
  weightKg?: number;
  posyanduId?: string;
  namaPosyandu?: string;
  statusBcg?: BcgStatus;
  riwayatBeratBadan?: WeightHistoryEntry[];
  posyanduMonitoringRequested?: boolean;
  sekolahId?: string;
  namaSekolah?: string;
  jenjangPendidikan?: JenjangPendidikan;
  kelas?: string;
  tipeKasusTbAnak?: TipeKasusTbAnak;
  penjaringanSekolahTriggered?: boolean;
  penjaringanSekolahDate?: string;
  riskFactor: RiskFactor;
  healthConditions: FieldHealthConditionId[];
  arrivedAtPuskesmas: boolean;
  symptoms: SymptomChecklist;
  diagnosticResult?: DiagnosticEvaluationResult;
  excludedActiveTB: boolean;
  tptGiven: boolean;
  tptStatus?: TptOutcomeStatus;
  tptStopReason?: string;
  tptOutcomeDate?: string;
  tptRegimen: string;
  tptStartDate: string;
  tptProgress?: TptProgressStage;
  tptMonth1Date?: string;
  currentDose?: number;
  totalDoses?: number;
  remainingStock?: number;
  adherenceLogs?: AdherenceLogEntry[];
  lastFamilySymptomAlert?: FamilySymptomAlert | null;
  sideEffects?: SideEffectsRecord;
  referral?: HospitalReferral;
}

export type CardVisualTier = 'red' | 'amber' | 'green' | 'neutral';

export interface SchoolCloseContact {
  id: string;
  studentMemberId: string;
  name: string;
  age: number;
  className: string;
  exposureType: SchoolExposureType;
  alamatRumah: string;
  isWilayahCiracas: boolean;
  rw?: RwCode | '';
  linkedPatientId?: string;
  riskFactor: RiskFactor;
  healthConditions: FieldHealthConditionId[];
  symptoms: SymptomChecklist;
  diagnosticResult?: DiagnosticEvaluationResult;
  excludedActiveTB: boolean;
  tptGiven: boolean;
  tptStatus?: TptOutcomeStatus;
  tptStopReason?: string;
  tptRegimen: string;
  tptStartDate: string;
  tptProgress?: TptProgressStage;
}

export interface IndexPatient {
  id: string;
  rmNumber: string;
  name: string;
  age: number;
  gender: Gender;
  rw: RwCode;
  address: string;
  diagnosisDate: string;
  geneXpertResult: GeneXpertResult;
  sumberJejaring: SumberJejaring;
  jejaringContactId?: string;
  lastContactedJejaringAt?: string;
  educated: boolean;
  educationDate: string;
  educationNotes: string;
  kkSyncStatus: string;
  fieldVerified: boolean;
  fieldVerifiedAt: string;
  fieldVerifiedBy: string;
  kaderEducated: boolean;
  plannedVisitDate: string;
  plannedVisitNotes: string;
  refusedTPT?: boolean;
  refusalReasons?: string[];
  refusalOtherNote?: string;
  schoolClusterActive?: boolean;
  schoolName?: string;
  positiveStudentName?: string;
  schoolCloseContacts?: SchoolCloseContact[];
  isSchoolCloseContactEmr?: boolean;
  sourceSchoolClusterPatientId?: string;
  sourceSchoolContactId?: string;
  sourceSchoolPositiveStudent?: string;
  familyCode?: string;
  familyPin?: string;
  familyPhone?: string;
  hasSmartphone?: boolean;
  householdVerifiedAt?: string | null;
  kaderConsentGiven?: boolean;
  kaderNonMedicalBarrier?: string;
  oatTherapy?: OatTherapyRecord;
  weightKg?: number;
  posyanduId?: string;
  namaPosyandu?: string;
  statusBcg?: BcgStatus;
  riwayatBeratBadan?: WeightHistoryEntry[];
  posyanduMonitoringRequested?: boolean;
  sekolahId?: string;
  namaSekolah?: string;
  jenjangPendidikan?: JenjangPendidikan;
  kelas?: string;
  tipeKasusTbAnak?: TipeKasusTbAnak;
  penjaringanSekolahTriggered?: boolean;
  penjaringanSekolahDate?: string;
  penjaringanSekolahConfirmedDate?: string;
  penjaringanSekolahReadyCount?: number;
  familyMembers: FamilyMember[];
}

export interface KaderInfo {
  rw: RwCode;
  name: string;
  shortName: string;
  phone: string;
  phoneDisplay: string;
  role: string;
}

export type UserRole = 'nakes' | 'kader' | 'posyandu' | 'sekolah' | 'keluarga';

export interface UserAccount {
  username: string;
  password: string;
  role: UserRole;
  name: string;
  shortName?: string;
  title: string;
  rw: RwCode | null;
  sumberJejaring?: SumberJejaring;
  jejaringContactId?: string;
  namaUnit?: string;
  familyPatientId?: string;
  familyCode?: string;
}

export type OutreachLogStatus =
  | 'Menunggu Kunjungan'
  | 'Sudah Dikunjungi - Dijadwalkan ke Puskesmas'
  | 'Selesai - Keluarga Sudah Skrining';

export interface OutreachLog {
  id: string;
  patientId: string;
  patientName: string;
  rw: RwCode;
  kaderName: string;
  sentAt: string;
  targetSummary: string;
  status: OutreachLogStatus;
  notes: string;
  channelType?: 'kader' | 'jejaring';
  sumberJejaring?: SumberJejaring;
  namaUnit?: string;
}

export interface TptEligibilityResult {
  eligible: boolean;
  excludedNotLivingTogether: boolean;
  priority: 1 | 2 | 3 | 4 | 5;
  category: 'Prioritas Utama' | 'Prioritas Tinggi' | 'Perluasan Sasaran' | 'Dikecualikan';
  label: string;
  badgeClass: string;
  alerts: string[];
}

export interface EvaluatedFamilyMember extends FamilyMember {
  eval: TptEligibilityResult;
}

export interface PatientTptStatus {
  isTBConfirmed: boolean;
  warningActive: boolean;
  severity: 'none' | 'safe' | 'warning' | 'critical';
  hasTargets: boolean | null;
  eligibleMembers: EvaluatedFamilyMember[];
  excludedNonTargetMembers: EvaluatedFamilyMember[];
  completedMembers: EvaluatedFamilyMember[];
  onTptMembers: EvaluatedFamilyMember[];
  tuntasMembers: EvaluatedFamilyMember[];
  ltfuMembers: EvaluatedFamilyMember[];
  failedMembers: EvaluatedFamilyMember[];
  stoppedMedicalMembers: EvaluatedFamilyMember[];
  excludedMembers: EvaluatedFamilyMember[];
  pendingMembers: EvaluatedFamilyMember[];
  statusLabel: string;
}

export interface RegimenRecommendation {
  recommended: string;
  summary: string;
}

export interface NextControlInfo {
  dateText: string;
  statusText: string;
  badgeClass: string;
}

export interface CanStartTptResult {
  allowed: boolean;
  reason: string | null;
  blockType?: 'not_eligible' | 'active_tb_oat' | 'pending_diagnostic' | 'referred_hospital';
}

export interface RwStat {
  rw: RwCode;
  kasusIndeks: number;
  totalSasaran: number;
  sudahTPT: number;
  belumTPT: number;
  eksklusiTB: number;
  sudahEdukasi: number;
  warningAktif: number;
  cakupanPct: number;
  isPriorityZone: boolean;
}

export interface JejaringStat {
  sumber: SumberJejaring;
  shortLabel: string;
  kasusIndeks: number;
  totalSasaran: number;
  sudahTPT: number;
  belumTPT: number;
  cakupanPct: number;
}

export interface RefusalByJejaringStat {
  sumber: SumberJejaring;
  shortLabel: string;
  totalKasus: number;
  kasusMenolak: number;
  persentaseMenolak: number;
  alasanDominan: string;
  jumlahAlasanDominan: number;
  rwBreakdown: { rw: RwCode; jumlah: number }[];
}

export interface RefusalByRwStat {
  rw: RwCode;
  totalKasus: number;
  kasusMenolak: number;
  persentaseMenolak: number;
  alasanDominan: string;
  jumlahAlasanDominan: number;
  kaderName: string;
  kaderShortName: string;
  kaderPhone: string;
}

export interface TptOutcomeSummary {
  totalInitiatedOrDone: number;
  onTpt: number;
  onTptPct: number;
  completed: number;
  completedPct: number;
  ltfu: number;
  ltfuPct: number;
  failedActiveTb: number;
  failedActiveTbPct: number;
  stoppedMedical: number;
  stoppedMedicalPct: number;
}

export interface ReturnedReferralNotification {
  patientId: string;
  patientName: string;
  rw: RwCode;
  memberId: string;
  memberName: string;
  hospitalLabel: string;
  returnedAt: string;
  specialistRecommendation: string;
}

export interface SchoolClusterNotification {
  patientId: string;
  patientName: string;
  rw: RwCode;
  schoolName: string;
  positiveStudentName: string;
  totalSchoolContacts: number;
  pendingSchoolContacts: number;
}

export interface BarrierStat {
  reason: string;
  shortReason: string;
  jumlah: number;
}

export interface PieDatum {
  name: string;
  value: number;
  color: string;
}

export interface SideEffectReportItem {
  patientId: string;
  patientName: string;
  rw: RwCode;
  memberId: string;
  memberName: string;
  memberAge: number;
  regimen: string;
  mild: string[];
  severe: string[];
  isSevere: boolean;
  reportedAt: string;
  reportedBy: string;
  notes: string;
}

export interface ScheduledVisitItem extends IndexPatient {
  isNoShow: boolean;
}

export interface DashboardAnalytics {
  totalTbPatients: number;
  allTbPatientsCount: number;
  totalTargets: number;
  effectiveTargets: number;
  totalTptGiven: number;
  totalExcludedTB: number;
  totalPending: number;
  totalEducated: number;
  activeWarningsCount: number;
  pctTptGiven: number;
  pctPending: number;
  pctEducated: number;
  rwStats: RwStat[];
  pieData: PieDatum[];
  scheduledVisits: ScheduledVisitItem[];
  barrierCounts: BarrierStat[];
  totalRefusalCases: number;
  refusalPct: number;
  totalRefusalIndividuals: number;
  refusalByJejaring: RefusalByJejaringStat[];
  refusalByRw: RefusalByRwStat[];
  tptOutcomeStats: TptOutcomeSummary;
  returnedReferrals: ReturnedReferralNotification[];
  activeReferralsCount: number;
  schoolClusters: SchoolClusterNotification[];
  stratifiedSchoolClusters: SchoolClusterStratifiedGroup[];
  posyanduBalitaGroups: PosyanduGroupSummary[];
  jejaringStats: JejaringStat[];
  sideEffectReports: SideEffectReportItem[];
  familyCriticalAlerts: FamilySymptomAlert[];
  lowStockAlerts: PmoStockAlertItem[];
  missedTodayPmo: PmoStockAlertItem[];
  noSmartphoneFamilies: IndexPatient[];
}

export type ToastType = 'success' | 'warning' | 'error';

export interface ToastNotification {
  id: number;
  message: string;
  type: ToastType;
}

export type NakesTab = 'dashboard' | 'patients' | 'interventions' | 'reports';

export type KaderTab = 'today' | 'completed';

export interface NakesNavSnapshot {
  activeTab: NakesTab;
  selectedPatientId: string | null;
  dashboardRwFilter: RwCode | 'ALL';
  patientRwFilter: RwCode | 'ALL';
  patientJejaringFilter: SumberJejaring | 'ALL';
  patientStatusFilter: 'ALL' | 'WARNING' | 'SAFE';
  patientSearch: string;
  interventionRwFilter: RwCode | 'ALL';
  interventionSubTab: 'kader' | 'jejaring';
}

export interface SideEffectModalTarget {
  patientId: string;
  memberId: string;
  memberName: string;
}

export interface WhatsAppModalTarget {
  patient: IndexPatient;
  channel: 'kader' | 'jejaring';
  jejaringContact?: JejaringContact;
}

export interface DraftKaderFamilyMember extends Omit<FamilyMember, 'age'> {
  age: number | string;
}

export interface NewGeneXpertForm {
  name: string;
  rmNumber: string;
  age: string;
  gender: Gender;
  rw: RwCode;
  address: string;
  geneXpertResult: GeneXpertResult;
  sumberJejaring: SumberJejaring;
  jejaringContactId: string;
  weightKg?: string;
  posyanduId?: string;
  namaPosyandu?: string;
  statusBcg?: BcgStatus;
  sekolahId?: string;
  namaSekolah?: string;
  jenjangPendidikan?: JenjangPendidikan;
  kelas?: string;
  tipeKasusTbAnak?: TipeKasusTbAnak;
}

export interface NewFamilyMemberForm {
  name: string;
  age: string;
  relation: string;
  livesTogether: boolean;
  livedTogetherLast3Months: boolean;
  riskFactor: RiskFactor;
  weightKg?: string;
  posyanduId?: string;
  namaPosyandu?: string;
  statusBcg?: BcgStatus;
  sekolahId?: string;
  namaSekolah?: string;
  jenjangPendidikan?: JenjangPendidikan;
  kelas?: string;
}

export interface NewJejaringFindingForm {
  indexName: string;
  indexAge: string;
  indexGender: Gender;
  rw: RwCode;
  address: string;
  geneXpertResult: GeneXpertResult;
  contactName: string;
  contactAge: string;
  contactRelation: string;
  notes: string;
}

export interface NewSchoolCloseContactForm {
  name: string;
  age: string;
  className: string;
  exposureType: SchoolExposureType;
  alamatRumah: string;
  isWilayahCiracas: boolean;
  rw: RwCode | '';
  riskFactor: RiskFactor;
  hasCoughOrSymptoms: boolean;
}
