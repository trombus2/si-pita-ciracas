'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { SIDE_EFFECTS_MILD, SIDE_EFFECTS_SEVERE } from '@/data/mockData';
import type { SideEffectModalTarget } from '@/types/tpt';
import { useTpt } from '@/context/TptContext';

interface SideEffectModalProps {
  target: SideEffectModalTarget;
  initialMild: string[];
  initialSevere: string[];
  initialNotes: string;
  onClose: () => void;
  variant?: 'nakes' | 'kader';
}

export function SideEffectModal({
  target,
  initialMild,
  initialSevere,
  initialNotes,
  onClose,
  variant = 'nakes',
}: SideEffectModalProps) {
  const { saveSideEffectReport } = useTpt();
  const [mild, setMild] = useState<string[]>(initialMild);
  const [severe, setSevere] = useState<string[]>(initialSevere);
  const [notes, setNotes] = useState<string>(initialNotes);

  const isKader = variant === 'kader';

  const toggleItem = (type: 'mild' | 'severe', item: string) => {
    if (type === 'mild') {
      setMild((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
    } else {
      setSevere((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
    }
  };

  const handleSubmit = () => {
    saveSideEffectReport(target, { mild, severe, notes });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/65 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between gap-3">
          <div>
            <h3 className={`font-bold ${isKader ? 'text-xl' : 'text-lg'}`}>
              Lapor Keluhan / Efek Samping Obat
            </h3>
            <p className={`${isKader ? 'text-base' : 'text-xs'} text-[#ECFDF5]`}>
              Pasien / Kontak: {target.memberName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal efek samping"
            className="p-2 text-[#ECFDF5] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className={isKader ? 'w-6 h-6' : 'w-5 h-5'} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* 1. Efek Samping Ringan */}
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-4 space-y-2.5">
            <p className={`${isKader ? 'text-lg' : 'text-sm'} font-bold text-[#059669]`}>
              1. Keluhan Ringan (Umum terjadi — Obat tetap dilanjutkan):
            </p>
            {SIDE_EFFECTS_MILD.map((item) => {
              const checked = mild.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem('mild', item)}
                  className={`w-full ${
                    isKader ? 'min-h-[52px] text-base px-4 py-3' : 'min-h-[44px] text-xs px-3.5 py-2.5'
                  } text-left rounded-xl font-semibold border flex items-center gap-3 cursor-pointer ${
                    checked
                      ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                      : 'bg-[#FFFFFF] text-[#0F172A] border-[#E2E8F0]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      checked
                        ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#0F766E]'
                        : 'border-[#475569]'
                    }`}
                  >
                    {checked && <Check className="w-4 h-4" />}
                  </span>
                  <span>{item}</span>
                </button>
              );
            })}
            {mild.length > 0 && (
              <div
                className={`p-3.5 rounded-xl bg-[#FFFFFF] border border-[#A7F3D0] ${
                  isKader ? 'text-base' : 'text-xs'
                } font-bold text-[#059669]`}
              >
                ✓ Panduan Edukasi: Keluhan ini ringan dan normal saat minum obat TPT. Sampaikan ke
                keluarga agar tidak panik dan tetap melanjutkan minum obat sesuai jadwal.
              </div>
            )}
          </div>

          {/* 2. Tanda Bahaya / Berat */}
          <div className="bg-[#FEF2F2] rounded-2xl p-4 border border-[#FECACA] space-y-2.5">
            <p className={`${isKader ? 'text-lg' : 'text-sm'} font-bold text-[#DC2626]`}>
              2. TANDA BAHAYA / Keluhan Berat (Wajib periksa ke Puskesmas / Rujuk RS):
            </p>
            {SIDE_EFFECTS_SEVERE.map((item) => {
              const checked = severe.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem('severe', item)}
                  className={`w-full ${
                    isKader ? 'min-h-[52px] text-base px-4 py-3' : 'min-h-[44px] text-xs px-3.5 py-2.5'
                  } text-left rounded-xl font-semibold border flex items-center gap-3 cursor-pointer ${
                    checked
                      ? 'bg-[#DC2626] text-[#FFFFFF] border-[#DC2626]'
                      : 'bg-[#FFFFFF] text-[#0F172A] border-[#FECACA]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      checked
                        ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#DC2626]'
                        : 'border-[#DC2626]'
                    }`}
                  >
                    {checked && <Check className="w-4 h-4" />}
                  </span>
                  <span>{item}</span>
                </button>
              );
            })}
            {severe.length > 0 && (
              <div
                className={`p-4 rounded-xl bg-[#DC2626] text-[#FFFFFF] ${
                  isKader ? 'text-base' : 'text-xs'
                } font-bold`}
              >
                ⚠️ PERINGATAN PENTING: Minta pasien MENGHENTIKAN obat TPT sementara dan SEGERA datang
                ke Puskesmas Kecamatan Ciracas untuk evaluasi dokter (atau rujuk RS bila perlu)!
              </div>
            )}
          </div>

          <div>
            <label
              className={`block ${
                isKader ? 'text-base' : 'text-xs'
              } font-bold text-[#0F172A] mb-1.5`}
            >
              Catatan Tambahan (Opsional):
            </label>
            <textarea
              rows={2}
              placeholder="Contoh: Keluhan muncul sejak kemarin sore..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`w-full p-3.5 ${
                isKader ? 'text-lg' : 'text-sm'
              } bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F766E]`}
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className={`${
              isKader
                ? 'min-h-[52px] px-6 py-3 text-lg font-bold'
                : 'px-5 py-2.5 text-xs font-semibold'
            } rounded-full border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer`}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className={`${
              isKader
                ? 'flex-1 min-h-[54px] px-6 py-3 text-lg font-bold'
                : 'px-6 py-2.5 text-xs font-semibold'
            } bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] rounded-full cursor-pointer`}
          >
            {isKader ? 'Simpan & Kirim Laporan ke Puskesmas' : 'Simpan Laporan Keluhan'}
          </button>
        </div>
      </div>
    </div>
  );
}
