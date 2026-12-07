'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Filter,
  MessageSquare,
  Phone,
  Users,
} from 'lucide-react';
import { JEJARING_CONTACTS, KADER_DIRECTORY, RW_LIST } from '@/data/mockData';
import type { IndexPatient, JejaringContact, OutreachLogStatus, RwCode } from '@/types/tpt';
import { useTpt } from '@/context/TptContext';
import { evaluatePatientTPTStatus, getJejaringBadgeClass } from '@/utils/tptEngine';

interface InterventionsViewProps {
  onOpenWhatsApp: (
    patient: IndexPatient,
    channel: 'kader' | 'jejaring',
    jejaringContact?: JejaringContact
  ) => void;
}

export function InterventionsView({ onOpenWhatsApp }: InterventionsViewProps) {
  const {
    patients,
    outreachLogs,
    interventionRwFilter,
    setInterventionRwFilter,
    interventionSubTab,
    setInterventionSubTab,
    canGoBackNakes,
    goBackNakes,
    updateOutreachLogStatus,
    openPatientDetail,
    showToast,
  } = useTpt();

  const warningPatients = patients.filter((p) => {
    const st = evaluatePatientTPTStatus(p);
    const matchRw = interventionRwFilter === 'ALL' || p.rw === interventionRwFilter;
    return st.warningActive && matchRw;
  });

  const handleDirectWhatsApp = (phone: string, nama: string, text: string) => {
    if (typeof window !== 'undefined') {
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }
    showToast(`Membuka WhatsApp Web untuk ${nama}...`, 'success');
  };

  return (
    <div className="space-y-6">
      {canGoBackNakes && (
        <div className="flex items-center">
          <button
            type="button"
            onClick={goBackNakes}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#0F766E] hover:text-[#0F766E] text-sm font-bold text-[#0F172A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        </div>
      )}

      {/* Header & Sub-Tab Switcher */}
      <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Intervensi Lapangan &amp; Koordinasi Lintas Jejaring
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Pusat tindak lanjut kasus warning Puskesmas Kecamatan Ciracas bersama Kader RW dan
              PIC Jejaring.
            </p>
          </div>
          {interventionSubTab === 'kader' && (
            <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-4 py-2 self-start sm:self-center">
              <Filter className="w-4 h-4 text-[#0F766E]" />
              <select
                aria-label="Filter RW intervensi"
                value={interventionRwFilter}
                onChange={(e) => setInterventionRwFilter(e.target.value as RwCode | 'ALL')}
                className="bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none cursor-pointer"
              >
                <option value="ALL">Semua RW (RW 01–06)</option>
                {RW_LIST.map((rw) => (
                  <option key={rw} value={rw}>
                    {rw}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Sub-tab Pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setInterventionSubTab('kader')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              interventionSubTab === 'kader'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] hover:border-[#0F766E]'
            }`}
          >
            <Users className="w-4 h-4" />
            Penugasan Kader RW ({warningPatients.length} Warning)
          </button>
          <button
            type="button"
            onClick={() => setInterventionSubTab('jejaring')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              interventionSubTab === 'jejaring'
                ? 'bg-[#0F766E] text-[#FFFFFF]'
                : 'bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] hover:border-[#0F766E]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Direktori &amp; Kontak PIC Jejaring ({JEJARING_CONTACTS.length} Unit)
          </button>
        </div>
      </div>

      {interventionSubTab === 'jejaring' ? (
        /* TAB DIREKTORI PIC JEJARING */
        <div className="space-y-6">
          <div className="bg-[#F0FDFA] border border-[#99F6E4] p-5 rounded-2xl">
            <h3 className="font-bold text-[#0F172A] text-base">
              Direktori Resmi PIC Penanggung Jawab Lintas Jejaring Puskesmas Kecamatan Ciracas
            </h3>
            <p className="text-xs text-[#475569] mt-1">
              Hubungi penanggung jawab Pustu, Posyandu, UKS Sekolah, dan Klinik Pratama secara
              langsung melalui WhatsApp untuk konfirmasi temuan atau penelusuran kontak.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {JEJARING_CONTACTS.map((pic) => {
              const linkedCases = patients.filter(
                (p) => p.jejaringContactId === pic.id || p.sumberJejaring === pic.sumberJejaring
              );
              const warningLinked = linkedCases.filter(
                (p) => evaluatePatientTPTStatus(p).warningActive
              ).length;

              return (
                <div
                  key={pic.id}
                  className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getJejaringBadgeClass(
                          pic.sumberJejaring
                        )}`}
                      >
                        {pic.sumberJejaring}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569]">
                        {pic.wilayahRw}
                      </span>
                    </div>
                    <h4 className="font-bold text-[#0F172A] text-base">{pic.namaUnit}</h4>
                    <p className="text-sm font-semibold text-[#0F766E] mt-1">{pic.namaPic}</p>
                    <p className="text-xs text-[#475569]">{pic.jabatan}</p>
                    <p className="text-xs font-mono text-[#0F172A] mt-2 bg-[#F8FAFC] border border-[#E2E8F0] inline-block px-2.5 py-1 rounded-lg">
                      WA: {pic.phoneDisplay}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#475569]">Total Kasus Terkait:</span>
                      <span className="font-bold text-[#0F172A]">
                        {linkedCases.length} kasus ({warningLinked} warning)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleDirectWhatsApp(
                          pic.noWa,
                          pic.namaPic,
                          `Halo ${pic.namaPic} (${pic.namaUnit}), kami dari Poli TB Puskesmas Kecamatan Ciracas (SI-PITA CIRACAS) ingin berkoordinasi mengenai tindak lanjut skrining kontak TPT di wilayah ${pic.wilayahRw}.`
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Hubungi via WhatsApp
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB PENUGASAN KADER RW & LOG OUTREACH */
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
            <h3 className="text-base font-bold text-[#0F172A] mb-3">
              Daftar Tugas Intervensi (Warning Belum TPT)
            </h3>
            {warningPatients.length === 0 ? (
              <div className="p-8 text-center bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-[#059669]">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-[#059669]" />
                <p className="font-bold">Seluruh sasaran pada filter RW ini sudah terlindungi TPT!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {warningPatients.map((p) => {
                  const st = evaluatePatientTPTStatus(p);
                  const kader = KADER_DIRECTORY.find((k) => k.rw === p.rw);
                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] text-[#0F172A] text-xs font-bold">
                            {p.rw} • {kader?.shortName}
                          </span>
                          <span className="text-xs font-bold text-[#DC2626] flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {st.pendingMembers.length} kontak belum TPT
                          </span>
                        </div>
                        <h4 className="font-bold text-[#0F172A] text-base mt-2">
                          Keluarga {p.name}{' '}
                          <span className="text-xs font-mono text-[#475569]">({p.rmNumber})</span>
                        </h4>
                        <p className="text-xs text-[#475569] mt-0.5">{p.address}</p>
                        <p className="text-xs text-[#0F172A] mt-2">
                          Target belum TPT:{' '}
                          <strong>{st.pendingMembers.map((m) => m.name).join(', ')}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-[#FECACA]">
                        <button
                          type="button"
                          onClick={() => onOpenWhatsApp(p, 'kader')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Kirim WA Kader
                        </button>
                        <button
                          type="button"
                          onClick={() => openPatientDetail(p.id)}
                          className="py-2 px-4 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F766E] text-xs font-semibold cursor-pointer"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Direktori 6 Kader RW */}
          <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
            <h3 className="text-base font-bold text-[#0F172A] mb-3">
              Direktori Resmi Kader TB Puskesmas Kecamatan Ciracas (RW 01 – RW 06)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {KADER_DIRECTORY.map((kader) => (
                <div
                  key={kader.rw}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E]">
                      {kader.rw}
                    </span>
                    <p className="font-bold text-sm text-[#0F172A] mt-1.5">{kader.name}</p>
                    <p className="text-xs text-[#475569]">{kader.role}</p>
                    <p className="text-xs font-mono text-[#0F172A] mt-1">{kader.phoneDisplay}</p>
                  </div>
                  <div className="p-2.5 bg-[#FFFFFF] rounded-xl text-[#0F766E] border border-[#E2E8F0]">
                    <Phone className="w-4 h-4" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Riwayat Log Outreach */}
          <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#E2E8F0]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Log Aktivitas Penugasan Kader RW &amp; PIC Jejaring
                </h3>
                <p className="text-xs text-[#475569]">
                  Memastikan setiap warning ditindaklanjuti di lapangan.
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F1F5F9] text-[#0F172A]">
                {outreachLogs.length} Log Tercatat
              </span>
            </div>

            {outreachLogs.length === 0 ? (
              <div className="p-6 text-center bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm text-[#475569]">
                Belum ada log pengiriman penugasan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]">
                      <th className="py-3 px-4 font-bold">Waktu</th>
                      <th className="py-3 px-4 font-bold">RW</th>
                      <th className="py-3 px-4 font-bold">Penerima Tugas</th>
                      <th className="py-3 px-4 font-bold">Keluarga &amp; Target</th>
                      <th className="py-3 px-4 font-bold">Status Lapangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {outreachLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 text-xs text-[#475569] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {log.sentAt}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold">
                            {log.rw}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {log.kaderName}
                          {log.channelType === 'jejaring' && (
                            <span className="ml-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569]">
                              Jejaring
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#0F172A]">Keluarga {log.patientName}</p>
                          <p className="text-xs text-[#475569]">{log.targetSummary}</p>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Ubah status log ${log.patientName}`}
                            value={log.status}
                            onChange={(e) =>
                              updateOutreachLogStatus(
                                log.id,
                                e.target.value as OutreachLogStatus
                              )
                            }
                            className="px-3 py-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0F766E] cursor-pointer"
                          >
                            <option value="Menunggu Kunjungan">Menunggu Kunjungan</option>
                            <option value="Sudah Dikunjungi - Dijadwalkan ke Puskesmas">
                              Sudah Dikunjungi - Dijadwalkan ke Puskesmas
                            </option>
                            <option value="Selesai - Keluarga Sudah Skrining">
                              Selesai - Keluarga Sudah Skrining
                            </option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
