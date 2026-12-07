'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Filter,
  Hospital,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  School,
  ShieldCheck,
  Stethoscope,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KADER_DIRECTORY, RW_LIST } from '@/data/mockData';
import type { RwCode } from '@/types/tpt';
import { useTpt } from '@/context/TptContext';
import { ScheduledVisitsWidget } from '@/components/nakes/ScheduledVisitsWidget';

interface DashboardViewProps {
  onOpenGeneXpert: () => void;
}

export function DashboardView({ onOpenGeneXpert }: DashboardViewProps) {
  const {
    analytics,
    dashboardRwFilter,
    setDashboardRwFilter,
    openPatientDetail,
    jumpToRwPatients,
    jumpToRwInterventions,
    sendWhatsAppToKaderByRw,
  } = useTpt();

  const { tptOutcomeStats } = analytics;

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-[#0F766E]" />
            Monitoring Real-Time Cakupan TPT Ciracas
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Pemantauan kaskade Terapi Pencegahan Tuberkulosis Puskesmas Kecamatan Ciracas (RW
            01–RW 06 &amp; 5 Jejaring).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5">
            <Filter className="w-4 h-4 text-[#0F766E]" />
            <select
              aria-label="Filter wilayah RW dashboard"
              value={dashboardRwFilter}
              onChange={(e) => setDashboardRwFilter(e.target.value as RwCode | 'ALL')}
              className="bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Wilayah (RW 01–06)</option>
              {RW_LIST.map((rw) => (
                <option key={rw} value={rw}>
                  Khusus {rw}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onOpenGeneXpert}
            className="inline-flex items-center gap-2 bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Input GeneXpert Baru
          </button>
        </div>
      </div>

      {/* Notifikasi Prioritas 1: Rujuk Balik RS (Pasien Stabil) */}
      {analytics.returnedReferrals.length > 0 && (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#059669] text-[#FFFFFF] rounded-xl">
                <Hospital className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#059669]">
                  Notifikasi Prioritas: Pasien Rujuk Balik RS (Siap Tindak Lanjut Puskesmas)
                </h3>
                <p className="text-xs text-[#0F172A]">
                  {analytics.returnedReferrals.length} kontak sudah dinyatakan stabil oleh dokter RS
                  rujukan dan akses layanan Puskesmas dibuka kembali.
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analytics.returnedReferrals.map((ref) => (
              <div
                key={`${ref.patientId}-${ref.memberId}`}
                className="bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[11px] font-bold">
                      Rujuk Balik RS (Stabil) — {ref.hospitalLabel}
                    </span>
                    <span className="text-xs font-semibold text-[#475569]">{ref.rw}</span>
                  </div>
                  <p className="font-bold text-sm text-[#0F172A]">
                    {ref.memberName} (Keluarga {ref.patientName})
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Rekomendasi RS ({ref.returnedAt}): &ldquo;{ref.specialistRecommendation}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPatientDetail(ref.patientId)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#FFFFFF] text-xs font-bold transition-colors cursor-pointer"
                >
                  Buka Evaluasi
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notifikasi Prioritas 2: Waspada Penularan Sekolah (Klaster Sekolah Positif TB) */}
      {analytics.schoolClusters.length > 0 && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#DC2626] text-[#FFFFFF] rounded-xl">
                <School className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#DC2626]">
                  Waspada Penularan Sekolah — Klaster TB Siswa Aktif Terkonfirmasi
                </h3>
                <p className="text-xs text-[#0F172A]">
                  Terdapat {analytics.schoolClusters.length} klaster sekolah dengan siswa
                  terkonfirmasi TB aktif. Penelusuran kontak erat kelas &amp; guru wajib dituntaskan.
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analytics.schoolClusters.map((cluster) => (
              <div
                key={cluster.patientId}
                className="bg-[#FFFFFF] border border-[#FECACA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[11px] font-bold">
                      Klaster Sekolah — {cluster.schoolName}
                    </span>
                    <span className="text-xs font-semibold text-[#475569]">{cluster.rw}</span>
                  </div>
                  <p className="font-bold text-sm text-[#0F172A]">
                    Siswa Positif: {cluster.positiveStudentName} (Keluarga {cluster.patientName})
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Kontak erat sekolah terlacak:{' '}
                    <strong className="text-[#0F172A]">{cluster.totalSchoolContacts} orang</strong> •{' '}
                    Belum TPT:{' '}
                    <strong
                      className={
                        cluster.pendingSchoolContacts > 0 ? 'text-[#DC2626]' : 'text-[#059669]'
                      }
                    >
                      {cluster.pendingSchoolContacts} orang
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPatientDetail(cluster.patientId)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-[#FFFFFF] text-xs font-bold transition-colors cursor-pointer"
                >
                  Pantau Klaster Sekolah
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Kartu KPI Utama (5 Kartu: Indeks, Sasaran, Sudah TPT, Warning, Menolak TPT) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#E2E8F0] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Kasus Indeks TB
              </p>
              <h3 className="text-3xl font-bold text-[#0F172A] mt-2">
                {analytics.totalTbPatients}
              </h3>
            </div>
            <div className="p-2.5 bg-[#F0FDFA] rounded-xl text-[#0F766E]">
              <Stethoscope className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-[#475569] mt-3">
            {analytics.totalEducated} dari {analytics.totalTbPatients} keluarga teredukasi (
            {analytics.pctEducated}%)
          </p>
        </div>

        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#E2E8F0] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Sasaran TPT Efektif
              </p>
              <h3 className="text-3xl font-bold text-[#0F172A] mt-2">
                {analytics.effectiveTargets}
              </h3>
            </div>
            <div className="p-2.5 bg-[#F1F5F9] rounded-xl text-[#475569]">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-[#475569] mt-3">
            {analytics.totalExcludedTB > 0
              ? `${analytics.totalExcludedTB} kontak eksklusi TB aktif (OAT)`
              : `Dari ${analytics.totalTargets} total kontak terdaftar`}
          </p>
        </div>

        <div className="bg-[#ECFDF5] p-5 rounded-2xl border border-[#A7F3D0] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                Kontak Mulai / Tuntas TPT
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <h3 className="text-3xl font-bold text-[#059669]">{analytics.totalTptGiven}</h3>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#059669] border border-[#A7F3D0]">
                  {analytics.pctTptGiven}%
                </span>
              </div>
            </div>
            <div className="p-2.5 bg-[#FFFFFF] rounded-xl text-[#059669] border border-[#A7F3D0]">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="w-full bg-[#D1FAE5] rounded-full h-2 mt-3 overflow-hidden">
            <div
              className="bg-[#059669] h-2 rounded-full transition-all duration-500"
              style={{ width: `${analytics.pctTptGiven}%` }}
            />
          </div>
        </div>

        <div className="bg-[#FEF2F2] p-5 rounded-2xl border border-[#FECACA] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
                Warning Belum Tertangani
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <h3 className="text-3xl font-bold text-[#DC2626]">
                  {analytics.activeWarningsCount}
                </h3>
                <span className="text-xs font-semibold text-[#DC2626]">
                  ({analytics.totalPending} kontak)
                </span>
              </div>
            </div>
            <div className="p-2.5 bg-[#FFFFFF] rounded-xl text-[#DC2626] border border-[#FECACA]">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs font-medium text-[#DC2626] mt-3">
            {analytics.activeReferralsCount > 0
              ? `Termasuk ${analytics.activeReferralsCount} dirujuk aktif ke RS`
              : 'Wajib tindak lanjut kader & Puskesmas'}
          </p>
        </div>

        {/* KPI Baru: Akumulasi Total Kasus Menolak TPT */}
        <div className="bg-[#FFFBEB] p-5 rounded-2xl border border-[#FDE68A] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                Total Kasus Menolak TPT
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <h3 className="text-3xl font-bold text-[#D97706]">
                  {analytics.totalRefusalCases}
                </h3>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#D97706] border border-[#FDE68A]">
                  {analytics.refusalPct}%
                </span>
              </div>
            </div>
            <div className="p-2.5 bg-[#FFFFFF] rounded-xl text-[#D97706] border border-[#FDE68A]">
              <Ban className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs font-medium text-[#92400E] mt-3">
            Mewakili {analytics.totalRefusalIndividuals} kontak sasaran yang belum menyetujui TPT
          </p>
        </div>
      </div>

      {/* Ringkasan 5 Status Akhir TPT (Standar Kemenkes RI / WHO) */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">
              Status Perjalanan &amp; Hasil Akhir TPT (Kemenkes RI / Juknis ILTB &amp; WHO)
            </h3>
            <p className="text-xs text-[#475569]">
              Total {tptOutcomeStats.totalInitiatedOrDone} kontak memiliki riwayat inisiasi TPT pada
              wilayah filter aktif.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-3 py-1 rounded-full self-start">
            5 Status Resmi Kemenkes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4">
            <p className="text-xs font-bold text-[#D97706]">1. Sedang Berjalan (On TPT)</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">
              {tptOutcomeStats.onTpt}{' '}
              <span className="text-xs font-semibold text-[#D97706]">
                ({tptOutcomeStats.onTptPct}%)
              </span>
            </p>
            <p className="text-[11px] text-[#475569] mt-1">Bulan 1 – Bulan 3/6 aktif</p>
          </div>

          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-4">
            <p className="text-xs font-bold text-[#059669]">2. Tuntas TPT (Completed)</p>
            <p className="text-2xl font-bold text-[#059669] mt-1">
              {tptOutcomeStats.completed}{' '}
              <span className="text-xs font-semibold">({tptOutcomeStats.completedPct}%)</span>
            </p>
            <p className="text-[11px] text-[#059669] mt-1">Menyelesaikan paket penuh</p>
          </div>

          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4">
            <p className="text-xs font-bold text-[#D97706]">3. Putus Berobat (LTFU)</p>
            <p className="text-2xl font-bold text-[#D97706] mt-1">
              {tptOutcomeStats.ltfu}{' '}
              <span className="text-xs font-semibold">({tptOutcomeStats.ltfuPct}%)</span>
            </p>
            <p className="text-[11px] text-[#475569] mt-1">Tidak melanjutkan / LTFU</p>
          </div>

          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4">
            <p className="text-xs font-bold text-[#DC2626]">4. Gagal TPT (Jadi TB Aktif)</p>
            <p className="text-2xl font-bold text-[#DC2626] mt-1">
              {tptOutcomeStats.failedActiveTb}{' '}
              <span className="text-xs font-semibold">({tptOutcomeStats.failedActiveTbPct}%)</span>
            </p>
            <p className="text-[11px] text-[#DC2626] mt-1">Stop TPT → Masuk OAT</p>
          </div>

          <div className="bg-[#F1F5F9] border border-[#CBD5E1] rounded-xl p-4">
            <p className="text-xs font-bold text-[#475569]">5. Dihentikan Medis</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">
              {tptOutcomeStats.stoppedMedical}{' '}
              <span className="text-xs font-semibold text-[#475569]">
                ({tptOutcomeStats.stoppedMedicalPct}%)
              </span>
            </p>
            <p className="text-[11px] text-[#475569] mt-1">ESO berat / kontraindikasi</p>
          </div>
        </div>
      </div>

      {/* Widget Jadwal Kedatangan Pasien + No-Show Detection */}
      <ScheduledVisitsWidget
        scheduledVisits={analytics.scheduledVisits}
        onOpenPatient={openPatientDetail}
      />

      {/* Alert Log Efek Samping dari Kader / Lapangan */}
      {analytics.sideEffectReports.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Laporan Efek Samping Obat TPT (Pemantauan Kader &amp; Nakes)
                </h3>
                <p className="text-xs text-[#475569]">
                  Keluhan berat (kuning/mata icterus, ruam berat, kesemutan hebat) wajib dievaluasi
                  atau dirujuk ke RSUD.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#F1F5F9] text-[#475569] self-start sm:self-center">
              {analytics.sideEffectReports.length} Keluhan Dilaporkan
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analytics.sideEffectReports.map((rep) => (
              <div
                key={`${rep.patientId}-${rep.memberId}`}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-2 ${
                  rep.isSevere
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : 'bg-[#FFFBEB] border-[#FDE68A]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        rep.isSevere
                          ? 'bg-[#DC2626] text-[#FFFFFF]'
                          : 'bg-[#D97706] text-[#FFFFFF]'
                      }`}
                    >
                      {rep.isSevere ? 'GEJALA BERAT — PERLU EVALUASI / RUJUK' : 'Keluhan Ringan'}
                    </span>
                    <span className="text-xs font-semibold text-[#475569]">
                      {rep.rw} • {rep.reportedAt}
                    </span>
                  </div>
                  <p className="font-bold text-[#0F172A] text-sm mt-2">
                    {rep.memberName} ({rep.memberAge} th) •{' '}
                    <span className="text-[#0F766E]">{rep.regimen}</span>
                  </p>
                  <p className="text-xs text-[#475569]">Keluarga Indeks: {rep.patientName}</p>
                  {rep.severe.length > 0 && (
                    <p className="text-xs font-bold text-[#DC2626] mt-1.5">
                      Berat: {rep.severe.join(', ')}
                    </p>
                  )}
                  {rep.mild.length > 0 && (
                    <p className="text-xs text-[#0F172A] mt-1">Ringan: {rep.mild.join(', ')}</p>
                  )}
                  {rep.notes && (
                    <p className="text-xs italic text-[#475569] mt-1">&ldquo;{rep.notes}&rdquo;</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openPatientDetail(rep.patientId)}
                  className="self-start text-xs font-bold text-[#0F766E] hover:underline cursor-pointer mt-1"
                >
                  Tindak Lanjuti di Rekam Medis →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grafik Utama: Capaian per RW & Distribusi Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#0F172A]">
              Capaian Pemberian TPT per Wilayah (RW 01–RW 06)
            </h3>
            <p className="text-xs text-[#475569]">
              Perbandingan jumlah kontak sasaran yang sudah mendapatkan TPT vs belum tertangani.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.rwStats}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="rw"
                  tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    boxShadow: 'none',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar
                  dataKey="sudahTPT"
                  name="Sudah/Tuntas TPT"
                  stackId="a"
                  fill="#059669"
                  radius={[0, 0, 6, 6]}
                />
                <Bar
                  dataKey="belumTPT"
                  name="Belum TPT (Pending)"
                  stackId="a"
                  fill="#DC2626"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0] flex flex-col">
          <div className="mb-2">
            <h3 className="text-base font-bold text-[#0F172A]">Proporsi Kaskade TPT</h3>
            <p className="text-xs text-[#475569]">
              Distribusi kontak aktif, pending, dan eksklusi OAT
            </p>
          </div>
          <div className="h-60 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {analytics.pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    boxShadow: 'none',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {analytics.pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-[#475569]">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-bold text-[#0F172A]">{item.value} org</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Analitik Penolakan per Jejaring & Sumber Penemuan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Breakdown Penolakan TPT per Jejaring (Tabel + Bar Chart) */}
        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <XCircle className="w-5 h-5 text-[#D97706]" />
                Breakdown Penolakan TPT per Jejaring
              </h3>
              <p className="text-xs text-[#475569]">
                Jejaring dengan tingkat penolakan tinggi &amp; alasan hambatan dominannya.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706]">
              {analytics.totalRefusalCases} Kasus ({analytics.refusalPct}%)
            </span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.refusalByJejaring}
                margin={{ top: 5, right: 10, left: -15, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    boxShadow: 'none',
                  }}
                />
                <Bar
                  dataKey="kasusMenolak"
                  name="Kasus Menolak TPT"
                  fill="#D97706"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]">
                  <th className="py-2.5 px-3 font-bold">Jejaring</th>
                  <th className="py-2.5 px-3 font-bold text-center">Menolak</th>
                  <th className="py-2.5 px-3 font-bold">Sebaran RW</th>
                  <th className="py-2.5 px-3 font-bold">Alasan Dominan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {analytics.refusalByJejaring.map((row) => (
                  <tr key={row.sumber} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{row.sumber}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          row.kasusMenolak > 0
                            ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706]'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {row.kasusMenolak}/{row.totalKasus} ({row.persentaseMenolak}%)
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#0F172A]">
                      {row.rwBreakdown.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {row.rwBreakdown.map((item) => (
                            <span
                              key={item.rw}
                              className="px-2 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[10px] font-bold"
                            >
                              {item.rw} ({item.jumlah} kasus)
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[#475569]">
                      {row.kasusMenolak > 0 ? (
                        <span>
                          {row.alasanDominan} ({row.jumlahAlasanDominan})
                        </span>
                      ) : (
                        <span className="text-[#059669] font-semibold">Tidak ada penolakan</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Distribusi 5 Jejaring & Alasan Hambatan Lapangan */}
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#0F766E]" />
                  Cakupan TPT per Sumber Jejaring (5 Jejaring)
                </h3>
                <p className="text-xs text-[#475569]">
                  Kontribusi kasus indeks &amp; keberhasilan TPT lintas jejaring Ciracas.
                </p>
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.jejaringStats}
                  margin={{ top: 5, right: 10, left: -15, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #CBD5E1',
                      boxShadow: 'none',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="sudahTPT"
                    name="Sudah TPT"
                    stackId="j"
                    fill="#0F766E"
                    radius={[0, 0, 6, 6]}
                  />
                  <Bar
                    dataKey="belumTPT"
                    name="Belum TPT"
                    stackId="j"
                    fill="#D97706"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
            <div className="mb-3">
              <h3 className="text-base font-bold text-[#0F172A]">
                Alasan Hambatan / Penolakan TPT di Lapangan
              </h3>
              <p className="text-xs text-[#475569]">
                Akumulasi temuan Kader RW &amp; Nakes untuk penyesuaian materi konseling.
              </p>
            </div>
            {analytics.barrierCounts.length === 0 ? (
              <div className="h-36 flex items-center justify-center bg-[#F8FAFC] rounded-xl text-sm text-[#475569] border border-[#E2E8F0]">
                Belum ada laporan penolakan TPT pada filter RW ini.
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={analytics.barrierCounts}
                    margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#475569', fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="shortReason"
                      width={130}
                      tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        boxShadow: 'none',
                      }}
                    />
                    <Bar
                      dataKey="jumlah"
                      name="Jumlah Keluarga"
                      fill="#DC2626"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Breakdown Akumulasi Kasus Penolakan TPT per Wilayah (RW 01 – RW 06) */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Ban className="w-5 h-5 text-[#D97706]" />
              Breakdown Akumulasi Kasus Penolakan TPT per Wilayah (RW 01 – RW 06)
            </h3>
            <p className="text-xs text-[#475569]">
              Memetakan jumlah keluarga yang menolak/menunda TPT di tiap RW beserta alasan
              terbanyak dan akses cepat ke Kader RW.
            </p>
          </div>
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] self-start">
            Akumulasi Lintas RW 01–06
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.refusalByRw}
                margin={{ top: 5, right: 10, left: -15, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="rw"
                  tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    boxShadow: 'none',
                  }}
                />
                <Bar
                  dataKey="kasusMenolak"
                  name="Keluarga Menolak TPT"
                  fill="#DC2626"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {analytics.refusalByRw.map((rwItem) => (
              <div
                key={rwItem.rw}
                className={`rounded-xl border-2 p-4 flex flex-col justify-between gap-2.5 transition-all duration-200 ${
                  rwItem.kasusMenolak > 0
                    ? 'bg-[#FFFBEB] border-[#FCD34D] border-l-8 border-l-[#D97706]'
                    : 'bg-[#ECFDF5] border-[#6EE7B7] border-l-8 border-l-[#059669]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0F172A]">{rwItem.rw}</span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        rwItem.kasusMenolak > 0
                          ? 'bg-[#FFFFFF] border border-[#FCA5A5] text-[#DC2626]'
                          : 'bg-[#FFFFFF] border border-[#6EE7B7] text-[#059669]'
                      }`}
                    >
                      {rwItem.kasusMenolak}/{rwItem.totalKasus} menolak ({rwItem.persentaseMenolak}%)
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-1.5">
                    Alasan terbanyak:{' '}
                    <strong className="text-[#0F172A]">
                      {rwItem.kasusMenolak > 0
                        ? `${rwItem.alasanDominan} (${rwItem.jumlahAlasanDominan})`
                        : 'Tidak ada penolakan'}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                  <span className="text-[11px] font-semibold text-[#0F766E] truncate">
                    PIC: {rwItem.kaderName}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      sendWhatsAppToKaderByRw(rwItem.rw, {
                        contactName: `Konseling Penolakan TPT (${rwItem.rw})`,
                        contactAddress: `Wilayah ${rwItem.rw} Ciracas`,
                        customMessage: `Yth. ${rwItem.kaderName} (Kader ${rwItem.rw}),\n\nSalam sehat dari Poli TB Puskesmas Kecamatan Ciracas (SI-PITA CIRACAS). Saat ini tercatat ${rwItem.kasusMenolak} keluarga di ${rwItem.rw} yang menunda/menolak TPT (alasan dominan: ${rwItem.alasanDominan}). Mohon dukungan pendampingan edukasi ulang bersama Tim Puskesmas. Terima kasih. 🙏`,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Hubungi {rwItem.kaderShortName}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Zona Prioritas & Matriks Kinerja RW 01 - RW 06 */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#0F766E]" />
              Matriks Zona Prioritas &amp; Capaian per RW (RW 01 – RW 06)
            </h3>
            <p className="text-xs text-[#475569]">
              Wilayah dengan cakupan TPT &lt; 60% ditandai{' '}
              <strong className="text-[#DC2626]">Zona Merah Prioritas</strong> untuk percepatan
              kunjungan Kader RW.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {analytics.rwStats.map((stat) => {
            const kader = KADER_DIRECTORY.find((k) => k.rw === stat.rw);
            return (
              <div
                key={stat.rw}
                className={`p-5 rounded-2xl border flex flex-col justify-between transition-colors ${
                  stat.isPriorityZone
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-[#0F172A]">{stat.rw}</span>
                    {stat.isPriorityZone ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#DC2626] text-[#FFFFFF]">
                        Zona Prioritas (&lt;60%)
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]">
                        Terkendali
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#475569]">Cakupan TPT Wilayah</span>
                      <span
                        className={`font-bold ${
                          stat.isPriorityZone ? 'text-[#DC2626]' : 'text-[#059669]'
                        }`}
                      >
                        {stat.cakupanPct}% ({stat.sudahTPT}/{stat.totalSasaran})
                      </span>
                    </div>
                    <div className="w-full bg-[#E2E8F0] rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full ${
                          stat.isPriorityZone ? 'bg-[#DC2626]' : 'bg-[#059669]'
                        }`}
                        style={{ width: `${stat.cakupanPct}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                      <div className="bg-[#FFFFFF] p-2 rounded-xl border border-[#E2E8F0]">
                        <p className="text-[10px] text-[#475569]">Indeks TB</p>
                        <p className="font-bold text-sm text-[#0F172A]">{stat.kasusIndeks}</p>
                      </div>
                      <div className="bg-[#FFFFFF] p-2 rounded-xl border border-[#E2E8F0]">
                        <p className="text-[10px] text-[#475569]">Belum TPT</p>
                        <p className="font-bold text-sm text-[#DC2626]">{stat.belumTPT}</p>
                      </div>
                      <div className="bg-[#FFFFFF] p-2 rounded-xl border border-[#E2E8F0]">
                        <p className="text-[10px] text-[#475569]">Warning</p>
                        <p className="font-bold text-sm text-[#D97706]">{stat.warningAktif}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  <div className="text-xs min-w-0">
                    <p className="text-[#475569]">Kader Penanggung Jawab:</p>
                    <p className="font-semibold text-[#0F172A] truncate">{kader?.name}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => jumpToRwPatients(stat.rw)}
                      className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] text-xs font-semibold text-[#0F172A] cursor-pointer"
                    >
                      Pasien
                    </button>
                    {stat.warningAktif > 0 && (
                      <button
                        type="button"
                        onClick={() => jumpToRwInterventions(stat.rw)}
                        className="p-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] cursor-pointer"
                        title={`Kirim tugas ke ${kader?.name}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Action Footer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#F0FDFA] border border-[#99F6E4] p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-[#0F766E] text-[#FFFFFF] rounded-xl shrink-0">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-[#0F172A] text-sm">
              Alur Terpadu SI-PITA Ciracas &amp; Jejaring
            </h4>
            <p className="text-xs text-[#475569] mt-0.5">
              Input GeneXpert, penemuan Pustu/Posyandu/UKS/Klinik, rujukan RSUD, hingga tracing
              kontak erat sekolah terintegrasi real-time.
            </p>
          </div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-[#059669] text-[#FFFFFF] rounded-xl shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-[#0F172A] text-sm">
              Standar Keselamatan Pasien (3-Status Hard-Stop &amp; Rujukan RS)
            </h4>
            <p className="text-xs text-[#475569] mt-0.5">
              Kontak bergejala wajib menuntaskan TCM/Foto Toraks; rujukan RSUD mengunci TPT hingga
              rujuk balik stabil tercatat.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
