'use client';

import React from 'react';
import { AlertTriangle, Bell, Calendar } from 'lucide-react';
import type { ScheduledVisitItem } from '@/types/tpt';
import {
  evaluatePatientTPTStatus,
  formatDateIndo,
  getCardThemeClasses,
} from '@/utils/tptEngine';

interface ScheduledVisitsWidgetProps {
  scheduledVisits: ScheduledVisitItem[];
  onOpenPatient: (patientId: string) => void;
}

export function ScheduledVisitsWidget({
  scheduledVisits,
  onOpenPatient,
}: ScheduledVisitsWidgetProps) {
  const noShowCount = scheduledVisits.filter((v) => v.isNoShow).length;

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#0F766E] text-[#FFFFFF] rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#0F172A]">
              Jadwal Kedatangan Pasien (Laporan Kader RW)
            </h3>
            <p className="text-xs text-[#475569]">
              Sinkron real-time dari Portal Kader • Otomatis mendeteksi jadwal terlewat (No-Show).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {noShowCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-bold">
              <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
              {noShowCount} Terlewat Jadwal (No-Show)
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] text-xs font-bold">
            <Bell className="w-3.5 h-3.5" />
            {scheduledVisits.length} Keluarga Dijadwalkan
          </span>
        </div>
      </div>

      {scheduledVisits.length === 0 ? (
        <div className="bg-[#F8FAFC] rounded-xl p-5 text-sm text-[#475569] border border-[#E2E8F0]">
          Belum ada jadwal kedatangan keluarga yang dilaporkan oleh Kader RW.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {scheduledVisits.map((p) => {
            const st = evaluatePatientTPTStatus(p);
            const cardTheme = getCardThemeClasses(p.isNoShow ? 'red' : 'amber');
            return (
              <div
                key={p.id}
                className={`rounded-xl overflow-hidden flex flex-col justify-between ${cardTheme.cardClass}`}
              >
                <div className={`px-4 py-1.5 text-[11px] font-bold ${cardTheme.ribbonClass}`}>
                  {p.isNoShow
                    ? `NO-SHOW TERLEWAT JADWAL (${formatDateIndo(p.plannedVisitDate)})`
                    : `TERJADWAL DATANG (${formatDateIndo(p.plannedVisitDate)})`}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#CBD5E1] text-[#0F172A] text-xs font-bold">
                      {p.rw}
                    </span>
                    {p.isNoShow ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#FCA5A5] text-[#DC2626] text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3 text-[#DC2626]" />
                        Terlewat Jadwal (No-Show)
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-[#92400E]">
                        {formatDateIndo(p.plannedVisitDate)}
                      </span>
                    )}
                  </div>
                  {p.isNoShow && (
                    <p className="text-[11px] font-bold text-[#DC2626] mt-1.5">
                      Rencana awal: {formatDateIndo(p.plannedVisitDate)}
                    </p>
                  )}
                  <h4 className="font-bold text-[#0F172A] text-base mt-2">Keluarga {p.name}</h4>
                  <p className="text-xs text-[#475569] mt-1">
                    Sasaran belum TPT: <strong className="text-[#0F172A]">{st.pendingMembers.length} orang</strong> •{' '}
                    {p.fieldVerified ? `Terverifikasi ${p.fieldVerifiedBy}` : 'Belum verifikasi'}
                  </p>
                  {p.plannedVisitNotes && (
                    <p className="text-xs text-[#0F172A] bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-2.5 mt-2">
                      &ldquo;{p.plannedVisitNotes}&rdquo;
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPatient(p.id)}
                  className="w-full py-2 px-4 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Buka Rekam Medis &amp; Catat Kedatangan →
                </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
