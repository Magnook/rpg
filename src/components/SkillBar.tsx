import { useMemo, useState } from 'react';
import { getSkillIconUrls } from '../game/sprites';
import {
  HudSnapshot,
  SkillDefinition,
  SkillId,
  getClassBasicSkills,
  getClassTreeSkills,
} from '../game/types';

interface SkillBarProps {
  snapshot: HudSnapshot;
  onCast: (id: SkillId) => void;
}

export function SkillBar({ snapshot, onCast }: SkillBarProps) {
  const [hovered, setHovered] = useState<SkillDefinition | null>(null);
  const iconUrls = useMemo(() => getSkillIconUrls(), []);

  const {
    classId,
    cooldowns,
    effectiveCooldowns,
    treeGcdRemaining,
    treeGcdTotal,
    player,
    insufficientEnergySkill,
  } = snapshot;

  const basicSkills = getClassBasicSkills(classId);
  const treeSkills = getClassTreeSkills(classId);
  const isFiveBasics = basicSkills.length >= 5;

  const gcdActive = treeGcdRemaining > 0;
  const gcdPct = Math.max(0, Math.min(100, (treeGcdRemaining / treeGcdTotal) * 100));

  const renderSlot = (skill: SkillDefinition, isTreeRow: boolean) => {
    const isTree = skill.group === 'tree';
    const individualCd = cooldowns[skill.id];
    const effCd = effectiveCooldowns[skill.id];
    const lockedByGcd = isTree && gcdActive;
    const displayCd = lockedByGcd ? Math.max(individualCd, treeGcdRemaining) : individualCd;
    const isOnCooldown = displayCd > 0.01;
    const notEnoughEnergy = skill.energyCost > 0 && player.energy < skill.energyCost;
    const flashDenied = insufficientEnergySkill === skill.id;

    const sweepPct =
      lockedByGcd && treeGcdRemaining >= individualCd
        ? gcdPct
        : Math.max(0, Math.min(100, (individualCd / Math.max(0.1, effCd)) * 100));

    return (
      <button
        key={skill.id}
        type="button"
        onClick={() => onCast(skill.id)}
        onMouseEnter={() => setHovered(skill)}
        onMouseLeave={() => setHovered((prev) => (prev?.id === skill.id ? null : prev))}
        className={`relative flex min-w-0 flex-1 touch-manipulation select-none cursor-pointer items-center justify-center overflow-hidden transition-transform duration-75 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300 ${
          isTreeRow ? 'h-[50px]' : 'h-[54px]'
        } ${
          isTree
            ? lockedByGcd
              ? 'rpg-panel-amber'
              : 'rpg-panel-violet hover:brightness-110'
            : 'rpg-panel hover:brightness-110'
        } ${notEnoughEnergy && !isOnCooldown ? 'opacity-65' : ''} ${
          flashDenied ? 'ring-2 ring-amber-400' : ''
        }`}
        aria-label={`${skill.name} (${skill.key}) — Custo ${skill.energyCost} energia`}
      >
        <img
          src={iconUrls[skill.id]}
          alt={skill.name}
          draggable={false}
          className={`pixelated pointer-events-none ${isFiveBasics && !isTreeRow ? 'h-7 w-7' : 'h-8 w-8'} ${
            isOnCooldown ? 'opacity-45 grayscale-[30%]' : 'opacity-100'
          }`}
        />

        {/* Keycap top-left */}
        <span
          className={`pointer-events-none absolute left-1 top-0.5 text-[9px] font-bold drop-shadow-[1px_1px_0_#000] ${
            isTree ? 'text-violet-200' : 'text-slate-100'
          }`}
        >
          {skill.key}
        </span>

        {/* Explicit target cap badge (e.g. ×3 mobs on Lead Chains, ×4 on Ruin Link) */}
        {skill.targetLimits && skill.targetLimits.mob > 0 && (
          <span
            className="pointer-events-none absolute right-0.5 top-0.5 text-[8px] font-bold text-amber-300 drop-shadow-[1px_1px_0_#000]"
            title={skill.targetLimitLabel}
          >
            ×{skill.targetLimits.mob}
          </span>
        )}

        {/* Energy cost bottom-right */}
        <span
          className={`pointer-events-none absolute bottom-0.5 right-1 text-[8px] font-bold drop-shadow-[1px_1px_0_#000] ${
            skill.energyCost === 0
              ? 'text-pink-300'
              : notEnoughEnergy
              ? 'text-amber-300'
              : isTree
              ? 'text-purple-200'
              : 'text-slate-200'
          }`}
        >
          {skill.energyCost === 0 ? 'HP' : skill.energyCost}
        </span>

        {/* Cooldown / Tree GCD overlay */}
        {isOnCooldown && (
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 ${
              lockedByGcd
                ? 'gcd-dither border-t-2 border-amber-300'
                : 'border-t border-slate-500/50 bg-black/68'
            }`}
            style={{ height: `${sweepPct}%` }}
          />
        )}

        {isOnCooldown && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`text-[12px] font-bold leading-none drop-shadow-[1px_1px_0_#000] ${
                lockedByGcd && treeGcdRemaining >= individualCd
                  ? 'text-amber-200'
                  : 'text-white'
              }`}
            >
              {displayCd >= 10 ? Math.ceil(displayCd) : displayCd.toFixed(1)}
            </span>
            {lockedByGcd && (
              <span className="mt-0.5 text-[7px] font-bold text-amber-300 drop-shadow-[1px_1px_0_#000]">
                GCD
              </span>
            )}
          </div>
        )}
      </button>
    );
  };

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1 px-1.5 pt-1 select-none"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      {hovered && (
        <div className="rpg-panel pointer-events-none px-2.5 py-1.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9px]">
            <span className="font-bold text-slate-100">
              [{hovered.key}] {hovered.name}
            </span>
            <span className={hovered.energyCost === 0 ? 'text-pink-300' : 'text-violet-300'}>
              {hovered.energyCost === 0 ? '18% HP' : `${hovered.energyCost} MP`}
            </span>
            <span className="text-slate-300">CD {effectiveCooldowns[hovered.id].toFixed(1)}s</span>
            {hovered.targetLimitLabel && (
              <span className="font-bold text-amber-300">{hovered.targetLimitLabel}</span>
            )}
            {hovered.group === 'tree' && (
              <span className="font-bold text-amber-300">GCD 4.0s</span>
            )}
          </div>
          <p className="mt-0.5 text-[8px] leading-snug text-slate-200">{hovered.shortDesc}</p>
        </div>
      )}

      <div className="rpg-panel pointer-events-auto flex flex-col gap-1.5 p-1.5">
        {/* Linha A: Árvore / Ecos (Q, E, R — GCD 4s) */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between px-0.5 text-[8px]">
            <span className="font-bold text-violet-200">Árvore (Ecos · Q/E/R)</span>
            <span className={`font-bold ${gcdActive ? 'text-amber-300' : 'text-slate-400'}`}>
              {gcdActive ? `GCD ${treeGcdRemaining.toFixed(1)}S` : 'GCD 4.0S'}
            </span>
          </div>
          <div className="rpg-bar-track h-1.5 w-full overflow-hidden">
            <div
              className="h-full origin-left bg-amber-400"
              style={{ transform: `scaleX(${gcdActive ? gcdPct / 100 : 0})` }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            {treeSkills.map((s) => renderSlot(s, true))}
          </div>
        </div>

        {/* Linha B: Básicas (1–4 ou 1–5 confortáveis para toque no retrato) */}
        <div className={`flex items-center ${isFiveBasics ? 'gap-1' : 'gap-1.5'}`}>
          {basicSkills.map((s) => renderSlot(s, false))}
        </div>
      </div>
    </div>
  );
}
