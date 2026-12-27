import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Calculator,
  Car,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavScreen, Vehicle } from '../types/vtc';
import { OfflineIndicator, PWAInstallButton } from './PWAWidgets';

interface AppShellProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen) => void;
  vehicles: Vehicle[];
  activeVehicleId: string;
  onSelectVehicle: (id: string) => void;
  isDemoData: boolean;
  onClearDemo: () => void;
  onRestoreDemo: () => void;
  urgentReminderCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'add', label: 'Ajouter une dépense', icon: Plus },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'reminders', label: 'Rappels & fixes', icon: Bell },
  { id: 'stats', label: 'Statistiques', icon: BarChart3 },
  { id: 'vehicle', label: 'Fiche véhicule', icon: Car },
  { id: 'simulator', label: 'Simulateur', icon: Calculator },
  { id: 'reports', label: 'Rapports & bilan', icon: FileText },
];

const SCREEN_TITLES: Record<NavScreen, { section: string; title: string }> = {
  dashboard: { section: 'Aperçu', title: 'Tableau de bord' },
  add: { section: 'Saisie', title: 'Ajouter une dépense' },
  history: { section: 'Suivi', title: 'Historique des dépenses' },
  reminders: { section: 'Suivi', title: 'Rappels & dépenses fixes' },
  stats: { section: 'Analyse', title: 'Statistiques et comparatifs' },
  vehicle: { section: 'Parc', title: 'Fiche véhicule' },
  simulator: { section: 'Optimisation', title: "Simulateur d'économies" },
  reports: { section: 'Synthèse', title: 'Rapports & bilan annuel' },
};

function BrandLogo() {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-3">
      {!imgError ? (
        <img
          src="/assets/aistudio/image_d7c7f139.png"
          alt="Logo VTC-ÉCONOMIES"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-cyan-400/50"
        />
      ) : (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-sm font-bold text-white">
          VE
        </div>
      )}
      <div className="min-w-0">
        <span className="block truncate font-display text-base font-bold tracking-tight text-white">
          VTC-<span className="text-cyan-300">ÉCONOMIES</span>
        </span>
        <span className="block truncate text-xs text-sky-200/80">
          Réduire ses dépenses
        </span>
      </div>
    </div>
  );
}

export function AppShell({
  activeScreen,
  onNavigate,
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  isDemoData,
  onClearDemo,
  onRestoreDemo,
  urgentReminderCount,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const currentMeta = SCREEN_TITLES[activeScreen];

  const handleNav = (screen: NavScreen) => {
    onNavigate(screen);
    setMobileMenuOpen(false);
  };

  return (
    <div className="vtc-canvas min-h-screen text-white dark:text-slate-100">
      {/* Desktop Signature Logo-Matched Sidebar */}
      <aside className="vtc-sidebar no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sky-800/50 lg:flex">
        <div className="border-b border-sky-800/50 px-5 py-5">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <BrandLogo />
          </button>
        </div>

        {/* Vehicle Switcher */}
        <div className="border-b border-sky-800/50 px-4 py-3.5">
          <label
            htmlFor="desktop-vehicle-select"
            className="mb-1.5 block text-xs font-medium text-sky-200/80"
          >
            Véhicule suivi
          </label>
          <select
            id="desktop-vehicle-select"
            value={activeVehicleId}
            onChange={(e) => onSelectVehicle(e.target.value)}
            className="w-full rounded-lg border border-sky-700/70 bg-[#08204D] px-3 py-2 text-sm font-medium text-white transition-colors hover:border-cyan-400/70 focus:border-cyan-400 focus:outline-none"
          >
            <option value="all">Tous les véhicules ({vehicles.length})</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Navigation principale" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500/30 to-cyan-400/20 text-white ring-1 ring-cyan-400/40'
                    : 'text-sky-100/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-cyan-300' : 'text-sky-300/70'
                  }`}
                />
                <span className="flex-1 truncate text-left">{item.label}</span>
                {item.id === 'reminders' && urgentReminderCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    {urgentReminderCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Info & PWA Install */}
        <div className="space-y-3 border-t border-sky-800/50 px-4 py-4">
          <PWAInstallButton />
          <p className="text-[11px] leading-relaxed text-sky-200/70">
            Données stockées localement sur cet appareil · Aucun frais serveur · Outil indicatif non comptable.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#020817]/65 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="vtc-sidebar relative flex w-72 max-w-[85vw] flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-sky-800/50 px-4 py-4">
              <BrandLogo />
              <button
                type="button"
                aria-label="Fermer le menu"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-sky-200 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-sky-800/50 px-4 py-3">
              <label
                htmlFor="mobile-vehicle-select"
                className="mb-1 block text-xs font-medium text-sky-200/80"
              >
                Véhicule suivi
              </label>
              <select
                id="mobile-vehicle-select"
                value={activeVehicleId}
                onChange={(e) => onSelectVehicle(e.target.value)}
                className="w-full rounded-lg border border-sky-700/70 bg-[#08204D] px-3 py-2 text-sm text-white"
              >
                <option value="all">Tous les véhicules ({vehicles.length})</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-gradient-to-r from-sky-500/30 to-cyan-400/20 text-white ring-1 ring-cyan-400/40'
                        : 'text-sky-100/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-sky-300/70'}`} />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.id === 'reminders' && urgentReminderCount > 0 && (
                      <span className="font-mono text-xs font-semibold text-amber-300">
                        {urgentReminderCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="space-y-3 border-t border-sky-800/50 p-4">
              <PWAInstallButton />
              <p className="text-[11px] leading-relaxed text-sky-200/70">
                Données stockées localement · Aucun frais serveur.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-sky-800/50 bg-[#051433]/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Ouvrir le menu"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-700/70 bg-[#08204D] text-sky-100 hover:bg-sky-900/60 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-cyan-300/80 sm:inline">{currentMeta.section}</span>
              <span aria-hidden="true" className="hidden text-sky-600 sm:inline">
                /
              </span>
              <h1 className="truncate font-display text-base font-semibold text-white sm:text-lg">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {activeScreen !== 'add' && (
              <button
                type="button"
                onClick={() => handleNav('add')}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#0266B8] to-[#0891B2] px-4 text-sm font-medium whitespace-nowrap text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Ajouter une dépense</span>
                <span className="sm:hidden">Ajouter</span>
              </button>
            )}
          </div>
        </header>

        {/* Quiet Demo Data Notice */}
        {isDemoData && (
          <div className="no-print border-b border-sky-800/45 bg-[#081C44]/85 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs text-sky-100/90">
              <span>
                Données de démonstration chargées (2 véhicules) pour explorer les calculs et simulateurs.
              </span>
              <button
                type="button"
                onClick={onClearDemo}
                className="font-medium text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
              >
                Effacer et démarrer avec mes données
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        {/* Quiet Footer */}
        <footer className="no-print mx-auto max-w-7xl border-t border-sky-800/45 px-4 py-5 text-xs text-sky-200/70 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <p>
              VTC-ÉCONOMIES · Application autonome stockée en local (sans frais ni abonnement). Cet outil ne constitue pas un logiciel de comptabilité.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                className="inline-flex w-fit items-center gap-1.5 text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Confidentialité
              </button>
              {!isDemoData && (
                <button
                  type="button"
                  onClick={onRestoreDemo}
                  className="w-fit text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                >
                  Charger un exemple
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>

      {privacyOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#020817]/75 p-4 backdrop-blur-sm"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-sky-700/60 bg-[#07193F] p-6 text-sky-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-sky-800/50 pb-3">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Politique de confidentialité &amp; mentions
                </h2>
                <p className="mt-0.5 text-xs text-cyan-300">
                  VTC-ÉCONOMIES · Application 100 % locale
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setPrivacyOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-sky-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-sky-100/90">
              <p>
                <strong>Aucune donnée collectée :</strong> toutes vos informations (véhicules, dépenses, rappels, favoris et simulations) restent stockées uniquement sur votre appareil (<code>localStorage</code>).
              </p>
              <p>
                <strong>Aucun serveur ni suivi :</strong> aucune donnée financière ou personnelle n&apos;est envoyée vers un serveur externe. Aucun traceur publicitaire n&apos;est présent.
              </p>
              <p>
                <strong>Outil indicatif :</strong> VTC-ÉCONOMIES aide au suivi et à l&apos;identification d&apos;économies, mais ne remplace pas un logiciel de comptabilité agréé ni un expert-comptable.
              </p>
              <p>
                Contact éditeur : <strong>zzpouchain@gmail.com</strong>
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <a
                href="/privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
              >
                Ouvrir la page complète (/privacy.html)
              </a>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                className="h-9 rounded-lg bg-gradient-to-r from-[#0266B8] to-[#0891B2] px-4 text-xs font-medium text-white hover:opacity-95"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
