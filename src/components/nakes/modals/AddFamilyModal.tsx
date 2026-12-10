'use client';

import React, { useState } from 'react';
import { AlertCircle, Baby, GraduationCap, Scale, X } from 'lucide-react';
import { JEJARING_CONTACTS } from '@/data/mockData';
import type {
  BcgStatus,
  JenjangPendidikan,
  NewFamilyMemberForm,
  RiskFactor,
} from '@/types/tpt';
import { evaluateTptEligibility, getPediatricWeightBand } from '@/utils/tptEngine';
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
  weightKg: '',
  posyanduId: 'JC-POS-01',
  namaPosyandu: '',
  statusBcg: 'sudah',
  sekolahId: 'JC-UKS-01',
  namaSekolah: '',
  jenjangPendidikan: 'SD/MI',
  kelas: '',
};

const POSYANDU_LIST = JEJARING_CONTACTS.filter((c) => c.sumberJejaring === 'Posyandu');
const SEKOLAH_LIST = JEJARING_CONTACTS.filter((c) => c.sumberJejaring === 'Sekolah / UKS');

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

  const ageNumVal = form.age !== '' ? Number(form.age) : null;
  const isBalita = ageNumVal !== null && !Number.isNaN(ageNumVal) && ageNumVal >= 0 && ageNumVal < 5;
  const isSchoolAge =
    ageNumVal !== null && !Number.isNaN(ageNumVal) && ageNumVal >= 5 && ageNumVal <= 18;
  const isPaudOption = ageNumVal === 4;
  const parsedWeight = form.weightKg ? Number(form.weightKg) : NaN;
  const weightBand =
    !Number.isNaN(parsedWeight) && parsedWeight > 0 ? getPediatricWeightBand(parsedWeight) : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full border border-[#E2E8F0] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between shrink-0">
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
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

          {/* BLOK KONDISIONAL BALITA (< 5 TAHUN) */}
          {isBalita && (
            <div className="bg-[#ECFDF5] border-2 border-[#6EE7B7] rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-[#059669] flex items-center gap-1.5 uppercase tracking-wider">
                <Baby className="w-4 h-4" />
                Data Balita &amp; Posyandu (Usia &lt; 5 Tahun)
              </p>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Terdaftar di Posyandu Mana
                </label>
                <select
                  aria-label="Posyandu Balita"
                  value={form.posyanduId || 'JC-POS-01'}
                  onChange={(e) => setForm({ ...form, posyanduId: e.target.value })}
                  className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
                >
                  {POSYANDU_LIST.map((pos) => (
                    <option key={pos.id} value={pos.id}>
                      {pos.namaUnit} ({pos.wilayahRw})
                    </option>
                  ))}
                  <option value="MANUAL">Luar Ciracas / Lainnya (Ketik Manual)</option>
                </select>
                {form.posyanduId === 'MANUAL' && (
                  <input
                    type="text"
                    placeholder="Ketik nama Posyandu..."
                    value={form.namaPosyandu || ''}
                    onChange={(e) => setForm({ ...form, namaPosyandu: e.target.value })}
                    className="mt-2 w-full px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs text-[#0F172A]"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Status Imunisasi BCG
                  </label>
                  <select
                    aria-label="Status Imunisasi BCG"
                    value={form.statusBcg || 'tidak_tahu'}
                    onChange={(e) =>
                      setForm({ ...form, statusBcg: e.target.value as BcgStatus })
                    }
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
                  >
                    <option value="sudah">Sudah BCG</option>
                    <option value="belum">Belum BCG</option>
                    <option value="tidak_tahu">Tidak Tahu</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Berat Badan Saat Ini (kg)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    step="0.1"
                    placeholder="Contoh: 8.2"
                    value={form.weightKg || ''}
                    onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-bold text-[#0F172A]"
                  />
                </div>
              </div>

              {weightBand && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#059669] text-[11px] font-bold text-[#059669]">
                  <Scale className="w-3.5 h-3.5" />
                  Pita Dosis Kemenkes RI: {weightBand}
                </div>
              )}

              {isPaudOption && (
                <div className="pt-2 border-t border-[#A7F3D0] space-y-2">
                  <label className="block text-xs font-bold text-[#0F172A]">
                    PAUD / TK (Opsional — Usia 4 Tahun)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Nama PAUD / TK"
                      value={form.namaSekolah || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sekolahId: 'MANUAL',
                          jenjangPendidikan: 'PAUD/TK',
                          namaSekolah: e.target.value,
                        })
                      }
                      className="px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs text-[#0F172A]"
                    />
                    <input
                      type="text"
                      placeholder="Kelas (mis. TK A)"
                      value={form.kelas || ''}
                      onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                      className="px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs text-[#0F172A]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BLOK KONDISIONAL PENDIDIKAN / SEKOLAH (5–18 TAHUN) */}
          {isSchoolAge && (
            <div className="bg-[#FFFBEB] border-2 border-[#FCD34D] rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-[#B45309] flex items-center gap-1.5 uppercase tracking-wider">
                <GraduationCap className="w-4 h-4" />
                Data Pendidikan / Sekolah (Usia 5–18 Tahun)
              </p>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Bersekolah di Mana
                </label>
                <select
                  aria-label="Sekolah Anggota Keluarga"
                  value={form.sekolahId || 'JC-UKS-01'}
                  onChange={(e) => setForm({ ...form, sekolahId: e.target.value })}
                  className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
                >
                  {SEKOLAH_LIST.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.namaUnit} ({sch.wilayahRw})
                    </option>
                  ))}
                  <option value="MANUAL">Luar Ciracas / Sekolah Lainnya (Ketik Manual)</option>
                </select>
                {form.sekolahId === 'MANUAL' && (
                  <input
                    type="text"
                    placeholder="Ketik nama sekolah..."
                    value={form.namaSekolah || ''}
                    onChange={(e) => setForm({ ...form, namaSekolah: e.target.value })}
                    className="mt-2 w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs text-[#0F172A]"
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">Jenjang</label>
                  <select
                    aria-label="Jenjang Pendidikan"
                    value={form.jenjangPendidikan || 'SD/MI'}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        jenjangPendidikan: e.target.value as JenjangPendidikan,
                      })
                    }
                    className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
                  >
                    <option value="PAUD/TK">PAUD/TK</option>
                    <option value="SD/MI">SD/MI</option>
                    <option value="SMP/MTs">SMP/MTs</option>
                    <option value="SMA/SMK/MA">SMA/SMK/MA</option>
                    <option value="Pesantren/Lainnya">Pesantren/Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">Kelas</label>
                  <input
                    type="text"
                    placeholder="Kelas 4B"
                    value={form.kelas || ''}
                    onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                    className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs text-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">BB (kg)</label>
                  <input
                    type="number"
                    min={5}
                    max={150}
                    step="0.5"
                    placeholder="28"
                    value={form.weightKg || ''}
                    onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                    className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-bold text-[#0F172A]"
                  />
                </div>
              </div>

              {weightBand && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#D97706] text-[11px] font-bold text-[#B45309]">
                  <Scale className="w-3.5 h-3.5" />
                  Pita Dosis Kemenkes RI: {weightBand}
                </div>
              )}
            </div>
          )}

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
