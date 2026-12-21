import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="rpg-panel-amber flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 text-[10px] font-bold text-amber-100 touch-manipulation hover:brightness-110 active:translate-y-0.5"
      >
        <Download className="h-3.5 w-3.5" />
        Instalar App (Tela Cheia)
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="rpg-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 text-[10px] font-bold text-amber-200 touch-manipulation"
        >
          <Smartphone className="h-3.5 w-3.5" />
          Instalar no iPhone / iPad
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="rpg-panel w-full max-w-[300px] p-4 text-left">
              <h3 className="text-[11px] font-bold text-amber-200">Instalar no iOS</h3>
              <p className="mt-2 text-[9px] leading-relaxed text-slate-200">
                1. Toque em <strong>Compartilhar</strong> no Safari.
                <br />
                2. Escolha <strong>Adicionar à Tela de Início</strong> para abrir em tela cheia.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rpg-btn mt-4 min-h-[44px] w-full cursor-pointer text-[10px] font-bold text-white touch-manipulation"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
