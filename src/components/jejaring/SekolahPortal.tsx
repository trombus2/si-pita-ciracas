'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Lock,
  LogOut,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  PUSKESMAS_NAME,
  PUSKESMAS_PROGRAMMER_TB,
  RW_LIST,
} from '@/data/mockData';
import type { NewJejaringFindingForm, RwCode } from '@/types/tpt';
import {
  analyzeSchoolClusters,
  evaluatePatientTPTStatus,
  formatDateIndo,
  getCardThemeClasses,
  isVisitNoShow,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';
import { SipitaLogo } from '@/components/ui/SipitaLogo';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResetConfirmModal } from '@/components/ui/ResetConfirmModal';

type SchoolFilterTab = 'all' | 'pending' | 'done';

function normalizeSchoolUnitKey(name?: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Portal Sekolah / UKS — Zero-Leak Privacy-by-Design (Anti-Stigma Siswa).
 * Seluruh alur dibingkai netral sebagai "Program Penjaringan Kesehatan Berkala Sekolah"
 * tanpa pernah membuka diagnosis klinis maupun identitas siswa yang sedang berobat.
 */
export function SekolahPortal() {
  const {
    currentUser,
    patients,
    logout,
    updatePatientFields,
    saveKaderScheduleAndEdu,
    createJejaringFinding,
    confirmSchoolPenjaringan,
    showToast,
    resetDemoData,
  } = useTpt();

  const [filterTab, setFilterTab] = useState<SchoolFilterTab>('all');
  const [navHistory, setNavHistory] = useState<SchoolFilterTab[]>([]);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  // State konfirmasi tiket penjaringan berkala per sekolah
  const [penjaringanDateDraft, setPenjaringanDateDraft] = useState<string>('');
  const [penjaringanReadyCountDraft, setPenjaringanReadyCountDraft] = useState<string>('32');
  const [penjaringanNotesDraft, setPenjaringanNotesDraft] = useState<string>('');

  const [registerForm, setRegisterForm] = useState<NewJejaringFindingForm>({
    indexName: '',
    indexAge: '38',
    indexGender: 'L',
    rw: currentUser?.rw || 'RW 03',
    address: '',
    geneXpertResult: 'MTB Detected - Rifampisin Sensitif',
    contactName: '',
    contactAge: '13',
    contactRelation: 'Siswa',
    notes: '',
  });

  const navigateTab = (next: SchoolFilterTab) => {
    if (next === filterTab) return;
    setNavHistory((prev) => [...prev.slice(-15), filterTab]);
    setFilterTab(next);
  };

  const goBackTab = () => {
    setNavHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setFilterTab(last);
      return prev.slice(0, -1);
    });
  };

  const mySchoolId = currentUser?.jejaringContactId || '';
  const mySchoolName = currentUser?.namaUnit || 'UKS Sekolah Ciracas';
  const mySchoolKey = normalizeSchoolUnitKey(mySchoolName);

  // Tiket Program Penjaringan Kesehatan Berkala yang dipicu Puskesmas untuk sekolah ini (100% Netral, tanpa nama siswa sakit)
  const triggeredScreeningTickets = useMemo(() => {
    const allGroups = analyzeSchoolClusters(patients);
    return allGroups
      .filter((grp) => {
        if (!grp.penjaringanTriggered) return false;
        if (mySchoolId && grp.sekolahId === mySchoolId) return true;
        const gk = normalizeSchoolUnitKey(grp.namaSekolah);
        return gk === mySchoolKey || gk.includes(mySchoolKey) || mySchoolKey.includes(gk);
      })
      .map((grp) => ({
        normalizedKey: grp.normalizedKey,
        namaSekolah: grp.namaSekolah,
        classesAffected: grp.classesAffected,
        penjaringanDate: grp.penjaringanDate,
        penjaringanConfirmedDate: grp.penjaringanConfirmedDate,
        penjaringanReadyCount: grp.penjaringanReadyCount,
      }));
  }, [patients, mySchoolId, mySchoolKey]);

  // Daftar koordinasi jadwal wali murid (terisolasi untuk sekolah ini saja, tanpa status diagnostik)
  const schoolRecords = useMemo(() => {
    return patients
      .filter((p) => {
        if (p.isSchoolCloseContactEmr) return false;
        const matchUnit =
          (mySchoolId && p.jejaringContactId === mySchoolId) ||
          normalizeSchoolUnitKey(p.namaSekolah) === mySchoolKey ||
          normalizeSchoolUnitKey(p.schoolName) === mySchoolKey ||
          p.familyMembers.some(
            (m) =>
              (mySchoolId && m.sekolahId === mySchoolId) ||
              normalizeSchoolUnitKey(m.namaSekolah) === mySchoolKey
          );
        // Jangan tampilkan pasien indeks usia sekolah secara eksplisit sebagai daftar individu penderita
        if (p.age >= 4 && p.age <= 18 && p.tipeKasusTbAnak) {
          return false;
        }
        return matchUnit && p.sumberJejaring === 'Sekolah / UKS';
      })
      .sort((a, b) => {
        const aNoShow = isVisitNoShow(a);
        const bNoShow = isVisitNoShow(b);
        if (aNoShow !== bNoShow) return aNoShow ? -1 : 1;
        return 0;
      });
  }, [patients, mySchoolId, mySchoolKey]);

  const kpis = useMemo(() => {
    const totalWali = schoolRecords.length;
    let sudahHadir = 0;
    let perluKoordinasi = 0;

    schoolRecords.forEach((p) => {
      const st = evaluatePatientTPTStatus(p);
      if (!st.warningActive) sudahHadir += 1;
      else perluKoordinasi += 1;
    });

    return {
      totalTickets: triggeredScreeningTickets.length,
      totalWali,
      sudahHadir,
      perluKoordinasi,
    };
  }, [schoolRecords, triggeredScreeningTickets.length]);

  const displayedRecords = useMemo(() => {
    return schoolRecords.filter((p) => {
      const st = evaluatePatientTPTStatus(p);
      if (filterTab === 'pending') return st.warningActive;
      if (filterTab === 'done') return !st.warningActive;
      return true;
    });
  }, [schoolRecords, filterTab]);

  const handleConsultPuskesmasWA = () => {
    const text = `Halo Petugas UKS ${PUSKESMAS_NAME}, saya ${currentUser?.name || 'Pembina UKS'} (${mySchoolName}). Saya ingin berkoordinasi mengenai jadwal Program Penjaringan Kesehatan Berkala siswa melalui SI-PITA CIRACAS.`;
    const url = `https://wa.me/${PUSKESMAS_PROGRAMMER_TB.noWa}?text=${encodeURIComponent(text)}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerForm.contactName.trim() || !registerForm.indexName.trim()) {
      showToast('Mohon lengkapi nama siswa dan nama orang tua / wali.', 'warning');
      return;
    }
    const created = createJejaringFinding(registerForm);
    if (created) {
      setRegisterForm({
        indexName: '',
        indexAge: '38',
        indexGender: 'L',
        rw: currentUser?.rw || 'RW 03',
        address: '',
        geneXpertResult: 'MTB Detected - Rifampisin Sensitif',
        contactName: '',
        contactAge: '13',
        contactRelation: 'Siswa',
        notes: '',
      });
      setShowRegisterModal(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-24 sm:pb-14">
      {/* Header Netral UKS */}
      <header className="bg-[#0F766E] text-[#FFFFFF] px-4 sm:px-6 py-4 sticky top-0 z-30 border-b border-[#115E59]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SipitaLogo size="sm" onDarkHeader />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFFFFF] text-[#0F766E]">
                  SI-PITA CIRACAS • UKS Sekolah
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#CCFBF1] font-semibold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {PUSKESMAS_NAME}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight mt-0.5 break-words">
                Program Penjaringan Kesehatan Berkala Sekolah
              </h1>
              <p className="text-xs sm:text-sm text-[#CCFBF1]">
                Unit: <strong>{mySchoolName}</strong> • PIC: <strong>{currentUser?.name}</strong>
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
              <span>Hubungi Petugas UKS Puskesmas</span>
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

        {/* Banner Privacy-by-Design Anti-Stigma Siswa */}
        <div className="bg-[#F0FDFA] border-2 border-[#99F6E4] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-[#0F766E] text-[#FFFFFF] rounded-xl shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                Penjaringan Kesehatan Berkala &amp; Kerahasiaan Medis Siswa
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5 leading-relaxed">
                Sesuai perlindungan data medis siswa, seluruh hasil pemeriksaan klinis hanya dibuka
                oleh dokter di {PUSKESMAS_NAME}. Pembina UKS membantu mengoordinasikan jadwal
                penjaringan kesehatan kelas dan kehadiran orang tua/siswa secara netral.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs sm:text-sm font-bold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Daftarkan Siswa Penjaringan</span>
          </button>
        </div>

        {/* ============================================================ */}
        {/* TIKET PENJARINGAN KESEHATAN BERKALA DARI PUSKESMAS CIRACAS   */}
        {/* ============================================================ */}
        {triggeredScreeningTickets.length > 0 && (
          <div className="space-y-4">
            {triggeredScreeningTickets.map((ticket) => {
              const isConfirmed = Boolean(ticket.penjaringanConfirmedDate);
              const cardTheme = getCardThemeClasses(isConfirmed ? 'green' : 'amber');
              const kelasLabel =
                ticket.classesAffected.length > 0
                  ? ticket.classesAffected.join(', ')
                  : 'Kelas Sasaran';

              return (
                <div
                  key={ticket.normalizedKey}
                  className={`rounded-2xl overflow-hidden transition-all duration-200 ${cardTheme.cardClass}`}
                >
                  <div
                    className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${cardTheme.ribbonClass}`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4" />
                      {isConfirmed
                        ? `JADWAL TERKONFIRMASI — ${formatDateIndo(
                            ticket.penjaringanConfirmedDate || ''
                          )} (${ticket.penjaringanReadyCount || 0} Siswa Siap Hadir)`
                        : 'UNDANGAN PENJARINGAN KESEHATAN BERKALA — MOHON KONFIRMASI JADWAL UKS'}
                    </span>
                    <span>{PUSKESMAS_NAME}</span>
                  </div>

                  <div className="p-5 sm:p-6 bg-[#FFFFFF]/85 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#0F172A]">
                        Program Penjaringan Kesehatan Berkala — {kelasLabel} ({PUSKESMAS_NAME})
                      </h3>
                      <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                        Tim kesehatan sekolah {PUSKESMAS_NAME} menjadwalkan pemeriksaan kesehatan
                        berkala (cek pertumbuhan, kebugaran, dan skrining kesehatan umum) untuk
                        siswa pada <strong>{kelasLabel}</strong> di{' '}
                        <strong>{ticket.namaSekolah}</strong>. Mohon konfirmasi tanggal pelaksanaan
                        serta perkiraan jumlah siswa yang siap mengikuti kegiatan.
                      </p>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const effectiveDate =
                          penjaringanDateDraft ||
                          ticket.penjaringanConfirmedDate ||
                          ticket.penjaringanDate ||
                          '';
                        const countNum = Number(penjaringanReadyCountDraft);
                        if (!effectiveDate || Number.isNaN(countNum) || countNum <= 0) {
                          showToast(
                            'Mohon isi tanggal pelaksanaan dan jumlah siswa yang siap hadir.',
                            'warning'
                          );
                          return;
                        }
                        confirmSchoolPenjaringan(ticket.namaSekolah, {
                          confirmedDate: effectiveDate,
                          readyCount: countNum,
                          notes: penjaringanNotesDraft,
                        });
                      }}
                      className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Tanggal Pelaksanaan Penjaringan *
                          </label>
                          <input
                            type="date"
                            required
                            value={
                              penjaringanDateDraft ||
                              ticket.penjaringanConfirmedDate ||
                              ticket.penjaringanDate ||
                              ''
                            }
                            onChange={(e) => setPenjaringanDateDraft(e.target.value)}
                            className="w-full min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Jumlah Siswa Siap Hadir *
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            max={500}
                            value={penjaringanReadyCountDraft}
                            onChange={(e) => setPenjaringanReadyCountDraft(e.target.value)}
                            className="w-full min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Catatan Ruang / Waktu UKS
                          </label>
                          <input
                            type="text"
                            placeholder="Misal: Ruang UKS pukul 08.30 WIB"
                            value={penjaringanNotesDraft}
                            onChange={(e) => setPenjaringanNotesDraft(e.target.value)}
                            className="w-full min-h-[44px] px-3 bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {isConfirmed && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669]">
                            <CheckCircle2 className="w-4 h-4" />
                            Sudah terkonfirmasi ke {PUSKESMAS_NAME} ({ticket.penjaringanReadyCount}{' '}
                            siswa)
                          </span>
                        )}
                        <button
                          type="submit"
                          className="ml-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs sm:text-sm font-bold cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>
                            {isConfirmed
                              ? 'Perbarui Konfirmasi Jadwal Penjaringan'
                              : 'Konfirmasi Tanggal & Jumlah Siswa ke Puskesmas'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Kartu KPI Netral Sekolah */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Jadwal Penjaringan Kelas Aktif
            </p>
            <p className="text-3xl font-bold text-[#0F172A] mt-2">
              {kpis.totalTickets} Program
            </p>
            <p className="text-xs text-[#475569] mt-1">
              Undangan pemeriksaan berkala resmi dari {PUSKESMAS_NAME}.
            </p>
          </div>
          <div className="bg-[#ECFDF5] border border-[#6EE7B7] rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Wali Murid Selesai Pemeriksaan
            </p>
            <p className="text-3xl font-bold text-[#059669] mt-2">{kpis.sudahHadir} Keluarga</p>
            <p className="text-xs text-[#0F172A] mt-1">
              Sudah hadir pemeriksaan kesehatan berkala di Puskesmas.
            </p>
          </div>
          <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              Perlu Koordinasi Wali Murid
            </p>
            <p className="text-3xl font-bold text-[#D97706] mt-2">
              {kpis.perluKoordinasi} Keluarga
            </p>
            <p className="text-xs text-[#0F172A] mt-1">
              Menunggu konfirmasi tanggal kunjungan bersama orang tua / wali.
            </p>
          </div>
        </div>

        {/* Tab Filter */}
        <div className="flex flex-wrap items-center gap-2 bg-[#FFFFFF] p-2 rounded-2xl border border-[#E2E8F0]">
          {[
            { id: 'all' as const, label: `Semua Koordinasi Wali (${schoolRecords.length})` },
            { id: 'pending' as const, label: `Perlu Koordinasi Jadwal (${kpis.perluKoordinasi})` },
            { id: 'done' as const, label: `Sudah Hadir Pemeriksaan (${kpis.sudahHadir})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                filterTab === tab.id
                  ? 'bg-[#0F766E] text-[#FFFFFF]'
                  : 'bg-transparent text-[#0F172A] hover:bg-[#F0FDFA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Daftar Koordinasi Wali Murid (100% Netral & Tanpa Mengidentifikasi Siswa Sakit) */}
        {displayedRecords.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="Belum Ada Daftar Koordinasi Wali Murid pada Kategori Ini"
            description="Gunakan kartu Konfirmasi Penjaringan Kelas di atas atau tombol Daftarkan Siswa Penjaringan untuk mengajukan jadwal pemeriksaan kesehatan berkala."
            tone="white"
          />
        ) : (
          <div className="space-y-4">
            {displayedRecords.map((record) => {
              const st = evaluatePatientTPTStatus(record);
              const noShow = isVisitNoShow(record);
              const tier = noShow
                ? 'red'
                : !st.warningActive
                ? 'green'
                : record.plannedVisitDate || record.kaderEducated
                ? 'amber'
                : 'red';
              const theme = getCardThemeClasses(tier);

              const neutralParticipantCount = Math.max(
                (record.familyMembers || []).filter((m) => Number(m.age) >= 5 && Number(m.age) <= 20)
                  .length,
                1
              );

              return (
                <div key={record.id} className={`rounded-2xl overflow-hidden ${theme.cardClass}`}>
                  <div
                    className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${theme.ribbonClass}`}
                  >
                    <span>
                      {noShow
                        ? `JADWAL PEMERIKSAAN TERLEWAT (${formatDateIndo(
                            record.plannedVisitDate
                          )}) — Mohon Jadwalkan Ulang`
                        : !st.warningActive
                        ? 'SELESAI — Sudah Hadir Pemeriksaan Kesehatan Berkala'
                        : record.plannedVisitDate
                        ? `TERJADWAL PEMERIKSAAN (${formatDateIndo(record.plannedVisitDate)})`
                        : 'MENUNGGU KONFIRMASI JADWAL ORANG TUA / WALI'}
                    </span>
                    <span>Program Penjaringan Kesehatan</span>
                  </div>

                  <div className="p-5 sm:p-6 bg-[#FFFFFF]/80 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold">
                            {record.rw}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-bold">
                            {mySchoolName}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-xs font-bold">
                            <Users className="w-3.5 h-3.5" />
                            {neutralParticipantCount} Peserta Penjaringan
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-[#0F172A]">
                          Wali Murid / Keluarga {record.name}
                        </h3>
                        <p className="text-xs text-[#475569] mt-1 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
                          <span>{record.address}</span>
                        </p>
                      </div>
                    </div>

                    {/* Koordinasi Jadwal Kehadiran Orang Tua / Siswa */}
                    <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#0F172A] mb-1.5">
                            Komunikasi Orang Tua / Wali Murid:
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                saveKaderScheduleAndEdu(record.id, { kaderEducated: false })
                              }
                              className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                                !record.kaderEducated
                                  ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                                  : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                              }`}
                            >
                              Belum Dihubungi
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                saveKaderScheduleAndEdu(record.id, { kaderEducated: true })
                              }
                              className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                                record.kaderEducated
                                  ? 'bg-[#059669] text-[#FFFFFF] border-[#059669]'
                                  : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                              }`}
                            >
                              ✓ Sudah Dihubungi
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-[#0F172A] mb-1.5 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
                            Tanggal Rencana Kehadiran ke {PUSKESMAS_NAME}:
                          </label>
                          <input
                            type="date"
                            value={record.plannedVisitDate || ''}
                            onChange={(e) =>
                              updatePatientFields(record.id, { plannedVisitDate: e.target.value })
                            }
                            className="w-full px-3.5 py-2 text-sm font-bold bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                        <div className="flex-1">
                          <label className="block text-xs font-bold text-[#0F172A] mb-1">
                            Catatan Koordinasi UKS (Administratif):
                          </label>
                          <input
                            type="text"
                            placeholder="Contoh: Wali murid bersedia mengantar siswa hari Kamis pagi..."
                            value={record.plannedVisitNotes || ''}
                            onChange={(e) =>
                              updatePatientFields(record.id, { plannedVisitNotes: e.target.value })
                            }
                            className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            saveKaderScheduleAndEdu(record.id, {
                              kaderEducated: true,
                              plannedVisitDate: record.plannedVisitDate,
                              plannedVisitNotes: record.plannedVisitNotes,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold cursor-pointer shrink-0"
                        >
                          <Send className="w-4 h-4" />
                          <span>Simpan Jadwal Kehadiran</span>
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
            SI-PITA CIRACAS • Program Penjaringan Kesehatan Sekolah ({mySchoolName})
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
          className="w-full min-h-[50px] bg-[#0F766E] text-[#FFFFFF] text-sm font-bold rounded-full px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Phone className="w-4 h-4 text-[#A7F3D0]" />
          <span>Hubungi Petugas UKS Puskesmas (WA)</span>
        </button>
      </div>

      {/* Modal Netral Daftarkan Siswa untuk Penjaringan Kesehatan */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full border border-[#E2E8F0] overflow-hidden">
            <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#CCFBF1]" />
                <div>
                  <h3 className="font-bold text-base">
                    Daftarkan Siswa Penjaringan Kesehatan Berkala
                  </h3>
                  <p className="text-xs text-[#CCFBF1]">
                    Langsung masuk antrean penjadwalan {PUSKESMAS_NAME}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                aria-label="Tutup form pendaftaran"
                className="text-[#CCFBF1] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Nama Lengkap Siswa *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: An. Bagas Pratama"
                    value={registerForm.contactName}
                    onChange={(e) =>
                      setRegisterForm((f) => ({ ...f, contactName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Usia Siswa (Tahun) *
                  </label>
                  <input
                    type="number"
                    required
                    min={5}
                    max={20}
                    value={registerForm.contactAge}
                    onChange={(e) =>
                      setRegisterForm((f) => ({ ...f, contactAge: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Wilayah Domisili (RW) *
                  </label>
                  <select
                    aria-label="Wilayah Domisili RW"
                    value={registerForm.rw}
                    onChange={(e) =>
                      setRegisterForm((f) => ({ ...f, rw: e.target.value as RwCode }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                  >
                    {RW_LIST.map((rw) => (
                      <option key={rw} value={rw}>
                        {rw}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Nama Orang Tua / Wali Murid *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Bpk. Hendra Wijaya"
                    value={registerForm.indexName}
                    onChange={(e) =>
                      setRegisterForm((f) => ({ ...f, indexName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Alamat Domisili
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Jl. Raya Ciracas No. 12"
                    value={registerForm.address}
                    onChange={(e) => setRegisterForm((f) => ({ ...f, address: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Catatan Jadwal / Kelas (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Kelas 8B, mohon dijadwalkan pemeriksaan berkala hari Jumat."
                    value={registerForm.notes}
                    onChange={(e) => setRegisterForm((f) => ({ ...f, notes: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#475569] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  Kirim ke Jadwal Puskesmas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ResetConfirmModal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={resetDemoData}
      />
    </div>
  );
}
