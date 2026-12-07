'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Building2,
  CheckCircle2,
  Hospital,
  MessageSquare,
  Plus,
  School,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { JEJARING_LIST, RW_LIST } from '@/data/mockData';
import type { IndexPatient, JejaringContact, RwCode, SumberJejaring } from '@/types/tpt';
import { useTpt } from '@/context/TptContext';
import {
  evaluatePatientTPTStatus,
  getCardThemeClasses,
  getJejaringBadgeClass,
  getPatientCardVisualState,
  getPatientJejaringContact,
  getReferralDisplayHospital,
  isSchoolClusterActive,
  isTbRoCase,
} from '@/utils/tptEngine';
import { EmptyState } from '@/components/ui/EmptyState';

interface PatientListViewProps {
  onOpenGeneXpert: () => void;
  onOpenWhatsApp: (
    patient: IndexPatient,
    channel: 'kader' | 'jejaring',
    jejaringContact?: JejaringContact
  ) => void;
}

export function PatientListView({
  onOpenGeneXpert,
  onOpenWhatsApp,
}: PatientListViewProps) {
  const {
    patients,
    patientRwFilter,
    setPatientRwFilter,
    patientJejaringFilter,
    setPatientJejaringFilter,
    patientStatusFilter,
    setPatientStatusFilter,
    patientSearch,
    setPatientSearch,
    canGoBackNakes,
    goBackNakes,
    openPatientDetail,
  } = useTpt();

  const filteredPatients = useMemo(() => {
    const searchLower = patientSearch.toLowerCase();
    return patients.filter((p) => {
      const st = evaluatePatientTPTStatus(p);
      const matchRw = patientRwFilter === 'ALL' || p.rw === patientRwFilter;
      const matchJejaring =
        patientJejaringFilter === 'ALL' || p.sumberJejaring === patientJejaringFilter;
      const matchStatus =
        patientStatusFilter === 'ALL' ||
        (patientStatusFilter === 'WARNING' && st.warningActive) ||
        (patientStatusFilter === 'SAFE' && !st.warningActive);
      const pic = getPatientJejaringContact(p);
      const matchSearch =
        p.name.toLowerCase().includes(searchLower) ||
        p.rmNumber.toLowerCase().includes(searchLower) ||
        p.address.toLowerCase().includes(searchLower) ||
        p.sumberJejaring.toLowerCase().includes(searchLower) ||
        (p.schoolName ? p.schoolName.toLowerCase().includes(searchLower) : false) ||
        (pic ? `${pic.namaUnit} ${pic.namaPic}`.toLowerCase().includes(searchLower) : false);

      return matchRw && matchJejaring && matchStatus && matchSearch;
    });
  }, [patients, patientRwFilter, patientJejaringFilter, patientStatusFilter, patientSearch]);

  const clearFilters = () => {
    setPatientSearch('');
    setPatientRwFilter('ALL');
    setPatientJejaringFilter('ALL');
    setPatientStatusFilter('ALL');
  };

  return (
    <div className="space-y-5">
      {/* Bar Tombol Kembali & Aksi Atas */}
      {canGoBackNakes && (
        <div className="flex items-center">
          <button
            type="button"
            onClick={goBackNakes}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] text-sm font-bold text-[#0F172A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#E2E8F0] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Daftar Kasus Indeks TB &amp; Skrining Kontak Serumah
            </h2>
            <p className="text-xs text-[#475569]">
              Menampilkan {filteredPatients.length} dari {patients.length} kasus indeks aktif
              Puskesmas Kecamatan Ciracas.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGeneXpert}
            className="inline-flex items-center justify-center gap-2 bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Input Kasus TB Baru
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#475569] absolute left-3.5 top-3" />
            <input
              type="text"
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
              placeholder="Cari nama, RM, sekolah, atau PIC..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <select
            aria-label="Filter RW pasien"
            value={patientRwFilter}
            onChange={(e) => setPatientRwFilter(e.target.value as RwCode | 'ALL')}
            className="px-4 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] font-medium focus:outline-none focus:border-[#0F766E] cursor-pointer"
          >
            <option value="ALL">Semua RW (RW 01–06)</option>
            {RW_LIST.map((rw) => (
              <option key={rw} value={rw}>
                {rw}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter sumber jejaring pasien"
            value={patientJejaringFilter}
            onChange={(e) => setPatientJejaringFilter(e.target.value as SumberJejaring | 'ALL')}
            className="px-4 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] font-medium focus:outline-none focus:border-[#0F766E] cursor-pointer"
          >
            <option value="ALL">Semua Jejaring (5 Sumber)</option>
            {JEJARING_LIST.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status TPT pasien"
            value={patientStatusFilter}
            onChange={(e) =>
              setPatientStatusFilter(e.target.value as 'ALL' | 'WARNING' | 'SAFE')
            }
            className="px-4 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] font-medium focus:outline-none focus:border-[#0F766E] cursor-pointer"
          >
            <option value="ALL">Semua Status TPT</option>
            <option value="WARNING">Warning (TPT Belum Terpenuhi)</option>
            <option value="SAFE">Aman (Semua Sasaran Terlindungi)</option>
          </select>
        </div>
      </div>

      {/* Patient Cards */}
      {filteredPatients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Tidak ada data pasien yang cocok"
          description="Coba ubah kata kunci pencarian atau reset filter wilayah dan jejaring untuk melihat kasus indeks lainnya."
          actionLabel="Reset Semua Filter"
          onAction={clearFilters}
        />
      ) : (
        <div className="space-y-3">
          {filteredPatients.map((p) => {
            const st = evaluatePatientTPTStatus(p);
            const roCase = isTbRoCase(p.geneXpertResult);
            const pic = getPatientJejaringContact(p);
            const clusterActive = isSchoolClusterActive(p);
            const visualState = getPatientCardVisualState(p);
            const theme = getCardThemeClasses(visualState.tier);
            const activeReferredMembers = p.familyMembers.filter(
              (m) => m.referral?.status === 'referred'
            );
            const returnedMembers = p.familyMembers.filter(
              (m) => m.referral?.status === 'returned_stable'
            );

            return (
              <div
                key={p.id}
                className={`rounded-2xl overflow-hidden ${theme.cardClass}`}
              >
                <div
                  className={`px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${theme.ribbonClass}`}
                >
                  <span>{visualState.ribbonText}</span>
                  <span>
                    {p.isSchoolCloseContactEmr
                      ? `Jemput Bola Kontak Erat Sekolah • ${p.rw}`
                      : `${p.rmNumber} • ${p.rw}`}
                  </span>
                </div>
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#CBD5E1] text-[#0F172A]">
                        {p.rmNumber}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E]">
                        {p.rw}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${getJejaringBadgeClass(
                          p.sumberJejaring
                        )}`}
                      >
                        {p.sumberJejaring}
                      </span>
                      {p.isSchoolCloseContactEmr && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#0F766E] text-[#FFFFFF]">
                          <School className="w-3.5 h-3.5" />
                          Jemput Bola Kontak Erat Sekolah
                        </span>
                      )}
                      {roCase && (
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
                          TB RO (Resisten Rifampisin)
                        </span>
                      )}
                      {clusterActive && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#DC2626] text-[#FFFFFF]">
                          <School className="w-3.5 h-3.5" />
                          Klaster Sekolah — {p.schoolName || pic?.namaUnit || 'Sekolah'}
                        </span>
                      )}
                      {activeReferredMembers.map((rm) => (
                        <span
                          key={rm.id}
                          className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]"
                        >
                          <Hospital className="w-3.5 h-3.5" />
                          Dirujuk ke {getReferralDisplayHospital(rm.referral!)}
                        </span>
                      ))}
                      {returnedMembers.map((rm) => (
                        <span
                          key={rm.id}
                          className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]"
                        >
                          <Hospital className="w-3.5 h-3.5" />
                          Rujuk Balik RS (Stabil)
                        </span>
                      ))}
                      {p.fieldVerified && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]">
                          <UserCheck className="w-3 h-3" />
                          Terverifikasi Kader
                        </span>
                      )}
                      {p.refusedTPT && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706]">
                          <Ban className="w-3 h-3" />
                          Menolak TPT
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-[#0F172A]">
                        {p.name}{' '}
                        <span className="text-sm font-normal text-[#475569]">
                          ({p.gender}, {p.age} th) • {p.address}
                        </span>
                      </h3>
                      <p className="text-xs text-[#475569] mt-0.5">
                        GeneXpert: <strong className="text-[#0F172A]">{p.geneXpertResult}</strong> •
                        Tgl Diagnosis: {p.diagnosisDate}
                      </p>
                      {pic && (
                        <p className="text-xs text-[#0F766E] mt-1 flex flex-wrap items-center gap-1.5 font-medium">
                          <Building2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                          <span>
                            PIC Jejaring: <strong className="text-[#0F172A]">{pic.namaUnit}</strong>{' '}
                            ({pic.namaPic} — {pic.jabatan})
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="text-[#475569]">
                        Edukasi:{' '}
                        <strong className={p.educated ? 'text-[#059669]' : 'text-[#DC2626]'}>
                          {p.educated ? 'Sudah Konseling' : 'Belum'}
                        </strong>
                      </span>
                      <span className="text-[#475569]">
                        Kontak Serumah:{' '}
                        <strong className="text-[#0F172A]">
                          {st.eligibleMembers.length} orang
                        </strong>
                      </span>
                      <span className="text-[#475569]">
                        Sudah TPT:{' '}
                        <strong className="text-[#059669]">
                          {st.completedMembers.length}/
                          {Math.max(st.eligibleMembers.length - st.excludedMembers.length, 0)}{' '}
                          sasaran
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Status & Action Buttons */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-2.5 shrink-0">
                    {st.warningActive ? (
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-bold">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{st.statusLabel}</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{st.statusLabel}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {st.warningActive && (
                        <button
                          type="button"
                          onClick={() => onOpenWhatsApp(p, 'kader')}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          WA Kader
                        </button>
                      )}
                      {pic && (
                        <button
                          type="button"
                          onClick={() => onOpenWhatsApp(p, 'jejaring', pic)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#0F766E]" />
                          Hubungi PIC
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openPatientDetail(p.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Kelola Kaskade TPT
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
