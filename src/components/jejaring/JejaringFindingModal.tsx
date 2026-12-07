'use client';

import React, { useState } from 'react';
import { AlertCircle, Building2, Lock, X } from 'lucide-react';
import { PUSKESMAS_NAME, RW_LIST } from '@/data/mockData';
import type { GeneXpertResult, NewJejaringFindingForm, RwCode } from '@/types/tpt';
import { useTpt } from '@/context/TptContext';

interface JejaringFindingModalProps {
  open: boolean;
  mode: 'posyandu' | 'sekolah';
  onClose: () => void;
}

export function JejaringFindingModal({ open, mode, onClose }: JejaringFindingModalProps) {
  const { currentUser, createJejaringFinding } = useTpt();
  const isPosyandu = mode === 'posyandu';

  const [form, setForm] = useState<NewJejaringFindingForm>({
    indexName: '',
    indexAge: '',
    indexGender: 'L',
    rw: currentUser?.rw || (isPosyandu ? 'RW 02' : 'RW 03'),
    address: '',
    geneXpertResult: 'MTB Detected - Rifampisin Sensitif',
    contactName: '',
    contactAge: '',
    contactRelation: 'Anak',
    notes: '',
  });
  const [errorMsg, setErrorMsg] = useState('');

  if (!open || !currentUser) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idxAge = Number(form.indexAge);
    const cntAge = Number(form.contactAge);
    if (
      !form.indexName.trim() ||
      form.indexAge === '' ||
      Number.isNaN(idxAge) ||
      idxAge < 0 ||
      idxAge > 120
    ) {
      setErrorMsg('Nama dan usia pasien TB serumah wajib diisi (0–120 tahun).');
      return;
    }
    if (
      !form.contactName.trim() ||
      form.contactAge === '' ||
      Number.isNaN(cntAge) ||
      cntAge < 0 ||
      cntAge > 120
    ) {
      setErrorMsg(
        isPosyandu
          ? 'Nama dan usia balita / kontak serumah wajib diisi (0–120 tahun).'
          : 'Nama dan usia siswa / kontak serumah wajib diisi (0–120 tahun).'
      );
      return;
    }
    const created = createJejaringFinding(form);
    if (created) {
      setForm({
        indexName: '',
        indexAge: '',
        indexGender: 'L',
        rw: currentUser.rw || (isPosyandu ? 'RW 02' : 'RW 03'),
        address: '',
        geneXpertResult: 'MTB Detected - Rifampisin Sensitif',
        contactName: '',
        contactAge: '',
        contactRelation: 'Anak',
        notes: '',
      });
      setErrorMsg('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/65 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-lg">
              Lapor Temuan Kontak / Skrining Baru ke {PUSKESMAS_NAME}
            </h3>
            <p className="text-xs text-[#CCFBF1]">
              Langsung tersinkron ke Dashboard Nakes SI-PITA CIRACAS &amp; memicu penjadwalan TPT
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form temuan baru"
            className="text-[#CCFBF1] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {/* Sumber Jejaring & PIC Terkunci Otomatis */}
          <div className="bg-[#F0FDFA] rounded-xl p-3.5 border border-[#99F6E4] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0F766E]">
              <Building2 className="w-4 h-4 shrink-0" />
              <span>
                Jejaring: {currentUser.sumberJejaring} ({currentUser.namaUnit})
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#99F6E4] text-[#0F172A] font-bold">
              <Lock className="w-3 h-3" />
              PIC Terkunci: {currentUser.name}
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#DC2626] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Bagian 1: Data Pasien Indeks / Sumber Penularan Serumah */}
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              1. Data Kasus Indeks TB Serumah (Sumber Kontak)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Nama Pasien TB Serumah (Orang Tua / Wali / Serumah) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Tn. Hendra Wijaya"
                  value={form.indexName}
                  onChange={(e) => setForm({ ...form, indexName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Usia Pasien TB (Thn) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="120"
                  placeholder="Contoh: 38"
                  value={form.indexAge}
                  onChange={(e) => setForm({ ...form, indexAge: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Wilayah RW *
                </label>
                <select
                  value={form.rw}
                  onChange={(e) => setForm({ ...form, rw: e.target.value as RwCode })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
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
                  Alamat Rumah Keluarga
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Jl. Melati No. 12, RT 03 Ciracas"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Status TB Pasien Indeks
                </label>
                <select
                  value={form.geneXpertResult}
                  onChange={(e) =>
                    setForm({ ...form, geneXpertResult: e.target.value as GeneXpertResult })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                >
                  <option value="MTB Detected - Rifampisin Sensitif">
                    TB Terkonfirmasi (Sensitif Obat)
                  </option>
                  <option value="MTB Detected - Rifampisin Resisten">
                    TB Resisten Rifampisin (TB RO)
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Bagian 2: Data Anak / Siswa Sasaran Skrining TPT */}
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              2. Data {isPosyandu ? 'Balita / Anak' : 'Siswa / Remaja'} yang Dilaporkan
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Nama Lengkap {isPosyandu ? 'Balita / Kontak' : 'Siswa / Kontak'} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={isPosyandu ? 'Contoh: An. Arkananta' : 'Contoh: An. Bagas Pratama'}
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Usia (Tahun) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="120"
                  placeholder={isPosyandu ? 'Contoh: 3' : 'Contoh: 14'}
                  value={form.contactAge}
                  onChange={(e) => setForm({ ...form, contactAge: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Hubungan dengan Pasien TB
                </label>
                <select
                  value={form.contactRelation}
                  onChange={(e) => setForm({ ...form, contactRelation: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
                >
                  <option value="Anak">Anak</option>
                  <option value="Cucu">Cucu</option>
                  <option value="Adik">Adik</option>
                  <option value="Keponakan">Keponakan</option>
                  <option value="Saudara">Saudara</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Catatan Skrining / Keluhan Awal (Opsional)
            </label>
            <textarea
              rows={2}
              placeholder={
                isPosyandu
                  ? 'Contoh: Ditemukan saat posyandu balita, BB sulit naik, perlu skrining TPT di Puskesmas.'
                  : 'Contoh: Siswa kelas 8B, orang tua sedang menjalani pengobatan TB atau siswa bergejala batuk.'
              }
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-[#CBD5E1] text-[#0F172A] text-xs font-semibold rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold rounded-xl cursor-pointer"
            >
              Kirim Temuan ke Puskesmas
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
