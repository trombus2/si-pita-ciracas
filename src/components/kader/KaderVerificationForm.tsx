'use client';

import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { FIELD_HEALTH_CONDITIONS } from '@/data/mockData';
import type {
  DraftKaderFamilyMember,
  FieldHealthConditionId,
  IndexPatient,
} from '@/types/tpt';
import { evaluateTptEligibility } from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';

interface KaderVerificationFormProps {
  patient: IndexPatient;
  onClose: () => void;
}

export function KaderVerificationForm({ patient, onClose }: KaderVerificationFormProps) {
  const { saveKaderVerification, showToast } = useTpt();

  const [draftFamilyMembers, setDraftFamilyMembers] = useState<DraftKaderFamilyMember[]>(() =>
    (patient.familyMembers || []).map((m) => ({
      ...m,
      livedTogetherLast3Months: Boolean(m.livedTogetherLast3Months),
      healthConditions:
        m.healthConditions && m.healthConditions.length > 0 ? [...m.healthConditions] : ['Sehat'],
    }))
  );

  const [kaderNewMember, setKaderNewMember] = useState({
    name: '',
    age: '',
    relation: 'Anak',
  });

  const toggleDraftCondition = (memberId: string, conditionId: FieldHealthConditionId) => {
    setDraftFamilyMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        let next = [...(m.healthConditions || [])];
        if (conditionId === 'Sehat') {
          next = ['Sehat'];
        } else {
          next = next.filter((c) => c !== 'Sehat');
          if (next.includes(conditionId)) {
            next = next.filter((c) => c !== conditionId);
          } else {
            next.push(conditionId);
          }
          if (next.length === 0) next = ['Sehat'];
        }
        return { ...m, healthConditions: next };
      })
    );
  };

  const handleAddDraftMember = () => {
    const ageNum = Number(kaderNewMember.age);
    if (
      !kaderNewMember.name.trim() ||
      kaderNewMember.age === '' ||
      Number.isNaN(ageNum) ||
      ageNum < 0 ||
      ageNum > 120
    ) {
      showToast('Isi nama dan umur anggota keluarga (0–120 tahun) terlebih dahulu.', 'error');
      return;
    }

    const added: DraftKaderFamilyMember = {
      id: `FM-KADER-${Date.now()}`,
      name: kaderNewMember.name.trim(),
      age: ageNum,
      relation: kaderNewMember.relation,
      livesTogether: true,
      livedTogetherLast3Months: false,
      riskFactor: 'Tidak Ada',
      healthConditions: ['Sehat'],
      arrivedAtPuskesmas: false,
      symptoms: { cough2Weeks: false, fever: false, weightLoss: false, nightSweats: false },
      excludedActiveTB: false,
      tptGiven: false,
      tptRegimen: ageNum < 2 ? '3HR' : '3HP',
      tptStartDate: '',
      tptProgress: 'started',
      tptMonth1Date: '',
      sideEffects: { mild: [], severe: [], reportedAt: '', reportedBy: '', notes: '' },
    };

    setDraftFamilyMembers((prev) => [...prev, added]);
    setKaderNewMember({ name: '', age: '', relation: 'Anak' });
    showToast(`${added.name} ditambahkan ke daftar rumah.`, 'success');
  };

  const handleSave = () => {
    if (draftFamilyMembers.length === 0) {
      showToast(
        'Tambahkan minimal 1 anggota keluarga serumah sebelum menyimpan verifikasi.',
        'warning'
      );
      return;
    }
    saveKaderVerification(patient.id, draftFamilyMembers);
    onClose();
  };

  return (
    <div className="bg-[#F0FDFA] rounded-2xl p-4 sm:p-6 space-y-5 border-2 border-[#0F766E]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          Verifikasi Data di Rumah
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 border-[#CBD5E1] bg-[#FFFFFF] text-base font-bold text-[#0F172A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
      </div>

      <p className="text-lg text-[#0F172A] leading-relaxed">
        Periksa satu per satu anggota keluarga yang benar-benar tinggal serumah, betulkan umurnya
        jika salah, lalu pilih kondisi kesehatannya.
      </p>

      {/* Daftar Anggota Keluarga yang Sedang Diverifikasi */}
      <div className="space-y-4">
        {draftFamilyMembers.map((dm, mIdx) => {
          const conds = dm.healthConditions || ['Sehat'];
          const draftPreview = evaluateTptEligibility({
            age: Number(dm.age) || 0,
            livesTogether: dm.livesTogether,
            livedTogetherLast3Months: dm.livedTogetherLast3Months,
            healthConditions: conds,
            riskFactor: conds.includes('HIV')
              ? 'ODHIV'
              : conds.includes('Sakit Gula (DM)') || conds.includes('Cuci Darah')
              ? 'Imunokompromais'
              : 'Tidak Ada',
          });

          return (
            <div
              key={dm.id}
              className="bg-[#FFFFFF] rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xl font-bold text-[#0F172A] break-words">
                  {mIdx + 1}. {dm.name} ({dm.relation})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setDraftFamilyMembers((prev) =>
                      prev.map((item) =>
                        item.id === dm.id
                          ? {
                              ...item,
                              livesTogether: !item.livesTogether,
                              livedTogetherLast3Months: !item.livesTogether
                                ? false
                                : Boolean(item.livedTogetherLast3Months),
                            }
                          : item
                      )
                    )
                  }
                  className={`min-h-[52px] px-4 py-2.5 rounded-full text-base font-bold border-2 cursor-pointer text-center ${
                    dm.livesTogether
                      ? 'bg-[#ECFDF5] border-[#059669] text-[#059669]'
                      : 'bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]'
                  }`}
                >
                  {dm.livesTogether
                    ? '✓ Tinggal Serumah'
                    : '✕ Sudah Tidak Tinggal Serumah'}
                </button>
              </div>

              {/* Opsi Lanjutan jika Sudah Tidak Tinggal Serumah */}
              {!dm.livesTogether && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 space-y-3">
                  <p className="text-lg font-bold text-[#0F172A]">
                    Apakah masih sering tinggal/tidur serumah dalam 3 bulan terakhir?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftFamilyMembers((prev) =>
                          prev.map((item) =>
                            item.id === dm.id
                              ? { ...item, livedTogetherLast3Months: true }
                              : item
                          )
                        )
                      }
                      className={`min-h-[52px] px-4 py-2.5 rounded-full text-base font-bold border-2 cursor-pointer ${
                        dm.livedTogetherLast3Months
                          ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                          : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                      }`}
                    >
                      Ya (Baru Pindah &lt; 3 Bulan)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftFamilyMembers((prev) =>
                          prev.map((item) =>
                            item.id === dm.id
                              ? { ...item, livedTogetherLast3Months: false }
                              : item
                          )
                        )
                      }
                      className={`min-h-[52px] px-4 py-2.5 rounded-full text-base font-bold border-2 cursor-pointer ${
                        !dm.livedTogetherLast3Months
                          ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                          : 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                      }`}
                    >
                      Tidak (Sudah Pindah &gt; 3 Bulan)
                    </button>
                  </div>
                </div>
              )}

              {/* Ubah Usia */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-base font-bold text-[#0F172A] mb-1">
                    Umur Saat Ini (Tahun)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={dm.age}
                    onChange={(e) =>
                      setDraftFamilyMembers((prev) =>
                        prev.map((item) =>
                          item.id === dm.id ? { ...item, age: e.target.value } : item
                        )
                      )
                    }
                    className="w-full min-h-[52px] px-4 text-lg font-bold border border-[#CBD5E1] rounded-xl bg-[#FFFFFF] text-[#0F172A]"
                  />
                </div>
              </div>

              {/* Checklist Kondisi Kesehatan / Komorbid / Kontraindikasi */}
              <div>
                <p className="text-base font-bold text-[#0F172A] mb-2">
                  Pilih Kondisi Kesehatan (Boleh Pilih Lebih dari Satu):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FIELD_HEALTH_CONDITIONS.map((cond) => {
                    const checked = (dm.healthConditions || []).includes(cond.id);
                    return (
                      <button
                        key={cond.id}
                        type="button"
                        onClick={() => toggleDraftCondition(dm.id, cond.id)}
                        className={`min-h-[52px] text-left px-4 py-3 rounded-xl text-base font-semibold border-2 flex items-center gap-2.5 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#0F766E] text-[#FFFFFF] border-[#0F766E]'
                            : 'bg-[#FFFFFF] text-[#0F172A] border-[#E2E8F0] hover:border-[#0F766E]'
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
                        <span className="break-words">{cond.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pratinjau Otomatis Status TPT */}
              <div
                className={`p-3.5 rounded-xl text-base font-bold border ${
                  draftPreview.eligible
                    ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                    : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                }`}
              >
                Hasil Evaluasi Otomatis:{' '}
                {draftPreview.eligible
                  ? `Sasaran TPT — ${draftPreview.label}`
                  : 'Dikecualikan / Bukan Sasaran TPT (Tidak dihitung sebagai target Puskesmas)'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tambah Anggota Keluarga Baru yang Belum Tercatat di KK */}
      <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 space-y-3">
        <p className="text-lg font-bold text-[#0F172A]">
          + Ada Anggota Serumah Lain yang Belum Tercatat?
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Nama lengkap"
            value={kaderNewMember.name}
            onChange={(e) => setKaderNewMember({ ...kaderNewMember, name: e.target.value })}
            className="min-h-[52px] px-4 text-lg bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
          />
          <input
            type="number"
            min="0"
            max="120"
            placeholder="Umur (Thn)"
            value={kaderNewMember.age}
            onChange={(e) => setKaderNewMember({ ...kaderNewMember, age: e.target.value })}
            className="min-h-[52px] px-4 text-lg bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
          />
          <select
            aria-label="Hubungan keluarga anggota baru"
            value={kaderNewMember.relation}
            onChange={(e) => setKaderNewMember({ ...kaderNewMember, relation: e.target.value })}
            className="min-h-[52px] px-4 text-lg bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A]"
          >
            <option value="Anak">Anak</option>
            <option value="Istri">Istri</option>
            <option value="Suami">Suami</option>
            <option value="Orang Tua">Orang Tua</option>
            <option value="Cucu">Cucu</option>
            <option value="Saudara">Saudara</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleAddDraftMember}
          className="w-full min-h-[52px] rounded-full border-2 border-[#0F766E] bg-[#FFFFFF] hover:bg-[#F0FDFA] text-[#0F766E] text-lg font-bold px-6 py-2.5 cursor-pointer"
        >
          + Tambahkan ke Daftar Keluarga
        </button>
      </div>

      {/* Tombol Simpan Hasil Verifikasi */}
      <button
        type="button"
        onClick={handleSave}
        className="w-full min-h-[56px] bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-lg sm:text-xl font-bold rounded-full px-6 py-3.5 cursor-pointer"
      >
        Simpan Hasil Verifikasi ke Puskesmas
      </button>
    </div>
  );
}
