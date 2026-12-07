'use client';

import React, { useMemo, useState } from 'react';
import { Building2, ExternalLink, MessageSquare, Users, X } from 'lucide-react';
import { KADER_DIRECTORY } from '@/data/mockData';
import type { WhatsAppModalTarget } from '@/types/tpt';
import {
  buildJejaringWhatsAppMessage,
  buildWhatsAppMessage,
  getPatientJejaringContact,
} from '@/utils/tptEngine';
import { useTpt } from '@/context/TptContext';

interface WhatsAppModalProps {
  target: WhatsAppModalTarget | null;
  onClose: () => void;
}

export function WhatsAppModal({ target, onClose }: WhatsAppModalProps) {
  const { recordOutreachLog, sendWhatsAppToKader, recordJejaringOutreach, sendWhatsAppToJejaring } =
    useTpt();

  const pic = useMemo(() => {
    if (!target) return undefined;
    return target.jejaringContact || getPatientJejaringContact(target.patient);
  }, [target]);

  const initialMessage = useMemo(() => {
    if (!target) return '';
    if (target.channel === 'jejaring' && pic) {
      return buildJejaringWhatsAppMessage(target.patient, pic);
    }
    const targetKader =
      KADER_DIRECTORY.find((k) => k.rw === target.patient.rw) || KADER_DIRECTORY[0];
    return buildWhatsAppMessage(target.patient, targetKader);
  }, [target, pic]);

  const [draftMsg, setDraftMsg] = useState(initialMessage);
  const [prevKey, setPrevKey] = useState(
    target ? `${target.patient.id}-${target.channel}` : ''
  );

  const currentKey = target ? `${target.patient.id}-${target.channel}` : '';
  if (target && currentKey !== prevKey) {
    setPrevKey(currentKey);
    setDraftMsg(initialMessage);
  }

  if (!target) return null;

  const { patient, channel } = target;
  const kader = KADER_DIRECTORY.find((k) => k.rw === patient.rw);
  const isJejaring = channel === 'jejaring' && Boolean(pic);

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full border border-[#E2E8F0] overflow-hidden">
        <div className="p-5 bg-[#0F766E] text-[#FFFFFF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {isJejaring ? (
              <Building2 className="w-5 h-5 text-[#CCFBF1]" />
            ) : (
              <MessageSquare className="w-5 h-5 text-[#CCFBF1]" />
            )}
            <div>
              <h3 className="font-bold text-base">
                {isJejaring
                  ? 'Koordinasi WhatsApp PIC Jejaring'
                  : 'Kirim Penugasan WhatsApp Kader RW'}
              </h3>
              <p className="text-xs text-[#CCFBF1]">
                {isJejaring && pic
                  ? `${pic.namaUnit} • ${pic.namaPic} (${pic.phoneDisplay})`
                  : `${patient.rw} • ${kader?.name} (${kader?.phoneDisplay})`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal WhatsApp"
            className="text-[#CCFBF1] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 rounded-xl">
            <Users className="w-4 h-4 text-[#0F766E] shrink-0" />
            <span>
              Keluarga <strong>{patient.name}</strong> ({patient.rmNumber}) — {patient.sumberJejaring}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
              Draft Pesan Siap Kirim (Dapat Diedit):
            </label>
            <textarea
              rows={9}
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
              className="w-full p-3.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (isJejaring && pic) {
                  recordJejaringOutreach(patient, pic);
                } else {
                  recordOutreachLog(patient);
                }
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] cursor-pointer"
            >
              Simpan Log Tugas Saja
            </button>
            <button
              type="button"
              onClick={() => {
                if (isJejaring && pic) {
                  sendWhatsAppToJejaring(patient, pic, draftMsg);
                } else {
                  sendWhatsAppToKader(patient, draftMsg);
                }
                onClose();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Buka WhatsApp Web &amp; Catat Log
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
