'use client';

import React from 'react';
import { RefreshCw, X } from 'lucide-react';

interface ResetConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({ open, onClose, onConfirm }: ResetConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-[#FFFFFF] flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-[#0F172A]">Reset Data Simulasi?</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog reset"
            className="p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm text-[#0F172A] leading-relaxed">
            Tindakan ini akan mengembalikan seluruh data pasien indeks, anggota keluarga, rujukan
            RS, klaster sekolah, verifikasi Kader RW, dan log tindak lanjut di browser (
            <code>localStorage</code>) kembali ke kondisi awal demo SI-PITA CIRACAS.
          </p>
          <p className="text-xs text-[#475569]">
            Cocok digunakan sebelum memulai ulang sesi uji coba atau pelatihan tim Puskesmas.
          </p>
        </div>

        <div className="p-4 border-t border-[#E2E8F0] flex flex-col-reverse sm:flex-row justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-[#CBD5E1] text-[#0F172A] text-xs font-semibold hover:bg-[#F1F5F9] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="px-6 py-2.5 rounded-full bg-[#DC2626] hover:opacity-95 text-[#FFFFFF] text-xs font-semibold cursor-pointer"
          >
            Ya, Reset Data Simulasi
          </button>
        </div>
      </div>
    </div>
  );
}
