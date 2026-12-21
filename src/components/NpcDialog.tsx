import { useMemo } from 'react';
import { Coins, ScrollText, Sparkles, X } from 'lucide-react';
import { getNpcPortraitUrl } from '../game/sprites';
import { HudSnapshot } from '../game/types';

interface NpcDialogProps {
  contract: HudSnapshot['contract'];
  onAccept: () => void;
  onTurnIn: () => void;
  onClose: () => void;
}

export function NpcDialog({ contract, onAccept, onTurnIn, onClose }: NpcDialogProps) {
  const portraitUrl = useMemo(() => getNpcPortraitUrl(), []);

  if (!contract.dialogOpen) return null;

  const isAvailable = contract.status === 'AVAILABLE';
  const isActive = contract.status === 'ACTIVE';
  const isReady = contract.status === 'READY_TO_TURN_IN';
  const isDone = contract.status === 'COMPLETED';

  let message =
    'Esses saqueadores estão atrapalhando a rota sul. Limpe 4 deles e a Guilda paga bem em Ouro e Ecos.';
  if (isActive) {
    message = `Os saqueadores ainda rondam a fogueira a sudeste (${contract.kills}/${contract.goal}). Volte quando limpar o caminho.`;
  } else if (isReady) {
    message =
      'Excelente trabalho na trilha sul! A estrada está livre de emboscadas. Aqui está a paga prometida pela Guilda.';
  } else if (isDone) {
    message =
      'A rota sul segue segura graças à sua lâmina, Guardião. Descanse aqui no Posto sempre que precisar.';
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(170px+env(safe-area-inset-bottom))] z-30 flex justify-center px-2.5">
      <div className="rpg-panel pointer-events-auto w-full p-2.5">
        <div className="flex items-start gap-2.5">
          <div className="rpg-panel-amber flex h-14 w-14 shrink-0 items-center justify-center bg-[#1c1610] p-1">
            <img
              src={portraitUrl}
              alt={contract.npcName}
              className="pixelated h-full w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 truncate text-[10px]">
                <ScrollText className="h-3 w-3 shrink-0 text-amber-300" />
                <span className="font-bold text-amber-200">{contract.npcName}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar diálogo"
                className="cursor-pointer p-0.5 text-slate-400 hover:text-slate-100 touch-manipulation"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="text-[9px] leading-relaxed text-slate-200">“{message}”</p>

            {(isAvailable || isReady) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2.5 border-t border-[#2c273b] pt-1 text-[8px] font-bold">
                <span className="text-slate-400">Paga:</span>
                <span className="inline-flex items-center gap-0.5 text-amber-300">
                  <Coins className="h-2.5 w-2.5" />+{contract.rewardGold} Ouro
                </span>
                <span className="inline-flex items-center gap-0.5 text-violet-300">
                  <Sparkles className="h-2.5 w-2.5" />+{contract.rewardEchoes} Ecos
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-end gap-1.5">
          {isAvailable && (
            <button
              type="button"
              onClick={onAccept}
              className="rpg-panel-amber flex-1 min-h-[44px] cursor-pointer text-[10px] font-bold text-amber-100 touch-manipulation active:translate-y-0.5"
            >
              Aceitar Contrato
            </button>
          )}
          {isReady && (
            <button
              type="button"
              onClick={onTurnIn}
              className="rpg-panel-violet flex-1 min-h-[44px] cursor-pointer text-[10px] font-bold text-white touch-manipulation active:translate-y-0.5"
            >
              Entregar Contrato
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn min-h-[44px] cursor-pointer px-3.5 text-[10px] font-bold text-slate-200 touch-manipulation"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
