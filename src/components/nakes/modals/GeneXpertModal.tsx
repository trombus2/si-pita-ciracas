'use client';

import React, { useState } from 'react';
import { Baby, Building2, FlaskConical, GraduationCap, Scale, X } from 'lucide-react';
import {
  JEJARING_CONTACTS,
  JEJARING_OPTIONS,
  RW_LIST,
} from '@/data/mockData';
import type {
  BcgStatus,
  Gender,
  GeneXpertResult,
  JenjangPendidikan,
  NewGeneXpertForm,
  RwCode,
  SumberJejaring,
  TipeKasusTbAnak,
} from '@/types/tpt';
import { getPediatricWeightBand } from '@/utils/tptEngine';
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
  weightKg: '',
  posyanduId: 'JC-POS-01',
  namaPosyandu: '',
  statusBcg: 'sudah',
  sekolahId: 'JC-UKS-01',
  namaSekolah: '',
  jenjangPendidikan: 'SD/MI',
  kelas: '',
  tipeKasusTbAnak: 'tb_paru_bakteriologis',
};

const POSYANDU_LIST = JEJARING_CONTACTS.filter((c) => c.sumberJejaring === 'Posyandu');
const SEKOLAH_LIST = JEJARING_CONTACTS.filter((c) => c.sumberJejaring === 'Sekolah / UKS');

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
    if (
      !form.name.trim() ||
      !form.address.trim() ||
      form.age === '' ||
      Number.isNaN(ageNum) ||
      ageNum < 0 ||
      ageNum > 120
    ) {
      showToast('Mohon lengkapi nama pasien, usia yang valid (0–120), dan alamat rumah.', 'warning');
      return;
    }
    const created = createGeneXpertPatient(form);
    if (created) {
      setForm(DEFAULT_FORM);
      onClose();
      openPatientDetail(created.id);
    }
  };

  const ageNum = form.age !== '' ? Number(form.age) : null;
  const isBalita = ageNum !== null && !Number.isNaN(ageNum) && ageNum >= 0 && ageNum < 5;
  const isSchoolAge = ageNum !== null && !Number.isNaN(ageNum) && ageNum >= 5 && ageNum <= 18;
  const isPaudOption = ageNum === 4;
  const parsedWeight = form.weightKg ? Number(form.weightKg) : NaN;
  const weightBand =
    !Number.isNaN(parsedWeight) && parsedWeight > 0 ? getPediatricWeightBand(parsedWeight) : null;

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
                  min={0}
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

            {/* BLOK KONDISIONAL BALITA (< 5 TAHUN) */}
            {isBalita && (
              <div className="sm:col-span-2 bg-[#ECFDF5] border-2 border-[#6EE7B7] rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#059669] flex items-center gap-1.5 uppercase tracking-wider">
                  <Baby className="w-4 h-4" />
                  Data Balita &amp; Posyandu (Usia &lt; 5 Tahun)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#0F172A] mb-1">
                      Terdaftar di Posyandu Mana
                    </label>
                    <select
                      aria-label="Pilih Posyandu Balita"
                      value={form.posyanduId || 'JC-POS-01'}
                      onChange={(e) => setForm({ ...form, posyanduId: e.target.value })}
                      className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#A7F3D0] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
                    >
                      {POSYANDU_LIST.map((pos) => (
                        <option key={pos.id} value={pos.id}>
                          {pos.namaUnit} ({pos.wilayahRw})
                        </option>
                      ))}
                      <option value="MANUAL">Luar Ciracas / Posyandu Lainnya (Ketik Manual)</option>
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
                      placeholder="Contoh: 8.5"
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
              <div className="sm:col-span-2 bg-[#FFFBEB] border-2 border-[#FCD34D] rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#B45309] flex items-center gap-1.5 uppercase tracking-wider">
                  <GraduationCap className="w-4 h-4" />
                  Data Pendidikan / Sekolah &amp; Stratifikasi Klaster (Usia 5–18 Tahun)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#0F172A] mb-1">
                      Bersekolah di Mana
                    </label>
                    <select
                      aria-label="Pilih Sekolah Pasien"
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
                      className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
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
                      placeholder="Contoh: Kelas 8A"
                      value={form.kelas || ''}
                      onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                      className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs text-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1">
                      Tipe Kasus TB Anak/Remaja
                    </label>
                    <select
                      aria-label="Tipe Kasus TB Anak"
                      value={form.tipeKasusTbAnak || 'tb_paru_bakteriologis'}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tipeKasusTbAnak: e.target.value as TipeKasusTbAnak,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-semibold text-[#0F172A] cursor-pointer"
                    >
                      <option value="tb_paru_bakteriologis">
                        TB Paru Bakteriologis (TCM/BTA +)
                      </option>
                      <option value="tb_paru_klinis">TB Paru Klinis (Pausibasiler)</option>
                      <option value="tb_ekstraparu">TB Ekstraparu (Non-Menular)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1">
                      Berat Badan Saat Ini (kg)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={150}
                      step="0.5"
                      placeholder="Contoh: 42"
                      value={form.weightKg || ''}
                      onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                      className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#FDE68A] rounded-xl text-xs font-bold text-[#0F172A]"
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
