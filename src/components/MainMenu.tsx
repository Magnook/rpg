import { useState } from 'react';
import { HelpCircle, Play, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  muted: boolean;
  screenShakeEnabled: boolean;
  onPlay: () => void;
  onToggleMute: () => void;
  onToggleShake: () => void;
}

export function MainMenu({
  muted,
  screenShakeEnabled,
  onPlay,
  onToggleMute,
  onToggleShake,
}: MainMenuProps) {
  const [subPanel, setSubPanel] = useState<'none' | 'help' | 'options'>('none');

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#06040a]/72 px-4 py-6 select-none"
      style={{
        paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
      }}
    >
      {subPanel === 'none' && (
        <div className="rpg-panel flex w-full max-w-[320px] flex-col items-center p-5 text-center">
          <span className="text-[8px] tracking-widest text-amber-300/90">RPG TÁTICO 2D</span>
          <h1 className="font-title mt-2 text-base leading-relaxed text-amber-200">
            Guardião do Pacto
          </h1>
          <p className="mt-2 text-[9px] leading-relaxed text-slate-300">
            3 classes jogáveis (Guardião, Ladino e Bruxo), combate em grid A* e GCD da árvore de 4s.
          </p>

          <div className="mt-5 flex w-full flex-col gap-2.5">
            <button
              type="button"
              onClick={onPlay}
              className="rpg-panel-violet flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 text-[12px] font-bold text-white transition-transform touch-manipulation hover:brightness-115 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Play className="h-4 w-4 fill-current" />
              Jogar
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setSubPanel('help')}
              className="rpg-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 text-[10px] font-bold text-slate-100 touch-manipulation focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <HelpCircle className="h-3.5 w-3.5 text-sky-300" />
              Controles / Ajuda
            </button>

            <button
              type="button"
              onClick={() => setSubPanel('options')}
              className="rpg-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 text-[10px] font-bold text-slate-100 touch-manipulation focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Settings className="h-3.5 w-3.5 text-amber-300" />
              Opções
            </button>
          </div>
        </div>
      )}

      {subPanel === 'help' && (
        <div className="rpg-panel w-full max-w-[330px] p-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#2c273b] pb-2">
            <span className="text-[11px] font-bold text-sky-200">Controles &amp; Ajuda</span>
            <button
              type="button"
              onClick={() => setSubPanel('none')}
              aria-label="Voltar"
              className="cursor-pointer p-1 text-slate-400 touch-manipulation hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2 text-[9px] leading-relaxed text-slate-200">
            <div>
              <span className="font-bold text-sky-300">Mover:</span> toque ou clique em qualquer tile do chão.
            </div>
            <div>
              <span className="font-bold text-amber-300">NPC (! / ?):</span> toque no Oficial Aldric para aceitar e entregar contratos.
            </div>
            <div>
              <span className="font-bold text-rose-300">Combate:</span> toque em um mob para perseguir e atacar no grid.
            </div>
            <div>
              <span className="font-bold text-slate-100">Básicas [1–5]:</span> livres do GCD. <span className="text-amber-300">Guardião</span> (tanque/correntes), <span className="text-emerald-300">Ladino</span> (veneno/furtividade) e <span className="text-violet-300">Bruxo</span> (5 skills, alcance e vínculo).
            </div>
            <div>
              <span className="font-bold text-violet-300">Árvore [Q/E/R]:</span> Ecos fortes com GCD compartilhado de 4s e alto custo de Energia (exceto Pacto Profano, que sacrifica HP).
            </div>
            <div>
              <span className="font-bold text-emerald-300">Respawn:</span> mobs mortos liberam o tile e renascem após 12s (ou use o botão Respawn no topo).
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSubPanel('none')}
            className="rpg-btn mt-4 min-h-[44px] w-full cursor-pointer text-[10px] font-bold text-white touch-manipulation"
          >
            Voltar
          </button>
        </div>
      )}

      {subPanel === 'options' && (
        <div className="rpg-panel w-full max-w-[330px] p-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#2c273b] pb-2">
            <span className="text-[11px] font-bold text-amber-200">Opções</span>
            <button
              type="button"
              onClick={() => setSubPanel('none')}
              aria-label="Voltar"
              className="cursor-pointer p-1 text-slate-400 touch-manipulation hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="rpg-btn flex min-h-[44px] w-full cursor-pointer items-center justify-between px-3 text-[10px] touch-manipulation"
            >
              <span className="inline-flex items-center gap-2 font-bold text-slate-100">
                {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
                Efeitos Sonoros
              </span>
              <span className={`font-bold ${muted ? 'text-rose-300' : 'text-emerald-300'}`}>
                {muted ? 'Mudo' : 'Ligado'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleShake}
              className="rpg-btn flex min-h-[44px] w-full cursor-pointer items-center justify-between px-3 text-[10px] touch-manipulation"
            >
              <span className="font-bold text-slate-100">Tremor de Tela</span>
              <span className={`font-bold ${screenShakeEnabled ? 'text-emerald-300' : 'text-slate-400'}`}>
                {screenShakeEnabled ? 'Ativo' : 'Desligado'}
              </span>
            </button>

            <PWAInstallButton />
          </div>

          <button
            type="button"
            onClick={() => setSubPanel('none')}
            className="rpg-btn mt-4 min-h-[44px] w-full cursor-pointer text-[10px] font-bold text-white touch-manipulation"
          >
            Voltar
          </button>
        </div>
      )}
    </div>
  );
}
