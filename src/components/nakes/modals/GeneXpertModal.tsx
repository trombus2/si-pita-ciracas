'use client';

import React, { useState } from 'react';
import { Building2, FlaskConical, X } from 'lucide-react';
import {
  JEJARING_CONTACTS,
  JEJARING_OPTIONS,
  RW_LIST,
} from '@/data/mockData';
import type {
  Gender,
  GeneXpertResult,
  NewGeneXpertForm,
  RwCode,
  SumberJejaring,
} from '@/types/tpt';
import { useTpt } from '@/context/TptContext';

interface GeneXpertModalProps {
  open: boolean;
  onClose: () => void;
}

const DEFAULT_FORM: NewGeneXpertForm = {
  name: '',
  rmNumber: '',
  age: '',
  gender: 'L',
  rw: 'RW 02',
  address: '',
  geneXpertResult: 'MTB Detected - Rifampisin Sensitif',
  sumberJejaring: 'Puskesmas Induk',
  jejaringContactId: 'JC-PKM-01',
};

export function GeneXpertModal({ open, onClose }: GeneXpertModalProps) {
  const { createGeneXpertPatient, openPatientDetail, showToast } = useTpt();
  const [form, setForm] = useState<NewGeneXpertForm>(DEFAULT_FORM);

  if (!open) return null;

  const matchingContacts = JEJARING_CONTACTS.filter(
    (c) => c.sumberJejaring === form.sumberJejaring
  );

  const handleJejaringChange = (nextSumber: SumberJejaring) => {
    const firstMatch = JEJARING_CONTACTS.find((c) => c.sumberJejaring === nextSumber);
    setForm((prev) => ({
      ...prev,
      sumberJejaring: nextSumber,
      jejaringContactId: firstMatch?.id || '',
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ageNum = Number(form.age);
    if (!form.name.trim() || !form.address.trim() || Number.isNaN(ageNum) || ageNum <= 0) {
      showToast('Mohon lengkapi nama pasien, usia yang valid, dan alamat rumah.', 'warning');
      return;
    }
    const created = createGeneXpertPatient(form);
    if (created) {
      setForm(DEFAULT_FORM);
      onClose();
      openPatientDetail(created.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full border border-[#E2E8F0] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="w-5 h-5 text-[#CCFBF1]" />
            <div>
              <h3 className="font-bold text-base">Input Pasien TB Baru (GeneXpert / Jejaring)</h3>
              <p className="text-xs text-[#CCFBF1]">
                Otomatis menerbitkan notifikasi kaskade TPT di Puskesmas Kecamatan Ciracas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal GeneXpert"
            className="text-[#CCFBF1] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Nama Lengkap Pasien Indeks *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Tn. Bambang Hermawan"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Nomor RM (Opsional)
              </label>
              <input
                type="text"
                placeholder="Otomatis jika kosong"
                value={form.rmNumber}
                onChange={(e) => setForm({ ...form, rmNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">Usia (th) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">Sex</label>
                <select
                  aria-label="Jenis kelamin pasien"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                  className="w-full px-2.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] cursor-pointer"
                >
                  <option value="L">L</option>
                  <option value="P">P</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">Wilayah RW *</label>
              <select
                aria-label="Wilayah RW"
                value={form.rw}
                onChange={(e) => setForm({ ...form, rw: e.target.value as RwCode })}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm font-semibold text-[#0F172A] cursor-pointer"
              >
                {RW_LIST.map((rw) => (
                  <option key={rw} value={rw}>
                    {rw}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Hasil Tes Cepat Molekuler (TCM)
              </label>
              <select
                aria-label="Hasil GeneXpert"
                value={form.geneXpertResult}
                onChange={(e) =>
                  setForm({ ...form, geneXpertResult: e.target.value as GeneXpertResult })
                }
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
              >
                <option value="MTB Detected - Rifampisin Sensitif">
                  MTB Detected - Rifampisin Sensitif (TB SO)
                </option>
                <option value="MTB Detected - Rifampisin Resisten">
                  MTB Detected - Rifampisin Resisten (TB RO)
                </option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Sumber Penemuan Jejaring Puskesmas *
              </label>
              <select
                aria-label="Sumber jejaring penemuan"
                value={form.sumberJejaring}
                onChange={(e) => handleJejaringChange(e.target.value as SumberJejaring)}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm font-medium text-[#0F172A] cursor-pointer"
              >
                {JEJARING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 bg-[#F0FDFA] border border-[#99F6E4] p-3.5 rounded-xl">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E] mb-1.5">
                <Building2 className="w-3.5 h-3.5" />
                Unit &amp; PIC Jejaring Penanggung Jawab *
              </label>
              <select
                aria-label="Unit dan PIC jejaring"
                value={form.jejaringContactId}
                onChange={(e) => setForm({ ...form, jejaringContactId: e.target.value })}
                className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#99F6E4] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
              >
                {matchingContacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.namaUnit} — {c.namaPic} ({c.wilayahRw})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Alamat Domisili Lengkap *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Jl. Raya Bogor KM 26, RT 02/RW 02, Ciracas"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              />
            </div>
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
              Simpan &amp; Terbitkan Peringatan TPT
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
