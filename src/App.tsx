import { useEffect, useRef, useState } from 'react';
import { Home, RotateCcw } from 'lucide-react';
import { ClassSelect } from './components/ClassSelect';
import { MainMenu } from './components/MainMenu';
import { NpcDialog } from './components/NpcDialog';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SkillBar } from './components/SkillBar';
import { TopHud } from './components/TopHud';
import { TacticalCombatEngine } from './game/engine';
import { downloadStandaloneHtml } from './game/standaloneHtml';
import { BuildId, ClassId, HudSnapshot, SkillId } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TacticalCombatEngine | null>(null);
  const [snapshot, setSnapshot] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new TacticalCombatEngine(canvas, (next) => {
      setSnapshot(next);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectBuild = (id: BuildId) => engineRef.current?.setBuild(id);
  const handleCast = (id: SkillId) => engineRef.current?.triggerSkill(id);
  const handleRestart = () => engineRef.current?.restartFight();
  const handleRespawnNow = () => engineRef.current?.respawnDeadMobsNow();
  const handleOpenMenu = () => engineRef.current?.openMainMenu();
  const handleOpenClassSelect = () => engineRef.current?.openClassSelect();
  const handleStart = (classId: ClassId) => engineRef.current?.startFight(classId);
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleShake = () => engineRef.current?.toggleScreenShake();
  const handleAcceptContract = () => engineRef.current?.acceptContract();
  const handleTurnInContract = () => engineRef.current?.turnInContract();
  const handleCloseDialog = () => engineRef.current?.closeDialog();

  return (
    <div className="flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#050408] text-slate-100 select-none">
      <OfflineIndicator />
      {/* Centered 9:16 mobile portrait frame (full-screen on phones, dark framed bezel on desktop) */}
      <div className="relative h-full w-full max-w-[min(100vw,calc(100dvh*9/16))] overflow-hidden bg-[#09070d] sm:border-x-2 sm:border-[#2c273b] sm:shadow-[0_0_64px_rgba(0,0,0,0.9)]">
        <canvas
          ref={canvasRef}
          className="pixelated block h-full w-full cursor-crosshair touch-none"
          aria-label="Guardião do Pacto RPG Tático Mobile 9:16"
        />

        {snapshot && (
          <>
            {snapshot.phase === 'PLAYING' && (
              <>
                <TopHud
                  snapshot={snapshot}
                  onSelectBuild={handleSelectBuild}
                  onRestart={handleRestart}
                  onRespawnNow={handleRespawnNow}
                  onOpenMenu={handleOpenMenu}
                  onToggleMute={handleToggleMute}
                  onDownloadHtml={downloadStandaloneHtml}
                />

                <NpcDialog
                  contract={snapshot.contract}
                  onAccept={handleAcceptContract}
                  onTurnIn={handleTurnInContract}
                  onClose={handleCloseDialog}
                />

                <SkillBar snapshot={snapshot} onCast={handleCast} />
              </>
            )}

            {snapshot.phase === 'MENU' && (
              <MainMenu
                muted={snapshot.muted}
                screenShakeEnabled={snapshot.screenShakeEnabled}
                onPlay={handleOpenClassSelect}
                onToggleMute={handleToggleMute}
                onToggleShake={handleToggleShake}
              />
            )}

            {snapshot.phase === 'CLASS_SELECT' && (
              <ClassSelect
                onSelectClass={handleStart}
                onBack={handleOpenMenu}
              />
            )}

            {snapshot.phase === 'DEFEAT' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06040a]/80 p-4">
                <div className="rpg-panel w-full max-w-[330px] p-5 text-center">
                  <h2 className="font-title text-base text-rose-400">Derrota</h2>
                  <p className="mt-2 text-[9px] leading-relaxed text-slate-300">
                    Os saqueadores sobrepujaram {snapshot.player.name}. Use suas habilidades defensivas e Ecos [Q/E/R] ao enfrentar grupos.
                  </p>

                  <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-y-2 border-[#2c273b] py-2.5 text-left text-[9px]">
                    <div className="flex justify-between gap-1">
                      <span className="text-slate-400">Tempo</span>
                      <span className="font-bold text-slate-100">
                        {snapshot.stats.elapsedSec.toFixed(1)}s
                      </span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="text-slate-400">Abates</span>
                      <span className="font-bold text-emerald-300">
                        {snapshot.stats.mobsDefeated}
                      </span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="text-slate-400">Físico</span>
                      <span className="font-bold text-slate-100">
                        {snapshot.stats.physicalDamageDealt}
                      </span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="text-slate-400">Mágico</span>
                      <span className="font-bold text-purple-300">
                        {snapshot.stats.magicDamageDealt}
                      </span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="text-slate-400">Mitigado</span>
                      <span className="font-bold text-amber-300">
                        {snapshot.stats.damageMitigated}
                      </span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="text-slate-400">Ecos</span>
                      <span className="font-bold text-violet-300">
                        {snapshot.stats.echoesUsed}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="rpg-panel-violet inline-flex w-full cursor-pointer items-center justify-center gap-2 py-2.5 text-[10px] font-bold text-white touch-manipulation active:translate-y-0.5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reiniciar Mapa
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenMenu}
                      className="rpg-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 py-2 text-[10px] font-bold text-slate-200 touch-manipulation"
                    >
                      <Home className="h-3.5 w-3.5" />
                      Menu Principal
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
