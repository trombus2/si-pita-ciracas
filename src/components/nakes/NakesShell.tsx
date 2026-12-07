'use client';

import React, { useState } from 'react';
import {
  Activity,
  FileSpreadsheet,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  ShieldAlert,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import type {
  IndexPatient,
  JejaringContact,
  NakesTab,
  SideEffectModalTarget,
  WhatsAppModalTarget,
} from '@/types/tpt';
import { useTpt } from '@/context/TptContext';
import { DashboardView } from '@/components/nakes/DashboardView';
import { PatientListView } from '@/components/nakes/PatientListView';
import { PatientDetailView } from '@/components/nakes/PatientDetailView';
import { InterventionsView } from '@/components/nakes/InterventionsView';
import { ReportsView } from '@/components/nakes/ReportsView';
import { GeneXpertModal } from '@/components/nakes/modals/GeneXpertModal';
import { AddFamilyModal } from '@/components/nakes/modals/AddFamilyModal';
import { ClinicalGuideModal } from '@/components/nakes/modals/ClinicalGuideModal';
import { WhatsAppModal } from '@/components/nakes/modals/WhatsAppModal';
import { SideEffectModal } from '@/components/ui/SideEffectModal';
import { SipitaLogo } from '@/components/ui/SipitaLogo';

export function NakesShell() {
  const {
    currentUser,
    logout,
    activeTab,
    navigateNakesTab,
    selectedPatient,
    analytics,
    patients,
  } = useTpt();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showGeneXpertModal, setShowGeneXpertModal] = useState(false);
  const [showAddFamilyModal, setShowAddFamilyModal] = useState(false);
  const [showClinicalGuide, setShowClinicalGuide] = useState(false);
  const [whatsAppTarget, setWhatsAppTarget] = useState<WhatsAppModalTarget | null>(null);
  const [sideEffectTarget, setSideEffectTarget] = useState<SideEffectModalTarget | null>(null);

  if (!currentUser) return null;

  const navItems: {
    id: NakesTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard Capaian', icon: Activity },
    {
      id: 'patients',
      label: 'Daftar Pasien & Kaskade',
      icon: Users,
      badge: analytics.activeWarningsCount,
    },
    { id: 'interventions', label: 'Intervensi Kader & Jejaring', icon: MessageSquare },
    { id: 'reports', label: 'Laporan & Ekspor SITB', icon: FileSpreadsheet },
  ];

  const handleNavClick = (tabId: NakesTab) => {
    navigateNakesTab(tabId, true);
    setMobileMenuOpen(false);
  };

  const activeSideEffectMember = sideEffectTarget
    ? patients
        .find((p) => p.id === sideEffectTarget.patientId)
        ?.familyMembers.find((m) => m.id === sideEffectTarget.memberId)
    : undefined;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Navigation */}
      <header className="bg-[#0F766E] text-[#FFFFFF] sticky top-0 z-30 border-b border-[#115E59] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu navigasi"
              className="lg:hidden p-2 rounded-xl hover:bg-[#115E59] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 cursor-pointer"
            >
              <SipitaLogo size="sm" onDarkHeader />
              <div>
                <h1 className="font-bold text-base sm:text-lg leading-tight tracking-tight text-[#FFFFFF]">
                  SI-PITA CIRACAS
                </h1>
                <p className="text-[11px] text-[#CCFBF1] leading-none hidden sm:block">
                  Puskesmas Kecamatan Ciracas • Portal Nakes
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowClinicalGuide(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#115E59] hover:bg-[#0D4F4B] text-[#FFFFFF] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Panduan Klinis</span>
            </button>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#115E59]">
              <div className="text-right">
                <p className="text-xs font-bold text-[#FFFFFF] leading-tight">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-[#CCFBF1] leading-none">{currentUser.title}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#FFFFFF] text-[#0F766E] flex items-center justify-center font-bold text-sm">
                <Stethoscope className="w-4 h-4" />
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#F1F5F9] text-[#0F766E] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block w-64 shrink-0 no-print">
          <nav className="bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-3 space-y-1.5 sticky top-24">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-[#FFFFFF]'
                      : 'text-[#0F172A] hover:bg-[#F0FDFA] hover:text-[#0F766E]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${isActive ? 'text-[#FFFFFF]' : 'text-[#0F766E]'}`}
                    />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-[#DC2626] text-[#FFFFFF]' : 'bg-[#FEF2F2] text-[#DC2626]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-4 mt-4 border-t border-[#E2E8F0] px-2 space-y-2.5">
              <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5 text-xs">
                <p className="font-bold text-[#059669] mb-1">Cakupan TPT Ciracas</p>
                <div className="flex justify-between text-[#0F172A] mb-1">
                  <span>Progres Total</span>
                  <span className="font-bold">{analytics.pctTptGiven}%</span>
                </div>
                <div className="w-full bg-[#D1FAE5] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#059669] h-2 rounded-full"
                    style={{ width: `${analytics.pctTptGiven}%` }}
                  />
                </div>
              </div>

              {analytics.schoolClusters.length > 0 && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3 text-xs">
                  <p className="font-bold text-[#DC2626] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    {analytics.schoolClusters.length} Klaster Sekolah Aktif
                  </p>
                  <p className="text-[11px] text-[#0F172A] mt-0.5">
                    Tracing kontak erat siswa terkonfirmasi TB aktif sedang berlangsung.
                  </p>
                </div>
              )}

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 text-xs text-[#475569]">
                <p className="font-bold text-[#0F172A] mb-0.5">Sinkronisasi Multi-Portal</p>
                <p className="text-[11px] leading-relaxed">
                  Nakes ↔ Kader RW ↔ Posyandu ↔ Sekolah/UKS terhubung real-time via penyimpanan
                  lokal browser.
                </p>
              </div>
            </div>
          </nav>
        </aside>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FFFFFF] rounded-2xl border border-[#E2E8F0] p-3 space-y-1.5 no-print">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-[#FFFFFF]'
                      : 'text-[#0F172A] hover:bg-[#F0FDFA]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#DC2626] text-[#FFFFFF]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardView onOpenGeneXpert={() => setShowGeneXpertModal(true)} />
          )}

          {activeTab === 'patients' && !selectedPatient && (
            <PatientListView
              onOpenGeneXpert={() => setShowGeneXpertModal(true)}
              onOpenWhatsApp={(
                p: IndexPatient,
                channel: 'kader' | 'jejaring',
                jejaringContact?: JejaringContact
              ) => setWhatsAppTarget({ patient: p, channel, jejaringContact })}
            />
          )}

          {activeTab === 'patients' && selectedPatient && (
            <PatientDetailView
              key={selectedPatient.id}
              patient={selectedPatient}
              onOpenAddFamily={() => setShowAddFamilyModal(true)}
              onOpenClinicalGuide={() => setShowClinicalGuide(true)}
              onOpenSideEffect={(target) => setSideEffectTarget(target)}
              onOpenWhatsApp={(
                p: IndexPatient,
                channel: 'kader' | 'jejaring',
                jejaringContact?: JejaringContact
              ) => setWhatsAppTarget({ patient: p, channel, jejaringContact })}
            />
          )}

          {activeTab === 'interventions' && (
            <InterventionsView
              onOpenWhatsApp={(
                p: IndexPatient,
                channel: 'kader' | 'jejaring',
                jejaringContact?: JejaringContact
              ) => setWhatsAppTarget({ patient: p, channel, jejaringContact })}
            />
          )}

          {activeTab === 'reports' && <ReportsView />}
        </main>
      </div>

      {/* Modals */}
      <GeneXpertModal open={showGeneXpertModal} onClose={() => setShowGeneXpertModal(false)} />

      <AddFamilyModal
        open={showAddFamilyModal}
        patientId={selectedPatient?.id ?? null}
        patientName={selectedPatient?.name}
        onClose={() => setShowAddFamilyModal(false)}
      />

      <ClinicalGuideModal open={showClinicalGuide} onClose={() => setShowClinicalGuide(false)} />

      <WhatsAppModal target={whatsAppTarget} onClose={() => setWhatsAppTarget(null)} />

      {sideEffectTarget && (
        <SideEffectModal
          target={sideEffectTarget}
          initialMild={activeSideEffectMember?.sideEffects?.mild || []}
          initialSevere={activeSideEffectMember?.sideEffects?.severe || []}
          initialNotes={activeSideEffectMember?.sideEffects?.notes || ''}
          onClose={() => setSideEffectTarget(null)}
          variant="nakes"
        />
      )}
    </div>
  );
}
