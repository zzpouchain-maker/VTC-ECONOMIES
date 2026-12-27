import { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-400/50 bg-[#08204D] text-xs font-medium text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-sky-900/70 hover:text-white ${
          compact ? 'h-9 px-3' : 'w-full px-3 py-2.5'
        }`}
      >
        <Download className="h-4 w-4 shrink-0 text-cyan-300" />
        <span className="whitespace-nowrap">Installer l&apos;application</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-sky-700/70 bg-[#08204D]/80 text-xs font-medium text-sky-100 transition-colors hover:border-cyan-400/60 hover:bg-[#0A275D] ${
          compact ? 'h-9 px-3' : 'w-full px-3 py-2.5'
        }`}
      >
        <Smartphone className="h-4 w-4 shrink-0 text-cyan-300" />
        <span className="whitespace-nowrap">
          {isIOS ? "Installer sur l'iPhone" : "Installer sur l'écran d'accueil"}
        </span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020817]/75 p-4 backdrop-blur-sm"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-sky-700/60 bg-[#07193F] p-6 text-sky-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Installer VTC-ÉCONOMIES
                </h3>
                <p className="mt-1 text-xs text-sky-200/80">
                  Utilisable hors ligne directement depuis votre écran d&apos;accueil.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setShowIOSGuide(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-sky-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-sky-100">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-cyan-300">1.</span>
                  <span>
                    Appuyez sur le bouton <Share className="mx-1 inline h-4 w-4 text-cyan-300" /> <strong>Partager</strong> dans Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-cyan-300">2.</span>
                  <span>
                    Sélectionnez <strong>Sur l&apos;écran d&apos;accueil</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-cyan-300">3.</span>
                  <span>Validez avec <strong>Ajouter</strong>.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-sky-100">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-cyan-300">1.</span>
                  <span>Ouvrez le menu de votre navigateur (Chrome / Edge / Safari).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-cyan-300">2.</span>
                  <span>
                    Choisissez <strong>Installer l&apos;application</strong> ou <strong>Ajouter à l&apos;écran d&apos;accueil</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 h-10 w-full rounded-lg bg-gradient-to-r from-[#0266B8] to-[#0891B2] text-sm font-medium text-white hover:opacity-95"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-[#07193F]/95 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-sm">
      <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
      <span>Mode hors ligne — données locales disponibles</span>
    </div>
  );
}
