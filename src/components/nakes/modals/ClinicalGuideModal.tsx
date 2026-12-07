'use client';

import React from 'react';
import { BookOpen, Hospital, School, ShieldAlert, X } from 'lucide-react';

interface ClinicalGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function ClinicalGuideModal({ open, onClose }: ClinicalGuideModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#CCFBF1]" />
            <div>
              <h3 className="font-bold text-base">Panduan Klinis Singkat SI-PITA CIRACAS</h3>
              <p className="text-xs text-[#CCFBF1]">
                Mengacu pada Juknis ILTB Kemenkes RI &amp; Pedoman WHO Terbaru
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan klinis"
            className="text-[#CCFBF1] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-4 space-y-1.5">
            <h4 className="font-bold text-[#059669]">
              1. Sasaran Evaluasi Kontak Serumah (Aturan ≤ 3 Bulan)
            </h4>
            <ul className="list-disc pl-5 space-y-1 text-[#0F172A]">
              <li>
                <strong>Prioritas Utama:</strong> Balita (&lt; 5 tahun) kontak serumah.
              </li>
              <li>
                <strong>Prioritas Tinggi:</strong> ODHIV &amp; pasien imunokompromais (DM, dialisis,
                steroid jangka panjang), meskipun tidak tinggal serumah.
              </li>
              <li>
                <strong>Perluasan Sasaran:</strong> Anak/remaja (5–14 tahun) dan dewasa (≥ 15 tahun)
                yang tinggal serumah atau baru pindah &lt; 3 bulan terakhir.
              </li>
              <li>
                Anggota tidak serumah (&gt; 3 bulan) tanpa faktor risiko medis otomatis dikecualikan.
              </li>
            </ul>
          </div>

          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 space-y-1.5">
            <h4 className="font-bold text-[#D97706]">
              2. Hard-Stop Keselamatan (3 Status Evaluasi Diagnostik)
            </h4>
            <p className="text-[#0F172A]">
              Sebelum memulai TPT, wajib skrin 4 gejala utama TB. Bila ada ≥1 gejala, pemberian TPT
              dikunci hingga ditetapkan salah satu dari 3 status hasil pemeriksaan: (1) Menunggu
              TCM/Foto Toraks, (2) Hasil Negatif / TB Aktif Disingkirkan (boleh TPT), atau (3)
              Terkonfirmasi TB Aktif (masuk OAT &amp; dieksklusi dari sasaran TPT).
            </p>
          </div>

          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 space-y-1.5">
            <h4 className="font-bold text-[#DC2626] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              3. Pilihan Regimen (TB SO vs TB RO) &amp; 5 Status Akhir TPT
            </h4>
            <ul className="list-disc pl-5 space-y-1 text-[#0F172A]">
              <li>
                <strong>TB SO:</strong> 3HP (≥ 2 thn, mingguan 3 bln), 3HR (anak/harian 3 bln), atau
                6H (INH harian 6 bln — aman untuk kehamilan/komorbid tertentu).
              </li>
              <li>
                <strong>TB RO:</strong> DILARANG 3HP/3HR/6H. Dikunci otomatis ke{' '}
                <strong>6Lfx (Levofloksasin 6 Bulan)</strong> atau konsultasi Dokter Spesialis Paru.
              </li>
              <li>
                <strong>5 Status Resmi Kemenkes:</strong> Sedang Berjalan (On TPT), Tuntas TPT
                (Completed), Putus Berobat (LTFU), Gagal TPT (TB Aktif → OAT), dan Dihentikan Medis.
              </li>
            </ul>
          </div>

          <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 space-y-1.5">
            <h4 className="font-bold text-[#0F766E] flex items-center gap-1.5">
              <Hospital className="w-4 h-4 shrink-0" />
              4. Rujukan RSUD &amp; Penelusuran Klaster Sekolah
            </h4>
            <p className="text-[#0F172A] flex items-start gap-2">
              <School className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
              <span>
                Kasus sulit/ESO berat dapat dirujuk ke RSUD Ciracas / RSUD Pasar Rebo hingga
                rujuk balik stabil. Bila ada siswa sekolah terkonfirmasi TB aktif, modul Klaster
                Sekolah otomatis aktif untuk melacak teman sekelas, sebangku, guru, dan kontak
                ekstrakurikuler.
              </span>
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-[#E2E8F0] flex justify-end bg-[#F8FAFC]">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-sm font-semibold cursor-pointer"
          >
            Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
}
