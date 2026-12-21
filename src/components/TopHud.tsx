import {
  Coins,
  Download,
  Home,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BUILD_ORDER, BUILDS, BuildId, CLASSES, HudSnapshot } from '../game/types';

interface TopHudProps {
  snapshot: HudSnapshot;
  onSelectBuild: (id: BuildId) => void;
  onRestart: () => void;
  onRespawnNow: () => void;
  onOpenMenu: () => void;
  onToggleMute: () => void;
  onDownloadHtml: () => void;
}

export function TopHud({
  snapshot,
  onSelectBuild,
  onRestart,
  onRespawnNow,
  onOpenMenu,
  onToggleMute,
  onDownloadHtml,
}: TopHudProps) {
  const { player, target, contract, buildId, classId, muted, deadMobsCount, nextRespawnSec } =
    snapshot;
  const currentBuild = BUILDS[buildId];
  const currentClass = CLASSES[classId];

  const playerHpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const playerEnPct = Math.max(
    0,
    Math.min(100, (player.energy / Math.max(1, player.maxEnergy)) * 100)
  );
  const targetHpPct = target
    ? Math.max(0, Math.min(100, (target.hp / Math.max(1, target.maxHp)) * 100))
    : 0;

  const activePlayerBuffs = [
    player.aegisRemaining > 0
      ? { label: `AEGIS ${player.aegisRemaining.toFixed(1)}S`, color: 'text-sky-300' }
      : null,
    player.vowRemaining > 0
      ? { label: `VOTO ${player.vowRemaining.toFixed(1)}S`, color: 'text-pink-300' }
      : null,
    player.thornsRemaining > 0
      ? { label: `ESP ${player.thornsRemaining.toFixed(1)}S`, color: 'text-purple-300' }
      : null,
    player.poisonWeaponRemaining > 0
      ? { label: `VENENO ${player.poisonWeaponRemaining.toFixed(1)}S`, color: 'text-lime-300' }
      : null,
    player.invisibleRemaining > 0
      ? { label: `INVIS ${player.invisibleRemaining.toFixed(1)}S`, color: 'text-teal-300' }
      : null,
  ].filter(Boolean) as { label: string; color: string }[];

  const activeTargetStatuses = target
    ? ([
        target.isolated ? { label: 'ISOLADO', color: 'text-emerald-300' } : null,
        target.tauntRemaining > 0
          ? { label: `PROV ${target.tauntRemaining.toFixed(1)}S`, color: 'text-amber-300' }
          : null,
        target.slowRemaining > 0
          ? { label: `LENTO ${target.slowRemaining.toFixed(1)}S`, color: 'text-yellow-300' }
          : null,
        target.stunRemaining > 0
          ? { label: `STUN ${target.stunRemaining.toFixed(1)}S`, color: 'text-indigo-300' }
          : null,
        target.poisonRemaining > 0
          ? { label: `VEN ${target.poisonRemaining.toFixed(1)}S`, color: 'text-lime-300' }
          : null,
        target.bleedRemaining > 0
          ? { label: `SANG ${target.bleedRemaining.toFixed(1)}S`, color: 'text-rose-300' }
          : null,
        target.drainRemaining > 0
          ? { label: `DRENO ${target.drainRemaining.toFixed(1)}S`, color: 'text-pink-300' }
          : null,
        target.curseRemaining > 0
          ? { label: `MALD ${target.curseRemaining.toFixed(1)}S`, color: 'text-purple-300' }
          : null,
        target.linkedRemaining > 0
          ? { label: `VÍNC ${target.linkedRemaining.toFixed(1)}S`, color: 'text-rose-200' }
          : null,
      ].filter(Boolean) as { label: string; color: string }[])
    : [];

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-1.5 px-2 pb-1 select-none"
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
    >
      {/* Linha 1: Jogador (HP/MP/Moedas) + Ações rápidas */}
      <div className="pointer-events-auto flex items-start gap-1.5">
        <div className="rpg-panel min-w-0 flex-1 px-2 py-1.5">
          <div className="mb-1 flex items-center justify-between gap-1 text-[9px]">
            <span className="truncate font-bold text-slate-100">{player.name}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-[8px] font-bold">
              <span className="inline-flex items-center gap-0.5 text-amber-300">
                <Coins className="h-2.5 w-2.5" />
                {player.gold}
              </span>
              <span className="inline-flex items-center gap-0.5 text-violet-300">
                <Sparkles className="h-2.5 w-2.5" />
                {player.echoes}
              </span>
              {player.inSanctuary && <span className="text-emerald-300">Posto</span>}
            </span>
          </div>

          {/* HP + MP compactos */}
          <div className="flex flex-col gap-1">
            <div className="rpg-bar-track relative h-3.5 w-full overflow-hidden">
              <div
                className="h-full origin-left transition-transform duration-100 ease-out"
                style={{
                  transform: `scaleX(${playerHpPct / 100})`,
                  background:
                    playerHpPct < 30
                      ? 'linear-gradient(180deg, #fb7185 0%, #be123c 100%)'
                      : 'linear-gradient(180deg, #7dd3fc 0%, #0284c7 100%)',
                }}
              />
              <span className="font-pixel absolute inset-0 flex items-center justify-between px-1.5 text-[9px] font-bold text-white drop-shadow-[1px_1px_0_#000]">
                <span>HP</span>
                <span>
                  {player.hp}/{player.maxHp}
                </span>
              </span>
            </div>

            <div className="rpg-bar-track relative h-3 w-full overflow-hidden">
              <div
                className="h-full origin-left transition-transform duration-100 ease-out"
                style={{
                  transform: `scaleX(${playerEnPct / 100})`,
                  background:
                    player.energy < 30
                      ? 'linear-gradient(180deg, #fde047 0%, #d97706 100%)'
                      : 'linear-gradient(180deg, #d8b4fe 0%, #7e22ce 100%)',
                }}
              />
              <span className="font-pixel absolute inset-0 flex items-center justify-between px-1.5 text-[8px] font-bold text-white drop-shadow-[1px_1px_0_#000]">
                <span>MP +{player.energyRegen.toFixed(1)}</span>
                <span>
                  {player.energy}/{player.maxEnergy}
                </span>
              </span>
            </div>
          </div>

          {activePlayerBuffs.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-x-2 text-[8px] font-bold">
              {activePlayerBuffs.map((buff) => (
                <span key={buff.label} className={buff.color}>
                  {buff.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Botões compactos de utilidade */}
        <div className="grid shrink-0 grid-cols-2 gap-1">
          <button
            type="button"
            onClick={onOpenMenu}
            title="Menu Principal"
            aria-label="Menu Principal"
            className="rpg-btn flex h-9 w-9 cursor-pointer items-center justify-center text-slate-200 touch-manipulation"
          >
            <Home className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            className="rpg-btn flex h-9 w-9 cursor-pointer items-center justify-center text-slate-200 touch-manipulation"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onRestart}
            title="Reiniciar Mapa"
            aria-label="Reiniciar Mapa"
            className="rpg-btn flex h-9 w-9 cursor-pointer items-center justify-center text-slate-200 touch-manipulation"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDownloadHtml}
            title="Baixar HTML"
            aria-label="Baixar HTML"
            className="rpg-btn flex h-9 w-9 cursor-pointer items-center justify-center text-slate-200 touch-manipulation"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Linha 2: Seletor compacto de Build + botão rápido de Respawn */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <div className="rpg-panel grid flex-1 grid-cols-3 gap-0.5 p-0.5">
          {BUILD_ORDER.map((id) => {
            const cfg = BUILDS[id];
            const active = buildId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectBuild(id)}
                className={`min-h-[34px] cursor-pointer text-[8px] font-bold transition-colors touch-manipulation whitespace-nowrap ${
                  active
                    ? 'rpg-btn text-white'
                    : 'bg-[#0e0c14] text-slate-400 hover:text-slate-200'
                }`}
                style={
                  active
                    ? { boxShadow: `inset 0 -2px 0 ${cfg.accentHex}, inset 1px 1px 0 #6b6782` }
                    : undefined
                }
                title={cfg.statsSummary}
              >
                {cfg.name}
              </button>
            );
          })}
        </div>

        {deadMobsCount > 0 && (
          <button
            type="button"
            onClick={onRespawnNow}
            className="rpg-panel-amber flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1 px-2 text-[8px] font-bold text-amber-200 touch-manipulation whitespace-nowrap"
            title="Respawnar mobs imediatamente para teste"
          >
            <RefreshCw className="h-3 w-3" />
            Respawn ({nextRespawnSec}s)
          </button>
        )}
      </div>

      {/* Linha 3: Rastreador de Contrato + Correntes / Vínculo + Alvo */}
      {contract.status !== 'AVAILABLE' && (
        <div
          className={`pointer-events-auto px-2 py-1 ${
            contract.status === 'READY_TO_TURN_IN'
              ? 'rpg-panel-amber'
              : contract.status === 'COMPLETED'
              ? 'rpg-panel-violet'
              : 'rpg-panel'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[9px] font-bold">
            <span className="inline-flex items-center gap-1 truncate">
              <ScrollText
                className={`h-3 w-3 shrink-0 ${
                  contract.status === 'READY_TO_TURN_IN'
                    ? 'text-amber-300'
                    : contract.status === 'COMPLETED'
                    ? 'text-emerald-300'
                    : 'text-slate-200'
                }`}
              />
              {contract.status === 'ACTIVE' &&
                `Saqueadores: ${contract.kills}/${contract.goal}`}
              {contract.status === 'READY_TO_TURN_IN' && 'Retorne ao Oficial Aldric!'}
              {contract.status === 'COMPLETED' && 'Contrato Concluído!'}
            </span>
            <span className="shrink-0 text-[8px] text-slate-400">{currentBuild.defenseLabel}</span>
          </div>
        </div>
      )}

      {(snapshot.chainedMobsCount > 0 || snapshot.linkedMobsCount > 0) && (
        <div className="pointer-events-auto flex flex-wrap justify-center gap-1.5">
          {snapshot.chainedMobsCount > 0 && (
            <div className="rpg-panel-amber px-2.5 py-0.5 text-[8px] font-bold text-amber-200">
              Correntes: {snapshot.chainedMobsCount}/{snapshot.leadChainsMaxMobs} mobs
            </div>
          )}
          {snapshot.linkedMobsCount > 0 && (
            <div className="rpg-panel-danger px-2.5 py-0.5 text-[8px] font-bold text-rose-200">
              Vínculo: {snapshot.linkedMobsCount} mobs
            </div>
          )}
        </div>
      )}

      {target && (
        <div className="pointer-events-auto rpg-panel px-2 py-1.5">
          <div className="mb-0.5 flex items-center justify-between gap-2 text-[9px]">
            <span className="truncate font-bold text-rose-100">{target.name}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-[8px] font-bold">
              {target.aggroedCount > 1 && (
                <span className="text-amber-300">{target.aggroedCount}x</span>
              )}
              <span
                className={`inline-flex items-center gap-0.5 ${
                  target.tauntRemaining > 0 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                <Shield className="h-2.5 w-2.5" />
                {currentClass.shortName}
              </span>
            </span>
          </div>
          <div className="rpg-bar-track relative h-3 w-full overflow-hidden">
            <div
              className="h-full origin-left transition-transform duration-100 ease-out"
              style={{
                transform: `scaleX(${targetHpPct / 100})`,
                background: 'linear-gradient(180deg, #fb7185 0%, #be123c 55%, #881337 100%)',
              }}
            />
            <span className="font-pixel absolute inset-0 flex items-center justify-center text-[8px] font-bold text-white drop-shadow-[1px_1px_0_#000]">
              {target.hp} / {target.maxHp}
            </span>
          </div>
          {activeTargetStatuses.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-x-2 text-[8px] font-bold">
              {activeTargetStatuses.map((s) => (
                <span key={s.label} className={s.color}>
                  {s.label}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {contract.completionToast && (
        <div className="pointer-events-auto rpg-panel-amber px-2.5 py-1 text-center text-[9px] font-bold text-amber-200">
          {contract.completionToast}
        </div>
      )}
    </div>
  );
}
