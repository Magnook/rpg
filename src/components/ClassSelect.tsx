import { useMemo } from 'react';
import { ArrowLeft, Shield, Sparkles, Swords } from 'lucide-react';
import { getPlayerPreviewUrl } from '../game/sprites';
import { CLASS_ORDER, CLASSES, ClassId } from '../game/types';

interface ClassSelectProps {
  onSelectClass: (classId: ClassId) => void;
  onBack: () => void;
}

export function ClassSelect({ onSelectClass, onBack }: ClassSelectProps) {
  const spriteUrls = useMemo(
    () => ({
      guardian: getPlayerPreviewUrl('guardian', 'bastiao'),
      rogue: getPlayerPreviewUrl('rogue', 'errante'),
      warlock: getPlayerPreviewUrl('warlock', 'erudito'),
    }),
    []
  );

  const renderIcon = (id: ClassId) => {
    if (id === 'guardian') return <Shield className="h-3 w-3" />;
    if (id === 'rogue') return <Swords className="h-3 w-3" />;
    return <Sparkles className="h-3 w-3" />;
  };

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col justify-center bg-[#06040a]/82 px-3 py-4 select-none"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="rpg-panel flex max-h-full w-full flex-col overflow-y-auto p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#2c273b] pb-2">
          <div>
            <h2 className="font-title text-[12px] text-amber-200">Seleção de Classe</h2>
            <p className="mt-0.5 text-[8px] text-slate-400">3 classes jogáveis · GCD Árvore 4s</p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="rpg-btn inline-flex min-h-[44px] cursor-pointer items-center gap-1 px-3 text-[9px] font-bold text-slate-200 touch-manipulation"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {CLASS_ORDER.map((id) => {
            const cls = CLASSES[id];
            const panelClass =
              id === 'guardian'
                ? 'rpg-panel-amber'
                : id === 'rogue'
                ? 'rpg-panel'
                : 'rpg-panel-violet';
            return (
              <div key={id} className={`${panelClass} p-3`}>
                <div className="flex items-start gap-3">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center border-2 border-[#07050a] bg-[#0e0b16] p-1">
                    <img
                      src={spriteUrls[id]}
                      alt={cls.name}
                      className="pixelated h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-white">{cls.name}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[8px] font-bold ${cls.badgeBg} ${cls.badgeText}`}
                      >
                        {renderIcon(id)}
                        {cls.role}
                      </span>
                    </div>
                    <p className="mt-1 text-[9px] leading-relaxed text-slate-200">{cls.summary}</p>
                    <div className="mt-1 flex flex-wrap gap-x-2 text-[8px] text-slate-400">
                      <span>Básicas: {cls.basicSkills.length}</span>
                      <span>Ecos: Q/E/R</span>
                      <span>{cls.isRanged ? 'Longo alcance' : 'Corpo a corpo'}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectClass(id)}
                  className="rpg-btn mt-2.5 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 text-[10px] font-bold text-white transition-transform hover:brightness-115 active:translate-y-0.5 touch-manipulation focus-visible:outline-2 focus-visible:outline-amber-300"
                  style={{
                    boxShadow: `inset 0 -3px 0 ${cls.accentHex}, inset 2px 2px 0 #6b6782`,
                  }}
                >
                  {renderIcon(id)}
                  Jogar de {cls.shortName}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
