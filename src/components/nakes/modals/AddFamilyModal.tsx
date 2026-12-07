'use client';

import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { NewFamilyMemberForm, RiskFactor } from '@/types/tpt';
import { evaluateTptEligibility } from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';

interface AddFamilyModalProps {
  open: boolean;
  patientId: string | null;
  patientName?: string;
  onClose: () => void;
}

const DEFAULT_FORM: NewFamilyMemberForm = {
  name: '',
  age: '',
  relation: 'Anak',
  livesTogether: true,
  livedTogetherLast3Months: false,
  riskFactor: 'Tidak Ada',
};

export function AddFamilyModal({
  open,
  patientId,
  patientName,
  onClose,
}: AddFamilyModalProps) {
  const { addFamilyMember } = useTpt();
  const [form, setForm] = useState<NewFamilyMemberForm>(DEFAULT_FORM);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open || !patientId) return null;

  const previewEval = evaluateTptEligibility({
    age: Number(form.age || 0),
    riskFactor: form.riskFactor,
    healthConditions:
      form.riskFactor === 'ODHIV'
        ? ['HIV']
        : form.riskFactor === 'Imunokompromais'
        ? ['Sakit Gula (DM)']
        : ['Sehat'],
    livesTogether: form.livesTogether,
    livedTogetherLast3Months: form.livesTogether ? false : form.livedTogetherLast3Months,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ageNum = Number(form.age);
    if (!form.name.trim()) {
      setErrorMsg('Nama anggota keluarga wajib diisi.');
      return;
    }
    if (form.age === '' || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
      setErrorMsg('Usia harus antara 0 hingga 120 tahun.');
      return;
    }
    const ok = addFamilyMember(patientId, form);
    if (ok) {
      setForm(DEFAULT_FORM);
      setErrorMsg('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base">Tambah Anggota Keluarga / Kontak</h3>
            {patientName && <p className="text-xs text-[#CCFBF1]">Keluarga {patientName}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal anggota keluarga"
            className="text-[#CCFBF1] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              placeholder="Contoh: An. Balqis"
              value={form.name}
              onChange={(e) => {
                setErrorMsg('');
                setForm({ ...form, name: e.target.value });
              }}
              className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Usia (Tahun) *</label>
              <input
                type="number"
                required
                min={0}
                max={120}
                value={form.age}
                onChange={(e) => {
                  setErrorMsg('');
                  setForm({ ...form, age: e.target.value });
                }}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Hubungan Keluarga
              </label>
              <select
                aria-label="Hubungan keluarga"
                value={form.relation}
                onChange={(e) => setForm({ ...form, relation: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] cursor-pointer"
              >
                <option value="Anak">Anak</option>
                <option value="Istri">Istri</option>
                <option value="Suami">Suami</option>
                <option value="Orang Tua">Orang Tua</option>
                <option value="Saudara">Saudara</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 rounded-xl">
            <label className="flex items-center gap-2.5 text-sm text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.livesTogether}
                onChange={(e) => setForm({ ...form, livesTogether: e.target.checked })}
                className="rounded accent-[#0F766E] w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold">Saat ini tinggal serumah (satu atap)</span>
            </label>

            {!form.livesTogether && (
              <label className="flex items-center gap-2.5 text-xs text-[#0F172A] cursor-pointer pl-1">
                <input
                  type="checkbox"
                  checked={form.livedTogetherLast3Months}
                  onChange={(e) =>
                    setForm({ ...form, livedTogetherLast3Months: e.target.checked })
                  }
                  className="rounded accent-[#0F766E] w-4 h-4 cursor-pointer"
                />
                <span>Pernah tinggal serumah dalam ≤ 3 bulan terakhir</span>
              </label>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Faktor Risiko Medis Tambahan
            </label>
            <select
              aria-label="Faktor risiko medis"
              value={form.riskFactor}
              onChange={(e) => setForm({ ...form, riskFactor: e.target.value as RiskFactor })}
              className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] cursor-pointer"
            >
              <option value="Tidak Ada">Tidak Ada Faktor Risiko Khusus</option>
              <option value="ODHIV">ODHIV (HIV Positif)</option>
              <option value="Diabetes Melitus">Diabetes Melitus (DM)</option>
              <option value="Gizi Buruk">Gizi Buruk</option>
              <option value="Imunokompromais">Imunokompromais Lain (Dialisis / Steroid)</option>
            </select>
          </div>

          {/* Preview Evaluasi Engine */}
          <div
            className={`p-3.5 rounded-xl border text-xs ${
              previewEval.eligible
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]'
                : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
            }`}
          >
            <p className="font-bold">Evaluasi Kelayakan Otomatis: {previewEval.category}</p>
            <p className="mt-0.5 text-[#0F172A]">{previewEval.label}</p>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-[#CBD5E1] text-[#0F172A] text-sm font-semibold hover:bg-[#F8FAFC] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-sm font-semibold cursor-pointer"
            >
              Tambahkan Kontak
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
