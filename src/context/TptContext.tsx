'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DATA_SCHEMA_VERSION,
  FAMILY_SYMPTOM_TRIAGE_OPTIONS,
  getInitialOutreachLogs,
  getInitialPatients,
  JEJARING_CONTACTS,
  KADER_DIRECTORY,
  STORAGE_KEYS,
  USER_ACCOUNTS,
} from '@/data/mockData';
import type {
  AdherenceLogEntry,
  BcgStatus,
  DashboardAnalytics,
  DiagnosticEvaluationResult,
  DraftKaderFamilyMember,
  FamilyMember,
  FamilySymptomAlert,
  FamilySymptomTriageId,
  FieldHealthConditionId,
  HospitalDestination,
  IndexPatient,
  JejaringContact,
  JenjangPendidikan,
  NakesNavSnapshot,
  NakesTab,
  NewFamilyMemberForm,
  NewGeneXpertForm,
  NewJejaringFindingForm,
  NewSchoolCloseContactForm,
  OutreachLog,
  OutreachLogStatus,
  RwCode,
  SchoolCloseContact,
  SideEffectModalTarget,
  SumberJejaring,
  ToastNotification,
  ToastType,
  TptOutcomeStatus,
  TptProgressStage,
  UserAccount,
  WeightHistoryEntry,
  WeightRecorderRole,
} from '@/types/tpt';
import {
  buildJejaringWhatsAppMessage,
  buildSchoolKaderWhatsAppMessage,
  buildWhatsAppMessage,
  canStartTpt,
  checkDoseAdjustmentAlert,
  computeDashboardAnalytics,
  evaluatePatientTPTStatus,
  evaluateTptEligibility,
  evaluateWeightFaltering,
  getDefaultTotalDosesForRegimen,
  getEffectiveDiagnosticResult,
  getEffectiveTptStatus,
  getPatientJejaringContact,
  getRegimenRecommendation,
  getSafeRegimen,
  getTodayDateStr,
  getTptOutcomeLabel,
  hasActiveTbSymptoms,
  isTbRoCase,
} from '@/utils/tptEngine';

interface TptContextValue {
  isHydrated: boolean;
  currentUser: UserAccount | null;
  patients: IndexPatient[];
  outreachLogs: OutreachLog[];
  toast: ToastNotification | null;
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: () => void;

  // Navigasi & History Stack Nakes
  activeTab: NakesTab;
  selectedPatientId: string | null;
  dashboardRwFilter: RwCode | 'ALL';
  setDashboardRwFilter: React.Dispatch<React.SetStateAction<RwCode | 'ALL'>>;
  patientRwFilter: RwCode | 'ALL';
  setPatientRwFilter: React.Dispatch<React.SetStateAction<RwCode | 'ALL'>>;
  patientJejaringFilter: SumberJejaring | 'ALL';
  setPatientJejaringFilter: React.Dispatch<React.SetStateAction<SumberJejaring | 'ALL'>>;
  patientStatusFilter: 'ALL' | 'WARNING' | 'SAFE';
  setPatientStatusFilter: React.Dispatch<React.SetStateAction<'ALL' | 'WARNING' | 'SAFE'>>;
  patientSearch: string;
  setPatientSearch: React.Dispatch<React.SetStateAction<string>>;
  interventionRwFilter: RwCode | 'ALL';
  setInterventionRwFilter: React.Dispatch<React.SetStateAction<RwCode | 'ALL'>>;
  interventionSubTab: 'kader' | 'jejaring';
  setInterventionSubTab: React.Dispatch<React.SetStateAction<'kader' | 'jejaring'>>;
  canGoBackNakes: boolean;
  navigateNakesTab: (tab: NakesTab, clearPatient?: boolean) => void;
  openPatientDetail: (patientId: string) => void;
  jumpToRwPatients: (rw: RwCode) => void;
  jumpToRwInterventions: (rw: RwCode) => void;
  goBackNakes: () => void;

  // Analitik & Selector
  analytics: DashboardAnalytics;
  selectedPatient: IndexPatient | null;

  // Auth
  login: (username: string, password: string) => { ok: boolean; error?: string };
  quickDemoLogin: (username: string) => void;
  loginFamilyByCodePin: (
    familyCode: string,
    pin: string
  ) => { ok: boolean; patientId?: string; error?: string };
  quickDemoFamilyLogin: (familyCode?: string) => void;
  logout: () => void;

  // Aksi Data Pasien & Keluarga
  createGeneXpertPatient: (form: NewGeneXpertForm) => IndexPatient | null;
  createJejaringFinding: (form: NewJejaringFindingForm) => IndexPatient | null;
  addFamilyMember: (patientId: string, form: NewFamilyMemberForm) => boolean;
  updatePatientEducation: (
    patientId: string,
    updates: Partial<
      Pick<
        IndexPatient,
        | 'educated'
        | 'kaderEducated'
        | 'educationDate'
        | 'educationNotes'
        | 'refusedTPT'
        | 'refusalReasons'
        | 'refusalOtherNote'
      >
    >,
    notifyMessage?: string
  ) => void;
  updatePatientFields: (patientId: string, updates: Partial<IndexPatient>) => void;
  toggleRefusalReason: (patientId: string, reason: string) => void;
  updateFamilyMember: (
    patientId: string,
    memberId: string,
    updater: (member: FamilyMember) => Partial<FamilyMember>,
    notifyMessage?: string
  ) => void;
  updateMemberTptOutcome: (
    patientId: string,
    memberId: string,
    status: TptOutcomeStatus,
    options?: {
      progress?: TptProgressStage;
      stopReason?: string;
      regimen?: string;
      startDate?: string;
    }
  ) => void;

  // Rujukan RS & Rujuk Balik
  referMemberToHospital: (
    patientId: string,
    memberId: string,
    payload: {
      hospitalName: HospitalDestination;
      customHospitalName?: string;
      reason: string;
      referredAt: string;
    }
  ) => void;
  recordHospitalReturnStable: (
    patientId: string,
    memberId: string,
    payload: {
      returnedAt: string;
      specialistRecommendation: string;
    }
  ) => void;

  // Klaster Sekolah & Kontak Erat Sekolah
  addSchoolCloseContact: (
    patientId: string,
    studentMemberId: string,
    form: NewSchoolCloseContactForm
  ) => boolean;
  updateSchoolCloseContact: (
    patientId: string,
    contactId: string,
    updater: (contact: SchoolCloseContact) => Partial<SchoolCloseContact>,
    notifyMessage?: string
  ) => void;

  // Aksi Khusus Kader RW & Jejaring
  saveKaderVerification: (patientId: string, draftMembers: DraftKaderFamilyMember[]) => void;
  saveKaderScheduleAndEdu: (
    patientId: string,
    updates: Partial<
      Pick<
        IndexPatient,
        | 'kaderEducated'
        | 'plannedVisitDate'
        | 'plannedVisitNotes'
        | 'refusedTPT'
        | 'refusalReasons'
        | 'refusalOtherNote'
      >
    >
  ) => void;

  // Efek Samping
  saveSideEffectReport: (
    target: SideEffectModalTarget,
    draft: { mild: string[]; severe: string[]; notes: string }
  ) => void;

  // Log Outreach WA Kader & PIC Jejaring
  recordOutreachLog: (patient: IndexPatient) => void;
  sendWhatsAppToKader: (patient: IndexPatient, customText?: string) => void;
  sendWhatsAppToKaderByRw: (
    rw: RwCode,
    payload: {
      schoolName?: string;
      positiveStudentName?: string;
      contactName: string;
      contactClass?: string;
      contactAddress?: string;
      linkedPatientId?: string;
      customMessage?: string;
    }
  ) => void;
  recordJejaringOutreach: (patient: IndexPatient, pic?: JejaringContact) => void;
  sendWhatsAppToJejaring: (
    patient: IndexPatient,
    pic?: JejaringContact,
    customText?: string
  ) => void;
  updateOutreachLogStatus: (logId: string, newStatus: OutreachLogStatus) => void;

  // Privasi-by-Design (Informed Consent & Jalur Gadget) + Portal Keluarga PMO
  toggleKaderConsent: (patientId: string, consent: boolean) => void;
  toggleHasSmartphone: (patientId: string, hasSmartphone: boolean) => void;
  saveFamilySelfVerification: (
    patientId: string,
    payload: {
      indexWeightKg?: number;
      members: {
        id?: string;
        name: string;
        age: number;
        relation: string;
        livesTogether: boolean;
        weightKg?: number;
        posyanduId?: string;
        namaPosyandu?: string;
        statusBcg?: BcgStatus;
        sekolahId?: string;
        namaSekolah?: string;
        jenjangPendidikan?: JenjangPendidikan;
        kelas?: string;
      }[];
      plannedVisitDate: string;
      plannedVisitNotes?: string;
    }
  ) => void;
  recordFamilyMedicationTaken: (patientId: string, targetId: 'INDEX_OAT' | string) => void;
  reportFamilySymptomTriage: (
    patientId: string,
    targetId: 'INDEX_OAT' | string,
    symptomId: FamilySymptomTriageId,
    notes?: string
  ) => FamilySymptomAlert | null;
  resolveFamilySymptomAlert: (patientId: string, targetId: 'INDEX_OAT' | string) => void;
  saveKaderNeutralTicket: (
    patientId: string,
    payload: {
      members: { id?: string; name: string; age: number; relation: string; livesTogether: boolean }[];
      plannedVisitDate: string;
      nonMedicalBarrier: string;
      notes: string;
    }
  ) => void;

  // Pelacakan Posyandu (Balita, BB, BCG) & Penjaringan Klaster Sekolah
  recordPosyanduWeighing: (
    patientId: string,
    memberId: 'INDEX' | string,
    payload: {
      beratKg: number;
      statusBcg?: BcgStatus;
      catatan?: string;
      dicatatOleh?: WeightRecorderRole;
      posyanduId?: string;
      namaPosyandu?: string;
    }
  ) => void;
  requestPosyanduMonitoring: (
    patientId: string,
    memberId: 'INDEX' | string,
    posyanduInfo?: { posyanduId?: string; namaPosyandu?: string }
  ) => void;
  triggerSchoolPenjaringan: (namaSekolah: string, kelasList: string[], targetDate?: string) => void;
  confirmSchoolPenjaringan: (
    namaSekolah: string,
    payload: { confirmedDate: string; readyCount: number; notes?: string }
  ) => void;

  // Reset Demo Data
  resetDemoData: () => void;
}

const TptContext = createContext<TptContextValue | undefined>(undefined);

function getNowTimestampStr(): string {
  const now = new Date();
  return `${getTodayDateStr()} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

function normalizePatient(raw: IndexPatient): IndexPatient {
  const sumberJejaring = raw.sumberJejaring || 'Puskesmas Induk';
  const resolvedPic = getPatientJejaringContact({
    sumberJejaring,
    jejaringContactId: raw.jejaringContactId,
  });

  const normalizedMembers: FamilyMember[] = Array.isArray(raw.familyMembers)
    ? raw.familyMembers.map((m): FamilyMember => {
        const diag: DiagnosticEvaluationResult = m.excludedActiveTB
          ? 'positive_active_tb'
          : m.diagnosticResult || 'pending';
        const effectiveTpt = getEffectiveTptStatus({
          ...m,
          diagnosticResult: diag,
          excludedActiveTB: diag === 'positive_active_tb',
        });
        const totalDoses = m.totalDoses || getDefaultTotalDosesForRegimen(m.tptRegimen || '3HP');
        const currentDose = m.currentDose ?? (effectiveTpt === 'completed' ? totalDoses : effectiveTpt === 'on_tpt' ? 3 : 0);
        const remainingStock =
          m.remainingStock !== undefined
            ? m.remainingStock
            : effectiveTpt === 'completed'
            ? 0
            : Math.max(totalDoses - currentDose, 0);

        return {
          ...m,
          healthConditions: (Array.isArray(m.healthConditions) && m.healthConditions.length > 0
            ? m.healthConditions
            : ['Sehat']) as FieldHealthConditionId[],
          livedTogetherLast3Months: Boolean(m.livedTogetherLast3Months),
          diagnosticResult: diag,
          excludedActiveTB: diag === 'positive_active_tb',
          tptStatus: effectiveTpt,
          tptGiven: effectiveTpt === 'on_tpt' || effectiveTpt === 'completed',
          currentDose,
          totalDoses,
          remainingStock,
          adherenceLogs: Array.isArray(m.adherenceLogs) ? m.adherenceLogs : [],
          symptoms: m.symptoms || {
            cough2Weeks: false,
            fever: false,
            weightLoss: false,
            nightSweats: false,
          },
        };
      })
    : [];

  const hasPositiveStudent =
    sumberJejaring === 'Sekolah / UKS' &&
    normalizedMembers.some((m) => m.diagnosticResult === 'positive_active_tb');

  const normalizedSchoolContacts: SchoolCloseContact[] = Array.isArray(raw.schoolCloseContacts)
    ? raw.schoolCloseContacts.map((sc) => ({
        ...sc,
        alamatRumah: sc.alamatRumah || '',
        isWilayahCiracas: Boolean(sc.isWilayahCiracas),
        rw: sc.rw || '',
      }))
    : [];

  const numericSuffix = raw.id.replace(/[^0-9]/g, '').slice(-2) || '01';
  const defaultCode = `CIRACAS-${numericSuffix.padStart(2, '0')}`;
  const isRO = isTbRoCase(raw.geneXpertResult);

  return {
    ...raw,
    sumberJejaring,
    jejaringContactId: raw.jejaringContactId || resolvedPic.id,
    lastContactedJejaringAt: raw.lastContactedJejaringAt || '',
    refusedTPT: Boolean(raw.refusedTPT),
    refusalReasons: Array.isArray(raw.refusalReasons) ? raw.refusalReasons : [],
    refusalOtherNote: raw.refusalOtherNote || '',
    schoolClusterActive: Boolean(raw.schoolClusterActive || hasPositiveStudent),
    schoolName: raw.schoolName || (sumberJejaring === 'Sekolah / UKS' ? resolvedPic.namaUnit : ''),
    schoolCloseContacts: normalizedSchoolContacts,
    familyCode: raw.familyCode || defaultCode,
    familyPin: raw.familyPin || '1234',
    familyPhone: raw.familyPhone || '6281299001101',
    hasSmartphone: raw.hasSmartphone !== undefined ? Boolean(raw.hasSmartphone) : true,
    householdVerifiedAt: raw.householdVerifiedAt !== undefined ? raw.householdVerifiedAt : null,
    kaderConsentGiven: Boolean(raw.kaderConsentGiven),
    kaderNonMedicalBarrier: raw.kaderNonMedicalBarrier || '',
    oatTherapy:
      raw.oatTherapy ||
      (raw.isSchoolCloseContactEmr
        ? undefined
        : {
            regimen: isRO ? 'Paduan OAT TB RO (BPaLM / Jangka Pendek)' : '2HRZE / 4HR (KDT Dewasa)',
            phase: 'Fase Intensif',
            currentDose: 14,
            totalDoses: 180,
            remainingStock: 16,
            weightKg: 55,
            adherenceLogs: [],
            lastSymptomAlert: null,
          }),
    familyMembers: normalizedMembers,
  };
}

function normalizeSchoolNameKey(name?: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function migratePatientsToLatestSchema(saved: IndexPatient[]): IndexPatient[] {
  const seedList = getInitialPatients();
  const seedMap = new Map(seedList.map((sp) => [sp.id, sp]));
  const existingIds = new Set(saved.map((p) => p.id));

  const enrichedSaved = saved.map((p) => {
    const seed = seedMap.get(p.id);
    if (!seed) return normalizePatient(p);

    const seedMemberMap = new Map(seed.familyMembers.map((m) => [m.id, m]));
    const mergedMembers = (p.familyMembers || []).map((m) => {
      const sm = seedMemberMap.get(m.id);
      if (!sm) return m;
      return {
        ...m,
        weightKg: m.weightKg ?? sm.weightKg,
        posyanduId: m.posyanduId ?? sm.posyanduId,
        namaPosyandu: m.namaPosyandu ?? sm.namaPosyandu,
        statusBcg: m.statusBcg ?? sm.statusBcg,
        riwayatBeratBadan:
          Array.isArray(m.riwayatBeratBadan) && m.riwayatBeratBadan.length > 0
            ? m.riwayatBeratBadan
            : sm.riwayatBeratBadan,
        posyanduMonitoringRequested:
          m.posyanduMonitoringRequested ?? sm.posyanduMonitoringRequested,
        sekolahId: m.sekolahId ?? sm.sekolahId,
        namaSekolah: m.namaSekolah ?? sm.namaSekolah,
        jenjangPendidikan: m.jenjangPendidikan ?? sm.jenjangPendidikan,
        kelas: m.kelas ?? sm.kelas,
        tipeKasusTbAnak: m.tipeKasusTbAnak ?? sm.tipeKasusTbAnak,
        penjaringanSekolahTriggered:
          m.penjaringanSekolahTriggered ?? sm.penjaringanSekolahTriggered,
        penjaringanSekolahDate: m.penjaringanSekolahDate ?? sm.penjaringanSekolahDate,
      };
    });

    return normalizePatient({
      ...p,
      weightKg: p.weightKg ?? seed.weightKg,
      posyanduId: p.posyanduId ?? seed.posyanduId,
      namaPosyandu: p.namaPosyandu ?? seed.namaPosyandu,
      statusBcg: p.statusBcg ?? seed.statusBcg,
      riwayatBeratBadan:
        Array.isArray(p.riwayatBeratBadan) && p.riwayatBeratBadan.length > 0
          ? p.riwayatBeratBadan
          : seed.riwayatBeratBadan,
      posyanduMonitoringRequested:
        p.posyanduMonitoringRequested ?? seed.posyanduMonitoringRequested,
      sekolahId: p.sekolahId ?? seed.sekolahId,
      namaSekolah: p.namaSekolah ?? seed.namaSekolah,
      jenjangPendidikan: p.jenjangPendidikan ?? seed.jenjangPendidikan,
      kelas: p.kelas ?? seed.kelas,
      tipeKasusTbAnak: p.tipeKasusTbAnak ?? seed.tipeKasusTbAnak,
      penjaringanSekolahTriggered:
        p.penjaringanSekolahTriggered ?? seed.penjaringanSekolahTriggered,
      penjaringanSekolahDate: p.penjaringanSekolahDate ?? seed.penjaringanSekolahDate,
      penjaringanSekolahConfirmedDate:
        p.penjaringanSekolahConfirmedDate ?? seed.penjaringanSekolahConfirmedDate,
      penjaringanSekolahReadyCount:
        p.penjaringanSekolahReadyCount ?? seed.penjaringanSekolahReadyCount,
      familyMembers: mergedMembers,
    });
  });

  // Tambahkan data skenario baru dari seed yang belum ada di cache browser lama
  const missingSeeds = seedList
    .filter((sp) => !existingIds.has(sp.id))
    .map(normalizePatient);

  return [...enrichedSaved, ...missingSeeds];
}

export function TptProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [patients, setPatients] = useState<IndexPatient[]>([]);
  const [outreachLogs, setOutreachLogs] = useState<OutreachLog[]>([]);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const [activeTab, setActiveTab] = useState<NakesTab>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [dashboardRwFilter, setDashboardRwFilter] = useState<RwCode | 'ALL'>('ALL');
  const [patientRwFilter, setPatientRwFilter] = useState<RwCode | 'ALL'>('ALL');
  const [patientJejaringFilter, setPatientJejaringFilter] = useState<SumberJejaring | 'ALL'>('ALL');
  const [patientStatusFilter, setPatientStatusFilter] = useState<'ALL' | 'WARNING' | 'SAFE'>('ALL');
  const [patientSearch, setPatientSearch] = useState('');
  const [interventionRwFilter, setInterventionRwFilter] = useState<RwCode | 'ALL'>('ALL');
  const [interventionSubTab, setInterventionSubTab] = useState<'kader' | 'jejaring'>('kader');
  const [navHistory, setNavHistory] = useState<NakesNavSnapshot[]>([]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 4200);
  }, []);

  const currentNavSnapshot = useCallback(
    (): NakesNavSnapshot => ({
      activeTab,
      selectedPatientId,
      dashboardRwFilter,
      patientRwFilter,
      patientJejaringFilter,
      patientStatusFilter,
      patientSearch,
      interventionRwFilter,
      interventionSubTab,
    }),
    [
      activeTab,
      selectedPatientId,
      dashboardRwFilter,
      patientRwFilter,
      patientJejaringFilter,
      patientStatusFilter,
      patientSearch,
      interventionRwFilter,
      interventionSubTab,
    ]
  );

  const pushNavHistory = useCallback(() => {
    const snap = currentNavSnapshot();
    setNavHistory((prev) => [...prev.slice(-24), snap]);
  }, [currentNavSnapshot]);

  const navigateNakesTab = useCallback(
    (tab: NakesTab, clearPatient = true) => {
      if (tab === activeTab && (!clearPatient || selectedPatientId === null)) return;
      pushNavHistory();
      setActiveTab(tab);
      if (clearPatient) setSelectedPatientId(null);
    },
    [activeTab, selectedPatientId, pushNavHistory]
  );

  const openPatientDetail = useCallback(
    (patientId: string) => {
      if (activeTab === 'patients' && selectedPatientId === patientId) return;
      pushNavHistory();
      setSelectedPatientId(patientId);
      setActiveTab('patients');
    },
    [activeTab, selectedPatientId, pushNavHistory]
  );

  const jumpToRwPatients = useCallback(
    (rw: RwCode) => {
      pushNavHistory();
      setPatientRwFilter(rw);
      setSelectedPatientId(null);
      setActiveTab('patients');
    },
    [pushNavHistory]
  );

  const jumpToRwInterventions = useCallback(
    (rw: RwCode) => {
      pushNavHistory();
      setInterventionRwFilter(rw);
      setInterventionSubTab('kader');
      setSelectedPatientId(null);
      setActiveTab('interventions');
    },
    [pushNavHistory]
  );

  const goBackNakes = useCallback(() => {
    setNavHistory((prev) => {
      if (prev.length === 0) {
        if (selectedPatientId !== null) {
          setSelectedPatientId(null);
        } else if (activeTab !== 'dashboard') {
          setActiveTab('dashboard');
        }
        return prev;
      }
      const last = prev[prev.length - 1];
      setActiveTab(last.activeTab);
      setSelectedPatientId(last.selectedPatientId);
      setDashboardRwFilter(last.dashboardRwFilter);
      setPatientRwFilter(last.patientRwFilter);
      setPatientJejaringFilter(last.patientJejaringFilter);
      setPatientStatusFilter(last.patientStatusFilter);
      setPatientSearch(last.patientSearch);
      setInterventionRwFilter(last.interventionRwFilter);
      setInterventionSubTab(last.interventionSubTab);
      return prev.slice(0, -1);
    });
  }, [activeTab, selectedPatientId]);

  const canGoBackNakes =
    navHistory.length > 0 || selectedPatientId !== null || activeTab !== 'dashboard';

  // Hydrate cleanly from localStorage on client mount dengan proteksi migrasi skema
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    queueMicrotask(() => {
      if (!active || typeof window === 'undefined') return;
      try {
        const storedVersionRaw = window.localStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION);
        const storedVersion = storedVersionRaw ? Number(storedVersionRaw) : 0;
        const savedPatients = window.localStorage.getItem(STORAGE_KEYS.PATIENTS);
        if (savedPatients) {
          const parsed = JSON.parse(savedPatients) as IndexPatient[];
          if (Array.isArray(parsed)) {
            const migrated =
              storedVersion < DATA_SCHEMA_VERSION
                ? migratePatientsToLatestSchema(parsed)
                : parsed.map(normalizePatient);
            setPatients(migrated);
            if (storedVersion < DATA_SCHEMA_VERSION) {
              window.localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(migrated));
              window.localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(DATA_SCHEMA_VERSION));
            }
          } else {
            const fresh = getInitialPatients().map(normalizePatient);
            setPatients(fresh);
            window.localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(DATA_SCHEMA_VERSION));
          }
        } else {
          const fresh = getInitialPatients().map(normalizePatient);
          setPatients(fresh);
          window.localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(DATA_SCHEMA_VERSION));
        }
      } catch {
        setPatients(getInitialPatients().map(normalizePatient));
      }

      try {
        const savedLogs = window.localStorage.getItem(STORAGE_KEYS.OUTREACH_LOGS);
        if (savedLogs) {
          const parsedLogs = JSON.parse(savedLogs) as OutreachLog[];
          setOutreachLogs(Array.isArray(parsedLogs) ? parsedLogs : getInitialOutreachLogs());
        } else {
          setOutreachLogs(getInitialOutreachLogs());
        }
      } catch {
        setOutreachLogs(getInitialOutreachLogs());
      }

      try {
        const savedSession = window.localStorage.getItem(STORAGE_KEYS.SESSION);
        if (savedSession) {
          setCurrentUser(JSON.parse(savedSession) as UserAccount);
        }
      } catch {
        setCurrentUser(null);
      }

      setIsHydrated(true);
    });

    return () => {
      active = false;
    };
  }, []);

  // Persistensi ke localStorage setelah terhidrasi
  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
    } catch {
      // Abaikan kuota storage penuh
    }
  }, [patients, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.OUTREACH_LOGS, JSON.stringify(outreachLogs));
    } catch {
      // Abaikan kuota storage penuh
    }
  }, [outreachLogs, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;
    try {
      if (currentUser) {
        window.localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    } catch {
      // Abaikan kuota storage penuh
    }
  }, [currentUser, isHydrated]);

  // Sinkronisasi dua arah antar tab
  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PATIENTS && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as IndexPatient[];
          if (Array.isArray(parsed)) {
            setPatients(parsed.map(normalizePatient));
            showToast('Data SI-PITA CIRACAS diperbarui otomatis dari tab lain.', 'success');
          }
        } catch {
          // Abaikan JSON invalid
        }
      } else if (e.key === STORAGE_KEYS.OUTREACH_LOGS && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as OutreachLog[];
          if (Array.isArray(parsed)) {
            setOutreachLogs(parsed);
          }
        } catch {
          // Abaikan JSON invalid
        }
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, [isHydrated, showToast]);

  const analytics = useMemo(
    () => computeDashboardAnalytics(patients, dashboardRwFilter),
    [patients, dashboardRwFilter]
  );

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  const login = useCallback(
    (username: string, password: string) => {
      const found = USER_ACCOUNTS.find(
        (u) =>
          u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
      );
      if (!found) {
        return {
          ok: false,
          error:
            'Username atau kata sandi tidak sesuai. Gunakan tombol Akun Demo Cepat di bawah.',
        };
      }
      setCurrentUser(found);
      setSelectedPatientId(null);
      setNavHistory([]);
      setActiveTab('dashboard');
      showToast(`Selamat datang, ${found.name}!`, 'success');
      return { ok: true };
    },
    [showToast]
  );

  const quickDemoLogin = useCallback(
    (username: string) => {
      const found = USER_ACCOUNTS.find((u) => u.username === username);
      if (!found) return;
      setCurrentUser(found);
      setSelectedPatientId(null);
      setNavHistory([]);
      setActiveTab('dashboard');
      showToast(`Masuk sebagai ${found.name} (${found.title})`, 'success');
    },
    [showToast]
  );

  const loginFamilyByCodePin = useCallback(
    (familyCode: string, pin: string): { ok: boolean; patientId?: string; error?: string } => {
      const codeNorm = familyCode.trim().toUpperCase();
      const pinNorm = pin.trim();
      const matched = patients.find(
        (p) => (p.familyCode || '').toUpperCase() === codeNorm && (p.familyPin || '1234') === pinNorm
      );
      if (!matched) {
        return {
          ok: false,
          error: 'Kode Keluarga atau PIN 4 angka tidak cocok. Untuk demo gunakan CIRACAS-01 & PIN 1234.',
        };
      }
      setCurrentUser({
        username: `keluarga_${matched.familyCode}`,
        password: '',
        role: 'keluarga',
        name: `Keluarga ${matched.name}`,
        shortName: matched.name,
        title: `Portal PMO Mandiri (${matched.familyCode})`,
        rw: matched.rw,
        familyPatientId: matched.id,
        familyCode: matched.familyCode,
      });
      showToast(`Selamat datang di Portal Keluarga ${matched.name}!`, 'success');
      return { ok: true, patientId: matched.id };
    },
    [patients, showToast]
  );

  const quickDemoFamilyLogin = useCallback(
    (familyCode = 'CIRACAS-01') => {
      const matched =
        patients.find((p) => (p.familyCode || '').toUpperCase() === familyCode.toUpperCase()) ||
        patients[0];
      if (!matched) return;
      setCurrentUser({
        username: `keluarga_${matched.familyCode || 'CIRACAS-01'}`,
        password: '',
        role: 'keluarga',
        name: `Keluarga ${matched.name}`,
        shortName: matched.name,
        title: `Portal PMO Mandiri (${matched.familyCode || 'CIRACAS-01'})`,
        rw: matched.rw,
        familyPatientId: matched.id,
        familyCode: matched.familyCode || 'CIRACAS-01',
      });
      showToast(`Masuk Demo Portal Keluarga ${matched.name} (${matched.familyCode || 'CIRACAS-01'})`, 'success');
    },
    [patients, showToast]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    setSelectedPatientId(null);
    setNavHistory([]);
    showToast('Anda telah keluar dari SI-PITA CIRACAS.', 'success');
  }, [showToast]);

  const createGeneXpertPatient = useCallback(
    (form: NewGeneXpertForm): IndexPatient | null => {
      const ageNum = Number(form.age);
      if (!form.name.trim() || !form.age || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
        showToast('Mohon lengkapi nama dan usia pasien (0–120 tahun) dengan benar.', 'error');
        return null;
      }

      const nextNum = String(patients.length + 1).padStart(3, '0');
      const newId = `TB-2026-${nextNum}`;
      const todayStr = getTodayDateStr();
      const sumber = form.sumberJejaring || 'Puskesmas Induk';
      const resolvedPic = getPatientJejaringContact({
        sumberJejaring: sumber,
        jejaringContactId: form.jejaringContactId,
      });

      const parsedWeight =
        form.weightKg && !Number.isNaN(Number(form.weightKg)) && Number(form.weightKg) > 0
          ? Number(form.weightKg)
          : undefined;
      const initialWeightHistory: WeightHistoryEntry[] | undefined = parsedWeight
        ? [
            {
              id: `WH-IDX-${Date.now()}`,
              tanggal: todayStr,
              beratKg: parsedWeight,
              dicatatOleh: 'Nakes',
              catatan: 'Pengukuran awal saat input GeneXpert/diagnosis.',
            },
          ]
        : undefined;

      const resolvedPosyandu =
        ageNum < 5 && form.posyanduId && form.posyanduId !== 'MANUAL'
          ? JEJARING_CONTACTS.find((c) => c.id === form.posyanduId)
          : undefined;
      const finalNamaPosyandu =
        ageNum < 5
          ? resolvedPosyandu?.namaUnit || form.namaPosyandu?.trim() || undefined
          : undefined;
      const resolvedSekolah =
        ageNum >= 4 && ageNum <= 18 && form.sekolahId && form.sekolahId !== 'MANUAL'
          ? JEJARING_CONTACTS.find((c) => c.id === form.sekolahId)
          : undefined;
      const finalNamaSekolah =
        ageNum >= 4 && ageNum <= 18
          ? resolvedSekolah?.namaUnit || form.namaSekolah?.trim() || (sumber === 'Sekolah / UKS' ? resolvedPic.namaUnit : undefined)
          : undefined;

      const newPatient: IndexPatient = {
        id: newId,
        rmNumber: form.rmNumber.trim() || `RM-015${Math.floor(300 + Math.random() * 699)}`,
        name: form.name.trim(),
        age: ageNum,
        gender: form.gender,
        rw: form.rw,
        address: form.address.trim() || `Wilayah ${form.rw}, Ciracas`,
        diagnosisDate: todayStr,
        geneXpertResult: form.geneXpertResult,
        sumberJejaring: sumber,
        jejaringContactId: resolvedPic.id,
        lastContactedJejaringAt: '',
        educated: false,
        educationDate: '',
        educationNotes: '',
        kkSyncStatus: 'Simulasi Terhubung (Dukcapil/RM)',
        fieldVerified: false,
        fieldVerifiedAt: '',
        fieldVerifiedBy: '',
        kaderEducated: false,
        plannedVisitDate: '',
        plannedVisitNotes: '',
        refusedTPT: false,
        refusalReasons: [],
        refusalOtherNote: '',
        schoolClusterActive: false,
        schoolName: finalNamaSekolah || (sumber === 'Sekolah / UKS' ? resolvedPic.namaUnit : ''),
        schoolCloseContacts: [],
        weightKg: parsedWeight,
        posyanduId: ageNum < 5 ? resolvedPosyandu?.id : undefined,
        namaPosyandu: finalNamaPosyandu,
        statusBcg: ageNum < 5 ? form.statusBcg || 'tidak_tahu' : undefined,
        riwayatBeratBadan: initialWeightHistory,
        sekolahId: ageNum >= 4 && ageNum <= 18 ? resolvedSekolah?.id : undefined,
        namaSekolah: finalNamaSekolah,
        jenjangPendidikan: ageNum >= 4 && ageNum <= 18 ? form.jenjangPendidikan : undefined,
        kelas: ageNum >= 4 && ageNum <= 18 ? form.kelas?.trim() || undefined : undefined,
        tipeKasusTbAnak:
          ageNum <= 18
            ? form.tipeKasusTbAnak || (ageNum >= 10 ? 'tb_paru_bakteriologis' : 'tb_paru_klinis')
            : undefined,
        familyMembers: [],
      };

      pushNavHistory();
      setPatients((prev) => [newPatient, ...prev]);
      setActiveTab('patients');
      setSelectedPatientId(newId);

      if (newPatient.geneXpertResult.startsWith('MTB Detected')) {
        showToast(
          `CDSS Alert Aktif! ${newPatient.name} (${newPatient.rw} • ${resolvedPic.namaUnit}) terdeteksi TB Positif & otomatis tersinkron ke Kader ${newPatient.rw}.`,
          'warning'
        );
      } else {
        showToast(`Hasil GeneXpert negatif untuk ${newPatient.name} berhasil disimpan.`, 'success');
      }

      return newPatient;
    },
    [patients.length, pushNavHistory, showToast]
  );

  const createJejaringFinding = useCallback(
    (form: NewJejaringFindingForm): IndexPatient | null => {
      if (!currentUser || !currentUser.sumberJejaring) return null;

      const idxAge = Number(form.indexAge);
      const contactAge = Number(form.contactAge);
      if (
        !form.indexName.trim() ||
        form.indexAge === '' ||
        Number.isNaN(idxAge) ||
        idxAge < 0 ||
        idxAge > 120
      ) {
        showToast('Mohon lengkapi nama dan usia pasien indeks serumah (0–120 tahun).', 'error');
        return null;
      }
      if (
        !form.contactName.trim() ||
        form.contactAge === '' ||
        Number.isNaN(contactAge) ||
        contactAge < 0 ||
        contactAge > 120
      ) {
        showToast('Mohon lengkapi nama dan usia sasaran anak/kontak (0–120 tahun).', 'error');
        return null;
      }

      const nextNum = String(patients.length + 1).padStart(3, '0');
      const newId = `TB-2026-${nextNum}`;
      const todayStr = getTodayDateStr();
      const sumber = currentUser.sumberJejaring;
      const pic = getPatientJejaringContact({
        sumberJejaring: sumber,
        jejaringContactId: currentUser.jejaringContactId,
      });

      const rec = getRegimenRecommendation(
        { age: contactAge, riskFactor: 'Tidak Ada', healthConditions: ['Sehat'] },
        form.geneXpertResult
      );

      const initialContact: FamilyMember = {
        id: `FM-JEJ-${Date.now()}`,
        name: form.contactName.trim(),
        age: contactAge,
        relation: form.contactRelation || 'Anak',
        livesTogether: true,
        livedTogetherLast3Months: false,
        riskFactor: 'Tidak Ada',
        healthConditions: ['Sehat'],
        arrivedAtPuskesmas: false,
        symptoms: { cough2Weeks: false, fever: false, weightLoss: false, nightSweats: false },
        diagnosticResult: 'pending',
        excludedActiveTB: false,
        tptGiven: false,
        tptStatus: 'not_started',
        tptRegimen: rec.recommended,
        tptStartDate: '',
        tptProgress: 'started',
        tptMonth1Date: '',
        sideEffects: { mild: [], severe: [], reportedAt: '', reportedBy: '', notes: '' },
      };

      const newPatient: IndexPatient = {
        id: newId,
        rmNumber: `RM-015${Math.floor(400 + Math.random() * 599)}`,
        name: form.indexName.trim(),
        age: idxAge,
        gender: form.indexGender,
        rw: form.rw,
        address: form.address.trim() || `Wilayah ${form.rw}, Ciracas`,
        diagnosisDate: todayStr,
        geneXpertResult: form.geneXpertResult,
        sumberJejaring: sumber,
        jejaringContactId: pic.id,
        lastContactedJejaringAt: '',
        educated: false,
        educationDate: '',
        educationNotes:
          form.notes.trim() ||
          `Temuan kontak baru dilaporkan oleh ${currentUser.name} (${pic.namaUnit}).`,
        kkSyncStatus: `Laporan Jejaring ${sumber}`,
        fieldVerified: true,
        fieldVerifiedAt: todayStr,
        fieldVerifiedBy: `${currentUser.name} (${pic.namaUnit})`,
        kaderEducated: false,
        plannedVisitDate: '',
        plannedVisitNotes: form.notes.trim(),
        refusedTPT: false,
        refusalReasons: [],
        refusalOtherNote: '',
        schoolClusterActive: false,
        schoolName: sumber === 'Sekolah / UKS' ? pic.namaUnit : '',
        schoolCloseContacts: [],
        familyMembers: [initialContact],
      };

      setPatients((prev) => [newPatient, ...prev]);
      showToast(
        `Laporan temuan ${initialContact.name} (${sumber} — ${pic.namaUnit}) tersimpan & langsung muncul di Dashboard Nakes Puskesmas Kecamatan Ciracas!`,
        'success'
      );
      return newPatient;
    },
    [currentUser, patients.length, showToast]
  );

  const addFamilyMember = useCallback(
    (patientId: string, form: NewFamilyMemberForm): boolean => {
      const targetPatient = patients.find((p) => p.id === patientId);
      const ageNum = Number(form.age);
      if (
        !targetPatient ||
        !form.name.trim() ||
        form.age === '' ||
        Number.isNaN(ageNum) ||
        ageNum < 0 ||
        ageNum > 120
      ) {
        showToast('Mohon lengkapi nama dan usia anggota keluarga (0–120 tahun).', 'error');
        return false;
      }

      const rec = getRegimenRecommendation(
        { age: ageNum, riskFactor: form.riskFactor, healthConditions: [] },
        targetPatient.geneXpertResult
      );

      const initialConds: FamilyMember['healthConditions'] =
        form.riskFactor === 'ODHIV'
          ? ['HIV']
          : form.riskFactor === 'Imunokompromais'
          ? ['Sakit Gula (DM)']
          : ['Sehat'];

      const parsedWeight =
        form.weightKg && !Number.isNaN(Number(form.weightKg)) && Number(form.weightKg) > 0
          ? Number(form.weightKg)
          : undefined;
      const todayStr = getTodayDateStr();
      const initialWeightHistory: WeightHistoryEntry[] | undefined = parsedWeight
        ? [
            {
              id: `WH-FM-${Date.now()}`,
              tanggal: todayStr,
              beratKg: parsedWeight,
              dicatatOleh: 'Nakes',
              catatan: 'Pengukuran awal saat pendaftaran kontak serumah.',
            },
          ]
        : undefined;
      const resolvedPosyandu =
        ageNum < 5 && form.posyanduId && form.posyanduId !== 'MANUAL'
          ? JEJARING_CONTACTS.find((c) => c.id === form.posyanduId)
          : undefined;
      const finalNamaPosyandu =
        ageNum < 5
          ? resolvedPosyandu?.namaUnit || form.namaPosyandu?.trim() || undefined
          : undefined;
      const resolvedSekolah =
        ageNum >= 4 && ageNum <= 18 && form.sekolahId && form.sekolahId !== 'MANUAL'
          ? JEJARING_CONTACTS.find((c) => c.id === form.sekolahId)
          : undefined;
      const finalNamaSekolah =
        ageNum >= 4 && ageNum <= 18
          ? resolvedSekolah?.namaUnit || form.namaSekolah?.trim() || undefined
          : undefined;

      const newMember: FamilyMember = {
        id: `FM-${Date.now()}`,
        name: form.name.trim(),
        age: ageNum,
        relation: form.relation,
        livesTogether: form.livesTogether,
        livedTogetherLast3Months: form.livesTogether ? false : form.livedTogetherLast3Months,
        weightKg: parsedWeight,
        posyanduId: ageNum < 5 ? resolvedPosyandu?.id : undefined,
        namaPosyandu: finalNamaPosyandu,
        statusBcg: ageNum < 5 ? form.statusBcg || 'tidak_tahu' : undefined,
        riwayatBeratBadan: initialWeightHistory,
        sekolahId: ageNum >= 4 && ageNum <= 18 ? resolvedSekolah?.id : undefined,
        namaSekolah: finalNamaSekolah,
        jenjangPendidikan: ageNum >= 4 && ageNum <= 18 ? form.jenjangPendidikan : undefined,
        kelas: ageNum >= 4 && ageNum <= 18 ? form.kelas?.trim() || undefined : undefined,
        riskFactor: form.riskFactor,
        healthConditions: initialConds,
        arrivedAtPuskesmas: false,
        symptoms: { cough2Weeks: false, fever: false, weightLoss: false, nightSweats: false },
        diagnosticResult: 'pending',
        excludedActiveTB: false,
        tptGiven: false,
        tptStatus: 'not_started',
        tptRegimen: rec.recommended,
        tptStartDate: '',
        tptProgress: 'started',
        tptMonth1Date: '',
        sideEffects: { mild: [], severe: [], reportedAt: '', reportedBy: '', notes: '' },
      };

      setPatients((prev) =>
        prev.map((p) =>
          p.id === patientId ? { ...p, familyMembers: [...p.familyMembers, newMember] } : p
        )
      );

      const evalRes = evaluateTptEligibility(newMember);
      showToast(
        evalRes.eligible
          ? `${newMember.name} terdeteksi SASARAN TPT (${evalRes.label}) & tersimpan.`
          : `${newMember.name} ditambahkan (bukan sasaran prioritas TPT).`,
        evalRes.eligible ? 'warning' : 'success'
      );
      return true;
    },
    [patients, showToast]
  );

  const updatePatientEducation = useCallback(
    (
      patientId: string,
      updates: Partial<
        Pick<
          IndexPatient,
          | 'educated'
          | 'kaderEducated'
          | 'educationDate'
          | 'educationNotes'
          | 'refusedTPT'
          | 'refusalReasons'
          | 'refusalOtherNote'
        >
      >,
      notifyMessage?: string
    ) => {
      const todayStr = getTodayDateStr();
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          return {
            ...p,
            ...updates,
            educationDate:
              updates.educated === true && !p.educationDate
                ? todayStr
                : updates.educationDate !== undefined
                ? updates.educationDate
                : p.educationDate,
          };
        })
      );
      if (notifyMessage) {
        showToast(notifyMessage, 'success');
      }
    },
    [showToast]
  );

  const updatePatientFields = useCallback(
    (patientId: string, updates: Partial<IndexPatient>) => {
      setPatients((prev) =>
        prev.map((p) => (p.id === patientId ? { ...p, ...updates } : p))
      );
    },
    []
  );

  const toggleRefusalReason = useCallback(
    (patientId: string, reason: string) => {
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const current = Array.isArray(p.refusalReasons) ? p.refusalReasons : [];
          const next = current.includes(reason)
            ? current.filter((r) => r !== reason)
            : [...current, reason];
          return {
            ...p,
            refusedTPT: true,
            refusalReasons: next,
          };
        })
      );
      showToast('Catatan hambatan/penolakan TPT diperbarui & tersinkron.', 'success');
    },
    [showToast]
  );

  const updateFamilyMember = useCallback(
    (
      patientId: string,
      memberId: string,
      updater: (member: FamilyMember) => Partial<FamilyMember>,
      notifyMessage?: string
    ) => {
      let clearedWarningName: string | null = null;
      let hardStopBlockedReason: string | null = null;
      let autoPausedForSymptom = false;
      let activatedSchoolCluster: string | null = null;

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const isRO = isTbRoCase(p.geneXpertResult);
          const pic = getPatientJejaringContact(p);
          let nextClusterActive = Boolean(p.schoolClusterActive);
          let nextPositiveStudent = p.positiveStudentName;

          const updatedMembers: FamilyMember[] = p.familyMembers.map((m): FamilyMember => {
            if (m.id !== memberId) return m;
            const patch = updater(m);
            const candidate: FamilyMember = { ...m, ...patch };

            if (patch.diagnosticResult !== undefined) {
              candidate.diagnosticResult = patch.diagnosticResult;
              candidate.excludedActiveTB = patch.diagnosticResult === 'positive_active_tb';
              if (candidate.excludedActiveTB) {
                candidate.tptGiven = false;
                candidate.tptStatus = 'failed_active_tb';
                candidate.tptOutcomeDate = getTodayDateStr();
              } else if (m.tptStatus === 'failed_active_tb') {
                candidate.tptStatus = candidate.tptGiven ? 'on_tpt' : 'not_started';
              }
            } else if (patch.excludedActiveTB !== undefined) {
              candidate.excludedActiveTB = patch.excludedActiveTB;
              candidate.diagnosticResult = patch.excludedActiveTB
                ? 'positive_active_tb'
                : candidate.diagnosticResult === 'positive_active_tb'
                ? 'pending'
                : candidate.diagnosticResult || 'pending';
              if (candidate.excludedActiveTB) {
                candidate.tptGiven = false;
                candidate.tptStatus = 'failed_active_tb';
              }
            }

            // Sinkronisasi tptGiven <-> tptStatus
            if (patch.tptGiven === true && candidate.tptStatus === 'not_started') {
              candidate.tptStatus =
                candidate.tptProgress === 'completed' ? 'completed' : 'on_tpt';
            } else if (patch.tptGiven === false && patch.tptStatus === undefined) {
              if (candidate.tptStatus === 'on_tpt' || candidate.tptStatus === 'completed') {
                candidate.tptStatus = 'not_started';
              }
            }

            const hadSymptomsBefore = hasActiveTbSymptoms(m.symptoms);
            const hasSymptomsNow = hasActiveTbSymptoms(candidate.symptoms);
            if (!hadSymptomsBefore && hasSymptomsNow && patch.diagnosticResult === undefined) {
              candidate.diagnosticResult = 'pending';
              candidate.excludedActiveTB = false;
            }

            if (isRO) {
              candidate.tptRegimen = getSafeRegimen(candidate, p.geneXpertResult);
            }

            if (patch.tptGiven === true && !m.tptGiven) {
              const check = canStartTpt(candidate);
              if (!check.allowed) {
                hardStopBlockedReason = check.reason;
                return m;
              }
            }

            if (
              hasSymptomsNow &&
              getEffectiveDiagnosticResult(candidate) === 'pending' &&
              candidate.tptGiven
            ) {
              candidate.tptGiven = false;
              candidate.tptStatus = 'not_started';
              autoPausedForSymptom = true;
            }

            // Aktivasi otomatis Klaster Sekolah bila anggota keluarga di jejaring Sekolah/UKS terkonfirmasi TB aktif
            if (
              p.sumberJejaring === 'Sekolah / UKS' &&
              candidate.diagnosticResult === 'positive_active_tb' &&
              !p.schoolClusterActive
            ) {
              nextClusterActive = true;
              nextPositiveStudent = candidate.name;
              activatedSchoolCluster = `${candidate.name} (${p.schoolName || pic.namaUnit})`;
            }

            return candidate;
          });

          const updatedPatient: IndexPatient = {
            ...p,
            schoolClusterActive: nextClusterActive,
            schoolName: p.schoolName || (p.sumberJejaring === 'Sekolah / UKS' ? pic.namaUnit : ''),
            positiveStudentName: nextPositiveStudent,
            familyMembers: updatedMembers,
          };

          const beforeStatus = evaluatePatientTPTStatus(p);
          const afterStatus = evaluatePatientTPTStatus(updatedPatient);

          if (beforeStatus.warningActive && !afterStatus.warningActive) {
            clearedWarningName = p.name;
          }
          return updatedPatient;
        })
      );

      if (hardStopBlockedReason) {
        showToast(hardStopBlockedReason, 'warning');
      } else if (activatedSchoolCluster) {
        showToast(
          `ALERT KLASTER SEKOLAH AKTIF! ${activatedSchoolCluster} terkonfirmasi TB Aktif — Modul Penelusuran Kontak Erat Sekolah dibuka & tersinkron ke Puskesmas.`,
          'error'
        );
      } else if (autoPausedForSymptom) {
        showToast(
          'Gejala TB terdeteksi! Pemberian TPT ditangguhkan otomatis — pilih hasil TCM/Foto Toraks terlebih dahulu.',
          'warning'
        );
      } else if (clearedWarningName) {
        showToast(
          `Seluruh sasaran TPT keluarga ${clearedWarningName} telah terpenuhi. Warning otomatis nonaktif ✓`,
          'success'
        );
      } else if (notifyMessage) {
        showToast(notifyMessage, 'success');
      }
    },
    [showToast]
  );

  const updateMemberTptOutcome = useCallback(
    (
      patientId: string,
      memberId: string,
      status: TptOutcomeStatus,
      options?: {
        progress?: TptProgressStage;
        stopReason?: string;
        regimen?: string;
        startDate?: string;
      }
    ) => {
      const todayStr = getTodayDateStr();
      let blockedReason: string | null = null;
      let targetName = '';

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const isRO = isTbRoCase(p.geneXpertResult);

          const updatedMembers: FamilyMember[] = p.familyMembers.map((m): FamilyMember => {
            if (m.id !== memberId) return m;
            targetName = m.name;

            if (status === 'on_tpt' || status === 'completed') {
              const check = canStartTpt(m);
              if (!check.allowed) {
                blockedReason = check.reason;
                return m;
              }
              const nextProgress: TptProgressStage =
                status === 'completed'
                  ? 'completed'
                  : options?.progress || (m.tptProgress === 'completed' ? 'month3_6' : m.tptProgress) || 'started';
              const safeRegimen = isRO
                ? getSafeRegimen({ ...m, tptRegimen: options?.regimen || m.tptRegimen }, p.geneXpertResult)
                : options?.regimen || m.tptRegimen || getRegimenRecommendation(m, p.geneXpertResult).recommended;

              return {
                ...m,
                tptGiven: true,
                arrivedAtPuskesmas: true,
                tptStatus: status,
                tptProgress: nextProgress,
                tptRegimen: safeRegimen,
                tptStartDate: options?.startDate || m.tptStartDate || todayStr,
                tptStopReason: '',
                tptOutcomeDate: status === 'completed' ? todayStr : m.tptOutcomeDate || '',
              };
            }

            if (status === 'failed_active_tb') {
              return {
                ...m,
                tptGiven: false,
                tptStatus: 'failed_active_tb',
                excludedActiveTB: true,
                diagnosticResult: 'positive_active_tb',
                tptStopReason:
                  options?.stopReason ||
                  'Berkembang menjadi TB Aktif saat menjalani TPT — dialihkan ke pengobatan OAT.',
                tptOutcomeDate: todayStr,
              };
            }

            if (status === 'ltfu' || status === 'stopped_medical') {
              return {
                ...m,
                tptGiven: false,
                tptStatus: status,
                tptStopReason: options?.stopReason ?? m.tptStopReason ?? '',
                tptOutcomeDate: todayStr,
              };
            }

            return {
              ...m,
              tptGiven: false,
              tptStatus: 'not_started',
              tptStopReason: '',
              tptOutcomeDate: '',
            };
          });

          return { ...p, familyMembers: updatedMembers };
        })
      );

      if (blockedReason) {
        showToast(blockedReason, 'warning');
      } else {
        showToast(
          `Status akhir TPT ${targetName} diperbarui: ${getTptOutcomeLabel(status)}.`,
          status === 'failed_active_tb' || status === 'stopped_medical' ? 'warning' : 'success'
        );
      }
    },
    [showToast]
  );

  const referMemberToHospital = useCallback(
    (
      patientId: string,
      memberId: string,
      payload: {
        hospitalName: HospitalDestination;
        customHospitalName?: string;
        reason: string;
        referredAt: string;
      }
    ) => {
      if (!payload.reason.trim()) {
        showToast('Mohon isi alasan rujukan ke Rumah Sakit.', 'error');
        return;
      }
      const hospLabel =
        payload.hospitalName === 'RS Tipe C/B Lainnya' && payload.customHospitalName?.trim()
          ? payload.customHospitalName.trim()
          : payload.hospitalName;

      let memberName = '';
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          return {
            ...p,
            familyMembers: p.familyMembers.map((m) => {
              if (m.id !== memberId) return m;
              memberName = m.name;
              return {
                ...m,
                tptGiven: false,
                tptStatus: m.tptGiven || m.tptStatus === 'on_tpt' ? 'stopped_medical' : m.tptStatus || 'not_started',
                tptStopReason: `Dirujuk ke ${hospLabel}: ${payload.reason.trim()}`,
                referral: {
                  status: 'referred',
                  hospitalName: payload.hospitalName,
                  customHospitalName: payload.customHospitalName?.trim(),
                  reason: payload.reason.trim(),
                  referredAt: payload.referredAt || getTodayDateStr(),
                },
              };
            }),
          };
        })
      );

      showToast(
        `${memberName} dicatat dirujuk ke ${hospLabel}. Pemberian TPT di Puskesmas ditahan sementara hingga rujuk balik.`,
        'warning'
      );
    },
    [showToast]
  );

  const recordHospitalReturnStable = useCallback(
    (
      patientId: string,
      memberId: string,
      payload: {
        returnedAt: string;
        specialistRecommendation: string;
      }
    ) => {
      if (!payload.specialistRecommendation.trim()) {
        showToast('Mohon isi catatan rekomendasi dokter spesialis RS.', 'error');
        return;
      }
      let memberName = '';
      let hospLabel = '';

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          return {
            ...p,
            familyMembers: p.familyMembers.map((m) => {
              if (m.id !== memberId || !m.referral) return m;
              memberName = m.name;
              hospLabel =
                m.referral.hospitalName === 'RS Tipe C/B Lainnya' &&
                m.referral.customHospitalName
                  ? m.referral.customHospitalName
                  : m.referral.hospitalName;

              return {
                ...m,
                tptStatus: m.tptStatus === 'stopped_medical' ? 'not_started' : m.tptStatus,
                tptStopReason: '',
                referral: {
                  ...m.referral,
                  status: 'returned_stable',
                  returnedAt: payload.returnedAt || getTodayDateStr(),
                  specialistRecommendation: payload.specialistRecommendation.trim(),
                },
              };
            }),
          };
        })
      );

      showToast(
        `Rujuk Balik RS dicatat! ${memberName} telah kembali stabil dari ${hospLabel} & tatalaksana TPT di Puskesmas dibuka kembali.`,
        'success'
      );
    },
    [showToast]
  );

  const addSchoolCloseContact = useCallback(
    (patientId: string, studentMemberId: string, form: NewSchoolCloseContactForm): boolean => {
      const targetPatient = patients.find((p) => p.id === patientId);
      const ageNum = Number(form.age);
      if (
        !targetPatient ||
        !form.name.trim() ||
        form.age === '' ||
        Number.isNaN(ageNum) ||
        ageNum < 0 ||
        ageNum > 120
      ) {
        showToast('Mohon lengkapi nama dan usia kontak erat sekolah (0–120 tahun).', 'error');
        return false;
      }
      if (!form.alamatRumah.trim()) {
        showToast('Mohon lengkapi alamat rumah kontak erat sekolah.', 'error');
        return false;
      }
      if (form.isWilayahCiracas && !form.rw) {
        showToast('Mohon pilih wilayah RW 01–RW 06 untuk domisili Kecamatan Ciracas.', 'error');
        return false;
      }

      const nowStamp = Date.now();
      const contactId = `SC-${nowStamp}`;
      const pic = getPatientJejaringContact(targetPatient);
      const rec = getRegimenRecommendation(
        { age: ageNum, riskFactor: form.riskFactor, healthConditions: ['Sehat'] },
        targetPatient.geneXpertResult
      );
      const linkedEmrId =
        form.isWilayahCiracas && form.rw ? `TB-SC-${nowStamp}` : undefined;

      const newContact: SchoolCloseContact = {
        id: contactId,
        studentMemberId,
        name: form.name.trim(),
        age: ageNum,
        className: form.className.trim() || 'Sekelas',
        exposureType: form.exposureType,
        alamatRumah: form.alamatRumah.trim(),
        isWilayahCiracas: Boolean(form.isWilayahCiracas),
        rw: form.isWilayahCiracas ? form.rw : '',
        linkedPatientId: linkedEmrId,
        riskFactor: form.riskFactor,
        healthConditions: form.hasCoughOrSymptoms ? ['Batuk Lama >=2 Minggu'] : ['Sehat'],
        symptoms: {
          cough2Weeks: form.hasCoughOrSymptoms,
          fever: false,
          weightLoss: false,
          nightSweats: false,
        },
        diagnosticResult: 'pending',
        excludedActiveTB: false,
        tptGiven: false,
        tptStatus: 'not_started',
        tptRegimen: rec.recommended,
        tptStartDate: '',
        tptProgress: 'started',
      };

      const linkedEmrPatient: IndexPatient | null =
        linkedEmrId && form.isWilayahCiracas && form.rw
          ? {
              id: linkedEmrId,
              rmNumber: `RM-SC-${String(nowStamp).slice(-4)}`,
              name: `Kontak Sekolah: ${newContact.name}`,
              age: ageNum,
              gender: 'L',
              rw: form.rw as RwCode,
              address: newContact.alamatRumah,
              diagnosisDate: getTodayDateStr(),
              geneXpertResult: targetPatient.geneXpertResult,
              sumberJejaring: 'Sekolah / UKS',
              jejaringContactId: targetPatient.jejaringContactId || pic.id,
              educated: false,
              educationDate: '',
              educationNotes: `Jemput Bola Kontak Erat Sekolah (${newContact.className} — ${newContact.exposureType}) dari siswa TB ${
                targetPatient.positiveStudentName || targetPatient.name
              } (${targetPatient.schoolName || pic.namaUnit}).`,
              kkSyncStatus: `Sinkron Klaster Sekolah (${targetPatient.schoolName || pic.namaUnit})`,
              fieldVerified: false,
              fieldVerifiedAt: '',
              fieldVerifiedBy: '',
              kaderEducated: false,
              plannedVisitDate: '',
              plannedVisitNotes: '',
              refusedTPT: false,
              refusalReasons: [],
              refusalOtherNote: '',
              isSchoolCloseContactEmr: true,
              sourceSchoolClusterPatientId: targetPatient.id,
              sourceSchoolContactId: contactId,
              sourceSchoolPositiveStudent:
                targetPatient.positiveStudentName || targetPatient.name,
              schoolName: targetPatient.schoolName || pic.namaUnit,
              familyMembers: [
                {
                  id: `FM-SC-${nowStamp}`,
                  name: newContact.name,
                  age: ageNum,
                  relation: `Kontak Erat Sekolah (${newContact.className})`,
                  livesTogether: true,
                  riskFactor: newContact.riskFactor,
                  healthConditions: newContact.healthConditions,
                  arrivedAtPuskesmas: false,
                  symptoms: newContact.symptoms,
                  diagnosticResult: 'pending',
                  excludedActiveTB: false,
                  tptGiven: false,
                  tptStatus: 'not_started',
                  tptRegimen: rec.recommended,
                  tptStartDate: '',
                  tptProgress: 'started',
                },
              ],
            }
          : null;

      setPatients((prev) => {
        const updated = prev.map((p) => {
          if (p.id !== patientId) return p;
          return {
            ...p,
            schoolClusterActive: true,
            schoolName: p.schoolName || pic.namaUnit,
            schoolCloseContacts: [...(p.schoolCloseContacts || []), newContact],
          };
        });
        return linkedEmrPatient ? [linkedEmrPatient, ...updated] : updated;
      });

      showToast(
        linkedEmrPatient
          ? `${newContact.name} (${form.rw} Ciracas) ditambahkan ke Klaster Sekolah, otomatis masuk EMR Puskesmas & tugas Kader ${form.rw}!`
          : `${newContact.name} (Luar Wilayah Ciracas) ditambahkan ke pelacakan kontak erat sekolah.`,
        'success'
      );
      return true;
    },
    [patients, showToast]
  );

  const updateSchoolCloseContact = useCallback(
    (
      patientId: string,
      contactId: string,
      updater: (contact: SchoolCloseContact) => Partial<SchoolCloseContact>,
      notifyMessage?: string
    ) => {
      setPatients((prev) => {
        let syncedNext: SchoolCloseContact | null = null;
        const firstPass = prev.map((p) => {
          if (p.id !== patientId) return p;
          const isRO = isTbRoCase(p.geneXpertResult);
          return {
            ...p,
            schoolCloseContacts: (p.schoolCloseContacts || []).map((sc) => {
              if (sc.id !== contactId) return sc;
              const patch = updater(sc);
              const next: SchoolCloseContact = { ...sc, ...patch };
              if (isRO) {
                next.tptRegimen = getSafeRegimen(
                  {
                    age: next.age,
                    riskFactor: next.riskFactor,
                    healthConditions: next.healthConditions,
                    tptRegimen: next.tptRegimen,
                  },
                  p.geneXpertResult
                );
              }
              syncedNext = next;
              return next;
            }),
          };
        });

        const nextRef = syncedNext as SchoolCloseContact | null;
        if (!nextRef || !nextRef.linkedPatientId) return firstPass;

        return firstPass.map((p) => {
          if (p.id !== nextRef.linkedPatientId) return p;
          return {
            ...p,
            familyMembers: p.familyMembers.map((fm) => ({
              ...fm,
              diagnosticResult: nextRef.diagnosticResult,
              excludedActiveTB: nextRef.excludedActiveTB,
              tptGiven: nextRef.tptGiven,
              tptStatus: nextRef.tptStatus,
              tptRegimen: nextRef.tptRegimen,
              tptStartDate: nextRef.tptStartDate,
              tptProgress: nextRef.tptProgress,
              tptStopReason: nextRef.tptStopReason,
            })),
          };
        });
      });
      if (notifyMessage) {
        showToast(notifyMessage, 'success');
      }
    },
    [showToast]
  );

  const saveKaderVerification = useCallback(
    (patientId: string, draftMembers: DraftKaderFamilyMember[]) => {
      const todayStr = getTodayDateStr();
      let becameSafe = false;

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const beforeStatus = evaluatePatientTPTStatus(p);

          const syncedMembers: FamilyMember[] = draftMembers.map((m) => {
            const conds: FieldHealthConditionId[] =
              m.healthConditions && m.healthConditions.length > 0 ? m.healthConditions : ['Sehat'];
            let nextRisk = m.riskFactor || 'Tidak Ada';
            if (conds.includes('HIV')) nextRisk = 'ODHIV';
            else if (conds.includes('Sakit Gula (DM)') || conds.includes('Cuci Darah'))
              nextRisk = 'Imunokompromais';
            else if (nextRisk === 'ODHIV' || nextRisk === 'Imunokompromais') nextRisk = 'Tidak Ada';

            const isSuspectCough = conds.includes('Batuk Lama >=2 Minggu');
            const nextLivesTogether = Boolean(m.livesTogether);
            const nextLivedLast3Months = nextLivesTogether
              ? false
              : Boolean(m.livedTogetherLast3Months);

            const candidate: FamilyMember = {
              ...m,
              age: Number(m.age) || 0,
              livesTogether: nextLivesTogether,
              livedTogetherLast3Months: nextLivedLast3Months,
              riskFactor: nextRisk,
              healthConditions: conds,
            };

            const evalAfter = evaluateTptEligibility(candidate);
            const rec = getRegimenRecommendation(candidate, p.geneXpertResult);

            return {
              ...candidate,
              symptoms: {
                ...m.symptoms,
                cough2Weeks: isSuspectCough ? true : m.symptoms?.cough2Weeks || false,
              },
              diagnosticResult: m.excludedActiveTB
                ? 'positive_active_tb'
                : m.diagnosticResult || 'pending',
              tptGiven: evalAfter.eligible ? m.tptGiven : false,
              tptStatus: evalAfter.eligible
                ? getEffectiveTptStatus(candidate)
                : 'not_started',
              tptRegimen: m.tptGiven
                ? getSafeRegimen(candidate, p.geneXpertResult)
                : rec.recommended,
            };
          });

          const updatedPatient: IndexPatient = {
            ...p,
            familyMembers: syncedMembers,
            fieldVerified: true,
            fieldVerifiedAt: todayStr,
            fieldVerifiedBy: currentUser?.name || 'Kader RW',
          };

          const afterStatus = evaluatePatientTPTStatus(updatedPatient);
          if (beforeStatus.warningActive && !afterStatus.warningActive) {
            becameSafe = true;
          }

          return updatedPatient;
        })
      );

      showToast(
        becameSafe
          ? 'Verifikasi tersimpan! Tidak ada sasaran TPT tersisa — Warning Merah di Puskesmas otomatis nonaktif ✓'
          : 'Hasil verifikasi keluarga tersimpan! Data & hitungan sasaran otomatis sinkron ke Nakes Puskesmas.',
        'success'
      );
    },
    [currentUser?.name, showToast]
  );

  const saveKaderScheduleAndEdu = useCallback(
    (
      patientId: string,
      updates: Partial<
        Pick<
          IndexPatient,
          | 'kaderEducated'
          | 'plannedVisitDate'
          | 'plannedVisitNotes'
          | 'refusedTPT'
          | 'refusalReasons'
          | 'refusalOtherNote'
        >
      >
    ) => {
      const todayStr = getTodayDateStr();
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const nextKaderEdu =
            updates.kaderEducated !== undefined ? updates.kaderEducated : p.kaderEducated;
          return {
            ...p,
            ...updates,
            educated: nextKaderEdu ? true : p.educated,
            educationDate: nextKaderEdu && !p.educationDate ? todayStr : p.educationDate,
          };
        })
      );
      showToast(
        'Laporan edukasi & jadwal datang berhasil disimpan dan disinkronkan ke Puskesmas!',
        'success'
      );
    },
    [showToast]
  );

  const saveSideEffectReport = useCallback(
    (
      target: SideEffectModalTarget,
      draft: { mild: string[]; severe: string[]; notes: string }
    ) => {
      const { patientId, memberId, memberName } = target;
      const hasSevere = draft.severe.length > 0;
      const hasMild = draft.mild.length > 0;
      const todayStr = getTodayDateStr();

      updateFamilyMember(patientId, memberId, () => ({
        sideEffects: {
          mild: draft.mild,
          severe: draft.severe,
          reportedAt: hasSevere || hasMild ? todayStr : '',
          reportedBy: currentUser?.name || 'Petugas',
          notes: draft.notes,
        },
      }));

      if (hasSevere) {
        showToast(
          `TANDA BAHAYA dicatat untuk ${memberName}! Hentikan obat sementara & segera evaluasi di Puskesmas / Rujuk RS.`,
          'warning'
        );
      } else if (hasMild) {
        showToast(
          `Efek samping ringan dicatat untuk ${memberName}. Edukasi pasien bahwa gejala normal & TPT tetap dilanjutkan.`,
          'success'
        );
      } else {
        showToast(`Catatan keluhan efek samping untuk ${memberName} diperbarui.`, 'success');
      }
    },
    [currentUser?.name, showToast, updateFamilyMember]
  );

  const recordOutreachLog = useCallback((patient: IndexPatient) => {
    const kader = KADER_DIRECTORY.find((k) => k.rw === patient.rw) || KADER_DIRECTORY[0];
    const status = evaluatePatientTPTStatus(patient);
    const timestamp = getNowTimestampStr();

    const newLog: OutreachLog = {
      id: `LOG-${Date.now()}`,
      patientId: patient.id,
      patientName: patient.name,
      rw: patient.rw,
      kaderName: kader.name,
      sentAt: timestamp,
      targetSummary: `${status.pendingMembers.length} sasaran belum TPT`,
      status: 'Menunggu Kunjungan',
      notes: 'Pesan jemput bola dikirim ke Kader via WhatsApp.',
      channelType: 'kader',
    };

    setOutreachLogs((prev) => [newLog, ...prev]);
  }, []);

  const sendWhatsAppToKader = useCallback(
    (patient: IndexPatient, customText?: string) => {
      const kader = KADER_DIRECTORY.find((k) => k.rw === patient.rw) || KADER_DIRECTORY[0];
      const msg = customText ?? buildWhatsAppMessage(patient, kader);
      recordOutreachLog(patient);
      const url = `https://wa.me/${kader.phone}?text=${encodeURIComponent(msg)}`;
      if (typeof window !== 'undefined') {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      showToast(`Laporan jemput bola dicatat & WhatsApp dibuka untuk ${kader.name}.`, 'success');
    },
    [recordOutreachLog, showToast]
  );

  const sendWhatsAppToKaderByRw = useCallback(
    (
      rw: RwCode,
      payload: {
        schoolName?: string;
        positiveStudentName?: string;
        contactName: string;
        contactClass?: string;
        contactAddress?: string;
        linkedPatientId?: string;
        customMessage?: string;
      }
    ) => {
      const kader = KADER_DIRECTORY.find((k) => k.rw === rw) || KADER_DIRECTORY[0];
      const msg =
        payload.customMessage ??
        buildSchoolKaderWhatsAppMessage({
          kader,
          schoolName: payload.schoolName || 'Sekolah / UKS Ciracas',
          positiveStudentName: payload.positiveStudentName || 'Siswa Terkonfirmasi TB',
          contactName: payload.contactName,
          contactClass: payload.contactClass || 'Kontak Erat',
          contactAddress: payload.contactAddress || rw,
          rw,
        });

      const newLog: OutreachLog = {
        id: `LOG-${Date.now()}`,
        patientId: payload.linkedPatientId || 'SC-OUTREACH',
        patientName: payload.contactName,
        rw,
        kaderName: kader.name,
        sentAt: getNowTimestampStr(),
        targetSummary: `Jemput Bola: ${payload.contactName} (${rw})`,
        status: 'Menunggu Kunjungan',
        notes: 'Koordinasi WhatsApp Kader RW dari Dashboard / Klaster Sekolah.',
        channelType: 'kader',
      };
      setOutreachLogs((prev) => [newLog, ...prev]);

      const url = `https://wa.me/${kader.phone}?text=${encodeURIComponent(msg)}`;
      if (typeof window !== 'undefined') {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      showToast(
        `WhatsApp Jemput Bola dibuka untuk ${kader.name} (${rw}) & log tercatat.`,
        'success'
      );
    },
    [showToast]
  );

  const recordJejaringOutreach = useCallback(
    (patient: IndexPatient, explicitPic?: JejaringContact) => {
      const pic = explicitPic || getPatientJejaringContact(patient);
      const status = evaluatePatientTPTStatus(patient);
      const timestamp = getNowTimestampStr();

      setPatients((prev) =>
        prev.map((p) =>
          p.id === patient.id ? { ...p, lastContactedJejaringAt: timestamp } : p
        )
      );

      const newLog: OutreachLog = {
        id: `LOG-JEJ-${Date.now()}`,
        patientId: patient.id,
        patientName: patient.name,
        rw: patient.rw,
        kaderName: `${pic.namaPic} (${pic.namaUnit})`,
        sentAt: timestamp,
        targetSummary: `${status.pendingMembers.length} sasaran belum TPT • ${pic.sumberJejaring}`,
        status: 'Menunggu Kunjungan',
        notes: `Koordinasi jejaring dikirim ke PIC ${pic.namaUnit} (${pic.jabatan}).`,
        channelType: 'jejaring',
        sumberJejaring: pic.sumberJejaring,
        namaUnit: pic.namaUnit,
      };

      setOutreachLogs((prev) => [newLog, ...prev]);
    },
    []
  );

  const sendWhatsAppToJejaring = useCallback(
    (patient: IndexPatient, explicitPic?: JejaringContact, customText?: string) => {
      const pic = explicitPic || getPatientJejaringContact(patient);
      const msg = customText ?? buildJejaringWhatsAppMessage(patient, pic);
      recordJejaringOutreach(patient, pic);
      const url = `https://wa.me/${pic.noWa}?text=${encodeURIComponent(msg)}`;
      if (typeof window !== 'undefined') {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      showToast(
        `Komunikasi PIC Jejaring (${pic.namaPic} — ${pic.namaUnit}) dicatat & WhatsApp dibuka.`,
        'success'
      );
    },
    [recordJejaringOutreach, showToast]
  );

  const updateOutreachLogStatus = useCallback(
    (logId: string, newStatus: OutreachLogStatus) => {
      setOutreachLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, status: newStatus } : l))
      );
      showToast('Status tindak lanjut diperbarui & tersimpan.', 'success');
    },
    [showToast]
  );

  const toggleKaderConsent = useCallback(
    (patientId: string, consent: boolean) => {
      setPatients((prev) =>
        prev.map((p) => (p.id === patientId ? { ...p, kaderConsentGiven: consent } : p))
      );
      showToast(
        consent
          ? 'Informed Consent AKTIF — Kader RW dapat melihat pendampingan minum obat sesuai persetujuan pasien.'
          : 'Mode Privasi Ketat AKTIF — seluruh diagnosis & data klinis disembunyikan 100% dari Portal Kader RW.',
        consent ? 'success' : 'warning'
      );
    },
    [showToast]
  );

  const toggleHasSmartphone = useCallback(
    (patientId: string, hasSmartphone: boolean) => {
      setPatients((prev) =>
        prev.map((p) => (p.id === patientId ? { ...p, hasSmartphone } : p))
      );
      showToast(
        hasSmartphone
          ? 'Status diperbarui: Keluarga menggunakan Jalur PMO Digital (Smartphone).'
          : 'Status diperbarui: Keluarga Tanpa Gadget — otomatis dibuatkan tiket verifikasi netral di Portal Kader RW.',
        'success'
      );
    },
    [showToast]
  );

  const saveFamilySelfVerification = useCallback(
    (
      patientId: string,
      payload: {
        indexWeightKg?: number;
        members: {
          id?: string;
          name: string;
          age: number;
          relation: string;
          livesTogether: boolean;
          weightKg?: number;
          posyanduId?: string;
          namaPosyandu?: string;
          statusBcg?: BcgStatus;
          sekolahId?: string;
          namaSekolah?: string;
          jenjangPendidikan?: JenjangPendidikan;
          kelas?: string;
        }[];
        plannedVisitDate: string;
        plannedVisitNotes?: string;
      }
    ) => {
      const todayStr = getTodayDateStr();
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const existingMap = new Map(p.familyMembers.map((m) => [m.id, m]));
          const nextMembers: FamilyMember[] = payload.members.map((dm, idx) => {
            const existing = dm.id ? existingMap.get(dm.id) : undefined;
            const ageNum = Number.isNaN(dm.age) ? existing?.age ?? 0 : dm.age;
            const resolvedPos =
              ageNum < 5 && dm.posyanduId && dm.posyanduId !== 'MANUAL'
                ? JEJARING_CONTACTS.find((c) => c.id === dm.posyanduId)
                : undefined;
            const nextNamaPos =
              ageNum < 5
                ? resolvedPos?.namaUnit || dm.namaPosyandu?.trim() || existing?.namaPosyandu
                : existing?.namaPosyandu;
            const resolvedSek =
              ageNum >= 4 && ageNum <= 18 && dm.sekolahId && dm.sekolahId !== 'MANUAL'
                ? JEJARING_CONTACTS.find((c) => c.id === dm.sekolahId)
                : undefined;
            const nextNamaSek =
              ageNum >= 4 && ageNum <= 18
                ? resolvedSek?.namaUnit || dm.namaSekolah?.trim() || existing?.namaSekolah
                : existing?.namaSekolah;

            if (existing) {
              const prevHistory = Array.isArray(existing.riwayatBeratBadan)
                ? existing.riwayatBeratBadan
                : [];
              const lastWeight =
                prevHistory.length > 0
                  ? prevHistory[prevHistory.length - 1].beratKg
                  : existing.weightKg;
              const weightChanged =
                dm.weightKg !== undefined &&
                dm.weightKg > 0 &&
                (lastWeight === undefined || dm.weightKg !== lastWeight);
              const nextHistory = weightChanged
                ? [
                    ...prevHistory,
                    {
                      id: `WH-FAM-${Date.now()}-${idx}`,
                      tanggal: todayStr,
                      beratKg: dm.weightKg!,
                      dicatatOleh: 'Keluarga' as WeightRecorderRole,
                      catatan: 'Pembaruan berat badan via Verifikasi Mandiri Keluarga.',
                    },
                  ]
                : prevHistory;

              return {
                ...existing,
                name: dm.name.trim() || existing.name,
                age: ageNum,
                relation: dm.relation || existing.relation,
                livesTogether: dm.livesTogether,
                weightKg: dm.weightKg ?? existing.weightKg,
                posyanduId: ageNum < 5 ? resolvedPos?.id ?? existing.posyanduId : existing.posyanduId,
                namaPosyandu: nextNamaPos,
                statusBcg: ageNum < 5 ? dm.statusBcg ?? existing.statusBcg : existing.statusBcg,
                riwayatBeratBadan: nextHistory.length > 0 ? nextHistory : existing.riwayatBeratBadan,
                sekolahId:
                  ageNum >= 4 && ageNum <= 18
                    ? resolvedSek?.id ?? existing.sekolahId
                    : existing.sekolahId,
                namaSekolah: nextNamaSek,
                jenjangPendidikan:
                  ageNum >= 4 && ageNum <= 18
                    ? dm.jenjangPendidikan ?? existing.jenjangPendidikan
                    : existing.jenjangPendidikan,
                kelas:
                  ageNum >= 4 && ageNum <= 18
                    ? dm.kelas?.trim() || existing.kelas
                    : existing.kelas,
              };
            }

            const defaultReg = ageNum < 2 ? '3HR' : '3HP';
            const totalDoses = getDefaultTotalDosesForRegimen(defaultReg);
            const initialHistory: WeightHistoryEntry[] | undefined =
              dm.weightKg && dm.weightKg > 0
                ? [
                    {
                      id: `WH-FAM-NEW-${Date.now()}-${idx}`,
                      tanggal: todayStr,
                      beratKg: dm.weightKg,
                      dicatatOleh: 'Keluarga',
                      catatan: 'Berat badan awal via Verifikasi Mandiri Keluarga.',
                    },
                  ]
                : undefined;

            return {
              id: `FM-SELF-${Date.now()}-${idx}`,
              name: dm.name.trim(),
              age: ageNum,
              relation: dm.relation || 'Anggota Rumah',
              livesTogether: dm.livesTogether,
              livedTogetherLast3Months: false,
              weightKg: dm.weightKg,
              posyanduId: ageNum < 5 ? resolvedPos?.id : undefined,
              namaPosyandu: nextNamaPos,
              statusBcg: ageNum < 5 ? dm.statusBcg || 'tidak_tahu' : undefined,
              riwayatBeratBadan: initialHistory,
              sekolahId: ageNum >= 4 && ageNum <= 18 ? resolvedSek?.id : undefined,
              namaSekolah: nextNamaSek,
              jenjangPendidikan: ageNum >= 4 && ageNum <= 18 ? dm.jenjangPendidikan : undefined,
              kelas: ageNum >= 4 && ageNum <= 18 ? dm.kelas?.trim() || undefined : undefined,
              riskFactor: 'Tidak Ada',
              healthConditions: ['Sehat'],
              arrivedAtPuskesmas: false,
              symptoms: { cough2Weeks: false, fever: false, weightLoss: false, nightSweats: false },
              diagnosticResult: 'pending',
              excludedActiveTB: false,
              tptGiven: false,
              tptStatus: 'not_started',
              tptRegimen: defaultReg,
              tptStartDate: '',
              tptProgress: 'started',
              currentDose: 0,
              totalDoses,
              remainingStock: totalDoses,
              adherenceLogs: [],
            };
          });

          return {
            ...p,
            householdVerifiedAt: todayStr,
            fieldVerified: true,
            fieldVerifiedAt: todayStr,
            fieldVerifiedBy: 'Verifikasi Mandiri Keluarga (PMO)',
            plannedVisitDate: payload.plannedVisitDate || p.plannedVisitDate,
            plannedVisitNotes: payload.plannedVisitNotes ?? p.plannedVisitNotes,
            weightKg: payload.indexWeightKg ?? p.weightKg,
            oatTherapy: p.oatTherapy
              ? { ...p.oatTherapy, weightKg: payload.indexWeightKg ?? p.oatTherapy.weightKg }
              : p.oatTherapy,
            familyMembers: nextMembers,
          };
        })
      );
      showToast(
        'Verifikasi mandiri anggota rumah, Posyandu/Sekolah, & berat badan berhasil disimpan dan tersinkron ke Puskesmas Kecamatan Ciracas!',
        'success'
      );
    },
    [showToast]
  );

  const recordFamilyMedicationTaken = useCallback(
    (patientId: string, targetId: 'INDEX_OAT' | string) => {
      const todayStr = getTodayDateStr();
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      let lowStockTriggered = false;
      let takenLabel = '';
      let alreadyTaken = false;

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;

          if (targetId === 'INDEX_OAT' && p.oatTherapy) {
            const logs = p.oatTherapy.adherenceLogs || [];
            if (logs.some((l) => l.date === todayStr)) {
              alreadyTaken = true;
              return p;
            }
            const nextStock = Math.max(p.oatTherapy.remainingStock - 1, 0);
            const nextDose = Math.min(p.oatTherapy.currentDose + 1, p.oatTherapy.totalDoses);
            if (nextStock <= 5) lowStockTriggered = true;
            takenLabel = p.name;
            const entry: AdherenceLogEntry = {
              id: `ADH-${Date.now()}`,
              date: todayStr,
              time: timeStr,
              therapyType: 'OAT',
              takenByName: p.name,
            };
            return {
              ...p,
              oatTherapy: {
                ...p.oatTherapy,
                currentDose: nextDose,
                remainingStock: nextStock,
                adherenceLogs: [entry, ...logs],
              },
            };
          }

          return {
            ...p,
            familyMembers: p.familyMembers.map((m) => {
              if (m.id !== targetId) return m;
              const logs = m.adherenceLogs || [];
              if (logs.some((l) => l.date === todayStr)) {
                alreadyTaken = true;
                return m;
              }
              const total = m.totalDoses || getDefaultTotalDosesForRegimen(m.tptRegimen || '3HP');
              const curr = m.currentDose ?? 0;
              const stock = m.remainingStock ?? Math.max(total - curr, 0);
              const nextStock = Math.max(stock - 1, 0);
              const nextDose = Math.min(curr + 1, total);
              if (nextStock <= 5) lowStockTriggered = true;
              takenLabel = m.name;
              const entry: AdherenceLogEntry = {
                id: `ADH-${Date.now()}`,
                date: todayStr,
                time: timeStr,
                therapyType: 'TPT',
                takenByName: m.name,
              };
              return {
                ...m,
                tptGiven: true,
                tptStatus: nextDose >= total ? 'completed' : 'on_tpt',
                tptProgress: nextDose >= total ? 'completed' : m.tptProgress || 'started',
                currentDose: nextDose,
                totalDoses: total,
                remainingStock: nextStock,
                adherenceLogs: [entry, ...logs],
              };
            }),
          };
        })
      );

      if (alreadyTaken) {
        showToast('Obat hari ini sudah tercatat diminum sebelumnya.', 'success');
      } else if (lowStockTriggered) {
        showToast(
          `Sudah Minum Obat tercatat untuk ${takenLabel} (${timeStr})! Peringatan: Stok obat menipis (<= 5 dosis) — segera jadwalkan ambil obat ke Puskesmas.`,
          'warning'
        );
      } else {
        showToast(`Alhamdulillah! Minum obat ${takenLabel} tercatat pukul ${timeStr}.`, 'success');
      }
    },
    [showToast]
  );

  const reportFamilySymptomTriage = useCallback(
    (
      patientId: string,
      targetId: 'INDEX_OAT' | string,
      symptomId: FamilySymptomTriageId,
      notes?: string
    ): FamilySymptomAlert | null => {
      const opt = FAMILY_SYMPTOM_TRIAGE_OPTIONS.find((o) => o.id === symptomId);
      const targetPatient = patients.find((p) => p.id === patientId);
      if (!opt || !targetPatient) return null;

      const isIndex = targetId === 'INDEX_OAT';
      const targetMember = isIndex
        ? null
        : targetPatient.familyMembers.find((m) => m.id === targetId) || null;
      const memberName = isIndex ? targetPatient.name : targetMember?.name || targetPatient.name;

      const alert: FamilySymptomAlert = {
        id: `FSA-${Date.now()}`,
        patientId,
        patientName: targetPatient.name,
        rw: targetPatient.rw,
        memberId: targetId,
        memberName,
        therapyType: isIndex ? 'OAT' : 'TPT',
        symptomId,
        symptomLabel: opt.title,
        severity: opt.severity,
        reportedAt: getNowTimestampStr(),
        notes: notes?.trim() || '',
        resolved: opt.severity === 'normal_education',
      };

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          if (isIndex && p.oatTherapy) {
            return {
              ...p,
              oatTherapy: {
                ...p.oatTherapy,
                lastSymptomAlert: alert,
              },
            };
          }
          return {
            ...p,
            familyMembers: p.familyMembers.map((m) => {
              if (m.id !== targetId) return m;
              const prevMild = m.sideEffects?.mild || [];
              const prevSevere = m.sideEffects?.severe || [];
              const nextMild =
                opt.severity !== 'critical_alert'
                  ? Array.from(new Set([...prevMild, opt.title]))
                  : prevMild;
              const nextSevere =
                opt.severity === 'critical_alert'
                  ? Array.from(new Set([...prevSevere, opt.title]))
                  : prevSevere;
              return {
                ...m,
                lastFamilySymptomAlert: alert,
                sideEffects: {
                  mild: nextMild,
                  severe: nextSevere,
                  reportedAt: getTodayDateStr(),
                  reportedBy: 'Portal Keluarga (PMO Mandiri)',
                  notes: notes?.trim() || opt.guidanceTitle,
                },
              };
            }),
          };
        })
      );

      if (opt.severity === 'critical_alert') {
        showToast(
          `ALERT BAHAYA terkirim ke Dokter Puskesmas Ciracas untuk ${memberName}! Hentikan obat sementara & segera datang hari ini.`,
          'error'
        );
      } else if (opt.severity === 'mild_watch') {
        showToast(`Keluhan ringan ${memberName} tercatat & dikirim ke dokter Puskesmas.`, 'warning');
      } else {
        showToast(`Edukasi tercatat: Efek obat normal & tidak berbahaya.`, 'success');
      }
      return alert;
    },
    [patients, showToast]
  );

  const resolveFamilySymptomAlert = useCallback(
    (patientId: string, targetId: 'INDEX_OAT' | string) => {
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          if (targetId === 'INDEX_OAT' && p.oatTherapy?.lastSymptomAlert) {
            return {
              ...p,
              oatTherapy: {
                ...p.oatTherapy,
                lastSymptomAlert: { ...p.oatTherapy.lastSymptomAlert, resolved: true },
              },
            };
          }
          return {
            ...p,
            familyMembers: p.familyMembers.map((m) =>
              m.id === targetId && m.lastFamilySymptomAlert
                ? { ...m, lastFamilySymptomAlert: { ...m.lastFamilySymptomAlert, resolved: true } }
                : m
            ),
          };
        })
      );
      showToast('Alert keluhan keluarga telah ditandai selesai ditindaklanjuti.', 'success');
    },
    [showToast]
  );

  const saveKaderNeutralTicket = useCallback(
    (
      patientId: string,
      payload: {
        members: { id?: string; name: string; age: number; relation: string; livesTogether: boolean }[];
        plannedVisitDate: string;
        nonMedicalBarrier: string;
        notes: string;
      }
    ) => {
      const todayStr = getTodayDateStr();
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          const existingMap = new Map(p.familyMembers.map((m) => [m.id, m]));
          const nextMembers: FamilyMember[] = payload.members.map((dm, idx) => {
            const existing = dm.id ? existingMap.get(dm.id) : undefined;
            if (existing) {
              return {
                ...existing,
                name: dm.name.trim() || existing.name,
                age: Number.isNaN(dm.age) ? existing.age : dm.age,
                relation: dm.relation || existing.relation,
                livesTogether: dm.livesTogether,
              };
            }
            const ageNum = Number.isNaN(dm.age) ? 0 : dm.age;
            return {
              id: `FM-KDR-${Date.now()}-${idx}`,
              name: dm.name.trim(),
              age: ageNum,
              relation: dm.relation || 'Anggota Rumah',
              livesTogether: dm.livesTogether,
              livedTogetherLast3Months: false,
              riskFactor: 'Tidak Ada',
              healthConditions: ['Sehat'],
              arrivedAtPuskesmas: false,
              symptoms: { cough2Weeks: false, fever: false, weightLoss: false, nightSweats: false },
              diagnosticResult: 'pending',
              excludedActiveTB: false,
              tptGiven: false,
              tptStatus: 'not_started',
              tptRegimen: ageNum < 2 ? '3HR' : '3HP',
              tptStartDate: '',
              tptProgress: 'started',
              currentDose: 0,
              totalDoses: getDefaultTotalDosesForRegimen(ageNum < 2 ? '3HR' : '3HP'),
              remainingStock: getDefaultTotalDosesForRegimen(ageNum < 2 ? '3HR' : '3HP'),
              adherenceLogs: [],
            };
          });
          return {
            ...p,
            fieldVerified: true,
            fieldVerifiedAt: todayStr,
            fieldVerifiedBy: currentUser?.name || 'Kader RW',
            plannedVisitDate: payload.plannedVisitDate || p.plannedVisitDate,
            kaderNonMedicalBarrier: payload.nonMedicalBarrier,
            plannedVisitNotes: payload.notes,
            familyMembers: nextMembers,
          };
        })
      );
      showToast(
        'Tiket verifikasi penghuni rumah & jadwal kunjungan berhasil disimpan ke Puskesmas!',
        'success'
      );
    },
    [currentUser?.name, showToast]
  );

  const recordPosyanduWeighing = useCallback(
    (
      patientId: string,
      memberId: 'INDEX' | string,
      payload: {
        beratKg: number;
        statusBcg?: BcgStatus;
        catatan?: string;
        dicatatOleh?: WeightRecorderRole;
        posyanduId?: string;
        namaPosyandu?: string;
      }
    ) => {
      if (!payload.beratKg || Number.isNaN(payload.beratKg) || payload.beratKg <= 0) {
        showToast('Mohon masukkan berat badan (kg) yang valid.', 'error');
        return;
      }
      const todayStr = getTodayDateStr();
      const recorder: WeightRecorderRole =
        payload.dicatatOleh || (currentUser?.role === 'posyandu' ? 'Posyandu' : 'Nakes');
      const newEntry: WeightHistoryEntry = {
        id: `WH-${Date.now()}`,
        tanggal: todayStr,
        beratKg: Number(payload.beratKg.toFixed(2)),
        dicatatOleh: recorder,
        catatan: payload.catatan?.trim() || undefined,
      };

      const targetPatient = patients.find((p) => p.id === patientId);
      const targetMember =
        memberId === 'INDEX'
          ? null
          : targetPatient?.familyMembers.find((m) => m.id === memberId) || null;
      const childName = memberId === 'INDEX' ? targetPatient?.name || '' : targetMember?.name || '';
      const existingHistory =
        memberId === 'INDEX'
          ? targetPatient?.riwayatBeratBadan || []
          : targetMember?.riwayatBeratBadan || [];
      const evaluatedHistory: WeightHistoryEntry[] = [...existingHistory, newEntry];

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          if (memberId === 'INDEX') {
            return {
              ...p,
              weightKg: newEntry.beratKg,
              statusBcg: payload.statusBcg ?? p.statusBcg,
              posyanduId: payload.posyanduId ?? p.posyanduId,
              namaPosyandu: payload.namaPosyandu ?? p.namaPosyandu,
              riwayatBeratBadan: [...(p.riwayatBeratBadan || []), newEntry],
            };
          }
          return {
            ...p,
            familyMembers: p.familyMembers.map((m) => {
              if (m.id !== memberId) return m;
              return {
                ...m,
                weightKg: newEntry.beratKg,
                statusBcg: payload.statusBcg ?? m.statusBcg,
                posyanduId: payload.posyanduId ?? m.posyanduId,
                namaPosyandu: payload.namaPosyandu ?? m.namaPosyandu,
                riwayatBeratBadan: [...(m.riwayatBeratBadan || []), newEntry],
              };
            }),
          };
        })
      );

      const faltering = evaluateWeightFaltering(evaluatedHistory);
      const doseAlert = checkDoseAdjustmentAlert(evaluatedHistory);

      if (currentUser?.role === 'posyandu') {
        if (faltering.status === 'red_flag_faltering') {
          showToast(
            `Penimbangan ${childName || 'balita'} (${newEntry.beratKg} kg) tercatat. ${faltering.neutralPosyanduMessage}`,
            'warning'
          );
        } else {
          showToast(
            `Hasil penimbangan ${childName || 'balita'} (${newEntry.beratKg} kg) & data BCG berhasil disimpan ke Puskesmas Ciracas.`,
            'success'
          );
        }
      } else if (faltering.status === 'red_flag_faltering') {
        showToast(`RED FLAG: ${childName || 'Balita'} — ${faltering.message}`, 'error');
      } else if (doseAlert.needsDoseAdjustment && doseAlert.message) {
        showToast(`Penimbangan tersimpan (${newEntry.beratKg} kg). ${doseAlert.message}`, 'warning');
      } else {
        showToast(
          `Penimbangan ${childName || 'balita'} (${newEntry.beratKg} kg) & status BCG berhasil diperbarui.`,
          'success'
        );
      }
    },
    [currentUser?.role, patients, showToast]
  );

  const requestPosyanduMonitoring = useCallback(
    (
      patientId: string,
      memberId: 'INDEX' | string,
      posyanduInfo?: { posyanduId?: string; namaPosyandu?: string }
    ) => {
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== patientId) return p;
          if (memberId === 'INDEX') {
            return {
              ...p,
              posyanduMonitoringRequested: true,
              posyanduId: posyanduInfo?.posyanduId ?? p.posyanduId,
              namaPosyandu: posyanduInfo?.namaPosyandu ?? p.namaPosyandu,
            };
          }
          return {
            ...p,
            familyMembers: p.familyMembers.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    posyanduMonitoringRequested: true,
                    posyanduId: posyanduInfo?.posyanduId ?? m.posyanduId,
                    namaPosyandu: posyanduInfo?.namaPosyandu ?? m.namaPosyandu,
                  }
                : m
            ),
          };
        })
      );
      showToast(
        'Tiket netral pemantauan berat badan & tumbuh kembang bulanan terkirim ke Portal Posyandu terkait (tanpa membuka diagnosis).',
        'success'
      );
    },
    [showToast]
  );

  const triggerSchoolPenjaringan = useCallback(
    (namaSekolah: string, kelasList: string[], targetDate?: string) => {
      const targetKey = normalizeSchoolNameKey(namaSekolah);
      if (!targetKey) return;
      const dateStr = targetDate || getTodayDateStr();

      setPatients((prev) =>
        prev.map((p) => {
          const idxMatches =
            normalizeSchoolNameKey(p.namaSekolah) === targetKey ||
            (p.age >= 4 && p.age <= 18 && normalizeSchoolNameKey(p.schoolName) === targetKey);
          let memberMatched = false;
          const nextMembers = p.familyMembers.map((m) => {
            if (normalizeSchoolNameKey(m.namaSekolah) === targetKey) {
              memberMatched = true;
              return {
                ...m,
                penjaringanSekolahTriggered: true,
                penjaringanSekolahDate: dateStr,
              };
            }
            return m;
          });

          if (!idxMatches && !memberMatched) return p;
          return {
            ...p,
            penjaringanSekolahTriggered: true,
            penjaringanSekolahDate: dateStr,
            familyMembers: nextMembers,
          };
        })
      );

      const kelasLabel = kelasList.length > 0 ? kelasList.join(', ') : 'Kelas Sasaran';
      showToast(
        `Tiket netral "Program Penjaringan Kesehatan Berkala — ${kelasLabel}" berhasil dikirim ke Portal UKS ${namaSekolah} tanpa membuka data klinis.`,
        'success'
      );
    },
    [showToast]
  );

  const confirmSchoolPenjaringan = useCallback(
    (
      namaSekolah: string,
      payload: { confirmedDate: string; readyCount: number; notes?: string }
    ) => {
      const targetKey = normalizeSchoolNameKey(namaSekolah);
      if (!targetKey || !payload.confirmedDate) {
        showToast('Mohon tentukan tanggal pelaksanaan penjaringan kesehatan.', 'error');
        return;
      }

      setPatients((prev) =>
        prev.map((p) => {
          const idxMatches =
            normalizeSchoolNameKey(p.namaSekolah) === targetKey ||
            normalizeSchoolNameKey(p.schoolName) === targetKey;
          const memberMatched = p.familyMembers.some(
            (m) => normalizeSchoolNameKey(m.namaSekolah) === targetKey
          );
          if (!idxMatches && !memberMatched) return p;
          return {
            ...p,
            penjaringanSekolahTriggered: true,
            penjaringanSekolahConfirmedDate: payload.confirmedDate,
            penjaringanSekolahReadyCount: payload.readyCount,
            plannedVisitDate: payload.confirmedDate,
            plannedVisitNotes:
              payload.notes?.trim() ||
              `Konfirmasi UKS ${namaSekolah}: ${payload.readyCount} siswa siap hadir penjaringan berkala.`,
          };
        })
      );

      showToast(
        `Jadwal Penjaringan Kesehatan Berkala ${namaSekolah} (${payload.confirmedDate} • ${payload.readyCount} siswa) terkirim ke Puskesmas Kecamatan Ciracas!`,
        'success'
      );
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    const freshPatients = getInitialPatients().map(normalizePatient);
    const freshLogs = getInitialOutreachLogs();
    setPatients(freshPatients);
    setOutreachLogs(freshLogs);
    setSelectedPatientId(null);
    setNavHistory([]);
    setActiveTab('dashboard');
    setDashboardRwFilter('ALL');
    setPatientRwFilter('ALL');
    setPatientJejaringFilter('ALL');
    setPatientStatusFilter('ALL');
    setPatientSearch('');
    setInterventionRwFilter('ALL');
    setInterventionSubTab('kader');
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(freshPatients));
        window.localStorage.setItem(STORAGE_KEYS.OUTREACH_LOGS, JSON.stringify(freshLogs));
        window.localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(DATA_SCHEMA_VERSION));
      }
    } catch {
      // Abaikan kuota storage penuh
    }
    showToast('Data simulasi SI-PITA CIRACAS dikembalikan ke kondisi awal.', 'success');
  }, [showToast]);

  const value: TptContextValue = {
    isHydrated,
    currentUser,
    patients,
    outreachLogs,
    toast,
    showToast,
    dismissToast,
    activeTab,
    selectedPatientId,
    dashboardRwFilter,
    setDashboardRwFilter,
    patientRwFilter,
    setPatientRwFilter,
    patientJejaringFilter,
    setPatientJejaringFilter,
    patientStatusFilter,
    setPatientStatusFilter,
    patientSearch,
    setPatientSearch,
    interventionRwFilter,
    setInterventionRwFilter,
    interventionSubTab,
    setInterventionSubTab,
    canGoBackNakes,
    navigateNakesTab,
    openPatientDetail,
    jumpToRwPatients,
    jumpToRwInterventions,
    goBackNakes,
    analytics,
    selectedPatient,
    login,
    quickDemoLogin,
    loginFamilyByCodePin,
    quickDemoFamilyLogin,
    logout,
    createGeneXpertPatient,
    createJejaringFinding,
    addFamilyMember,
    updatePatientEducation,
    updatePatientFields,
    toggleRefusalReason,
    updateFamilyMember,
    updateMemberTptOutcome,
    referMemberToHospital,
    recordHospitalReturnStable,
    addSchoolCloseContact,
    updateSchoolCloseContact,
    saveKaderVerification,
    saveKaderScheduleAndEdu,
    saveSideEffectReport,
    recordOutreachLog,
    sendWhatsAppToKader,
    sendWhatsAppToKaderByRw,
    recordJejaringOutreach,
    sendWhatsAppToJejaring,
    updateOutreachLogStatus,
    toggleKaderConsent,
    toggleHasSmartphone,
    saveFamilySelfVerification,
    recordFamilyMedicationTaken,
    reportFamilySymptomTriage,
    resolveFamilySymptomAlert,
    saveKaderNeutralTicket,
    recordPosyanduWeighing,
    requestPosyanduMonitoring,
    triggerSchoolPenjaringan,
    confirmSchoolPenjaringan,
    resetDemoData,
  };

  return <TptContext.Provider value={value}>{children}</TptContext.Provider>;
}

export function useTpt(): TptContextValue {
  const ctx = useContext(TptContext);
  if (!ctx) {
    throw new Error('useTpt must be used within a TptProvider');
  }
  return ctx;
}
