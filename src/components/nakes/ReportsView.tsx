'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useTpt } from '@/context/TptContext';
import {
  downloadCSV,
  exportIndividualTargetsCSV,
  exportRwSummaryCSV,
} from '@/utils/tptEngine';
import { ResetConfirmModal } from '@/components/ui/ResetConfirmModal';
import { SipitaLogo } from '@/components/ui/SipitaLogo';

export function ReportsView() {
  const {
    patients,
    outreachLogs,
    analytics,
    canGoBackNakes,
    goBackNakes,
    resetDemoData,
    showToast,
  } = useTpt();
  const [showResetModal, setShowResetModal] = useState(false);

  const handleExportPatients = () => {
    const filename = exportRwSummaryCSV(analytics.rwStats);
    showToast(`File ${filename} (Rekap RW & Capaian) berhasil diunduh.`, 'success');
  };

  const handleExportContacts = () => {
    const filename = exportIndividualTargetsCSV(patients);
    showToast(
      `File ${filename} (Detail Kontak, Rujukan RS & 5 Status TPT) berhasil diunduh.`,
      'success'
    );
  };

  const handleExportLogs = () => {
    const filename = `SIPITA_Ciracas_Log_Intervensi_${new Date().toISOString().slice(0, 10)}.csv`;
    downloadCSV(
      filename,
      ['Waktu', 'RW', 'Kanal', 'Penerima Tugas', 'Pasien Indeks', 'Ringkasan Target', 'Status'],
      outreachLogs.map((l) => [
        l.sentAt,
        l.rw,
        l.channelType === 'jejaring' ? `Jejaring (${l.sumberJejaring || ''})` : 'Kader RW',
        l.kaderName,
        l.patientName,
        l.targetSummary,
        l.status,
      ])
    );
    showToast(`File ${filename} berhasil diunduh.`, 'success');
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Bar Navigasi Kembali & Tombol Cetak */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        {canGoBackNakes ? (
          <button
            type="button"
            onClick={goBackNakes}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] text-sm font-bold text-[#0F172A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-sm font-semibold transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Cetak Ringkasan Laporan
        </button>
      </div>

      {/* Header Identitas Laporan / Cetak Resmi */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-4">
            <SipitaLogo size="lg" />
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                SI-PITA CIRACAS — Laporan Capaian &amp; Kaskade TPT
              </h2>
              <p className="text-xs font-medium text-[#475569] mt-0.5">
                Sistem Penelusuran Imunisasi dan Terapi Pencegahan TB Ciracas • Puskesmas
                Kecamatan Ciracas
              </p>
            </div>
          </div>
          <div className="text-xs text-[#475569] sm:text-right">
            <p className="font-semibold text-[#0F172A]">Periode Aktif Pelaporan SITB</p>
            <p>Tanggal Cetak: {new Date().toLocaleDateString('id-ID')}</p>
          </div>
        </div>

        {/* Ringkasan Eksekutif Angka */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5">
            <p className="text-xs text-[#475569]">Total Kasus Indeks TB</p>
            <p className="text-xl font-bold text-[#0F172A] mt-0.5">{analytics.totalTbPatients}</p>
          </div>
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5">
            <p className="text-xs text-[#059669]">Cakupan Pemberian TPT</p>
            <p className="text-xl font-bold text-[#059669] mt-0.5">
              {analytics.pctTptGiven}% ({analytics.totalTptGiven}/{analytics.effectiveTargets})
            </p>
          </div>
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3.5">
            <p className="text-xs text-[#D97706]">Kasus Menolak TPT</p>
            <p className="text-xl font-bold text-[#D97706] mt-0.5">
              {analytics.totalRefusalCases} ({analytics.refusalPct}%)
            </p>
          </div>
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5">
            <p className="text-xs text-[#DC2626]">Tuntas vs LTFU / Gagal</p>
            <p className="text-xl font-bold text-[#0F172A] mt-0.5">
              {analytics.tptOutcomeStats.completed} /{' '}
              <span className="text-[#DC2626]">
                {analytics.tptOutcomeStats.ltfu + analytics.tptOutcomeStats.failedActiveTb}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Export Cards */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0] space-y-5 no-print">
        <div>
          <h3 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#0F766E]" />
            Ekspor Laporan SITB &amp; Audit Dinas Kesehatan (CSV)
          </h3>
          <p className="text-xs text-[#475569] mt-1">
            Unduh rekapitulasi terstruktur (termasuk 5 status hasil akhir TPT, rujukan RS, dan
            penolakan per jejaring) dalam format UTF-8 CSV yang kompatibel dengan Excel.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#F0FDFA] border border-[#99F6E4] p-5 rounded-2xl flex flex-col justify-between gap-4">
            <div>
              <h4 className="font-bold text-[#0F172A] text-base">
                1. Laporan Kasus Indeks &amp; Penolakan
              </h4>
              <p className="text-xs text-[#475569] mt-1">
                Data pasien TB aktif, hasil GeneXpert, sumber jejaring, cakupan, serta status
                penolakan dan klaster sekolah. ({patients.length} baris)
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportPatients}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh CSV Kasus Indeks
            </button>
          </div>

          <div className="bg-[#ECFDF5] border border-[#A7F3D0] p-5 rounded-2xl flex flex-col justify-between gap-4">
            <div>
              <h4 className="font-bold text-[#0F172A] text-base">
                2. Detail Kontak, RS &amp; 5 Status TPT
              </h4>
              <p className="text-xs text-[#475569] mt-1">
                Daftar seluruh kontak erat serumah, status diagnostik Hard-Stop, rujukan RSUD,
                regimen, serta 5 status akhir TPT Kemenkes.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportContacts}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh CSV Kontak TPT
            </button>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-2xl flex flex-col justify-between gap-4">
            <div>
              <h4 className="font-bold text-[#0F172A] text-base">
                3. Rekap Intervensi Kader &amp; Jejaring
              </h4>
              <p className="text-xs text-[#475569] mt-1">
                Log komunikasi WhatsApp lintas RW 01–06 &amp; PIC Jejaring beserta progres
                kunjungan lapangan. ({outreachLogs.length} baris)
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportLogs}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh CSV Intervensi
            </button>
          </div>
        </div>
      </div>

      {/* Ringkasan Capaian 5 Jejaring & Penolakan */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
        <h3 className="text-base font-bold text-[#0F172A] mb-3 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#0F766E]" />
          Rekapitulasi Kontribusi &amp; Penolakan 5 Sumber Jejaring Puskesmas Kecamatan Ciracas
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]">
                <th className="py-3 px-4 font-bold">Sumber Jejaring</th>
                <th className="py-3 px-4 font-bold text-center">Kasus Indeks</th>
                <th className="py-3 px-4 font-bold text-center">Sasaran TPT</th>
                <th className="py-3 px-4 font-bold text-center">Sudah TPT</th>
                <th className="py-3 px-4 font-bold text-center">Belum TPT</th>
                <th className="py-3 px-4 font-bold text-center">Menolak TPT</th>
                <th className="py-3 px-4 font-bold text-right">Cakupan TPT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {analytics.jejaringStats.map((j) => {
                const refusalRow = analytics.refusalByJejaring.find(
                  (r) => r.sumber === j.sumber
                );
                return (
                  <tr key={j.sumber} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">{j.sumber}</td>
                    <td className="py-3 px-4 text-center">{j.kasusIndeks}</td>
                    <td className="py-3 px-4 text-center">{j.totalSasaran}</td>
                    <td className="py-3 px-4 text-center font-bold text-[#059669]">
                      {j.sudahTPT}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#DC2626]">
                      {j.belumTPT}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {refusalRow && refusalRow.kasusMenolak > 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706]">
                          {refusalRow.kasusMenolak} ({refusalRow.persentaseMenolak}%)
                        </span>
                      ) : (
                        <span className="text-xs text-[#475569]">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          j.cakupanPct >= 60
                            ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669]'
                            : 'bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]'
                        }`}
                      >
                        {j.cakupanPct}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Demo Data */}
      <div className="bg-[#FEF2F2] border border-[#FECACA] p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h3 className="text-base font-bold text-[#DC2626] flex items-center gap-2">
            <RotateCcw className="w-5 h-5" />
            Reset Data Simulasi &amp; Pembersihan Cache Browser
          </h3>
          <p className="text-xs text-[#475569] mt-1">
            Kembalikan seluruh data pasien, rujukan RS, klaster sekolah, dan 5 status TPT ke
            kondisi awal demonstrasi SI-PITA Ciracas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="px-5 py-2.5 rounded-xl border border-[#DC2626] bg-[#FFFFFF] text-[#DC2626] hover:bg-[#DC2626] hover:text-[#FFFFFF] text-xs font-bold transition-colors shrink-0 cursor-pointer"
        >
          Reset Data Demo ke Awal
        </button>
      </div>

      <ResetConfirmModal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={() => {
          resetDemoData();
          setShowResetModal(false);
        }}
      />
    </div>
  );
}
