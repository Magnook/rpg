import { sfx } from './audio';
import { getSpriteAtlas, PixelSpriteAtlas } from './sprites';
import {
  BUILDS,
  BuildId,
  CLASSES,
  CONTRACT_GOAL,
  CONTRACT_REWARD_ECHOES,
  CONTRACT_REWARD_GOLD,
  ClassId,
  ContractStatus,
  FightStats,
  GamePhase,
  HudSnapshot,
  LEAD_CHAINS_TARGET_LIMITS,
  RUIN_LINK_TARGET_LIMITS,
  SKILL_DEFS,
  SKILL_MAP,
  SkillId,
  TREE_GCD_SECONDS,
  TargetEntityKind,
  TargetLimits,
  createEmptySkillRecord,
} from './types';

interface Vec2 {
  x: number;
  y: number;
}

interface GridPos {
  gx: number;
  gy: number;
}

interface FloatingText {
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

interface PixelRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  thickness: number;
}

interface PixelSlash {
  x: number;
  y: number;
  angle: number;
  radius: number;
  spread: number;
  color: string;
  accent?: string;
  life: number;
  maxLife: number;
}

interface PixelBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloorCrack {
  x: number;
  y: number;
  points: Vec2[];
  life: number;
  maxLife: number;
}

interface MeleeWindup {
  angle: number;
  range: number;
  elapsed: number;
  duration: number;
  damage: number;
}

interface GroundZone {
  kind: 'smoke' | 'singularity' | 'void_curse';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface SpellProjectile {
  x: number;
  y: number;
  targetId: string;
  speed: number;
  damage: number;
  color: string;
  accent: string;
  radius: number;
  applyPoison?: boolean;
  isAutoAttack?: boolean;
}

interface PropItem {
  kind: 'tree' | 'crate' | 'rock' | 'pillar' | 'banner' | 'campfire';
  gx: number;
  gy: number;
  x: number;
  y: number;
  solid: boolean;
}

interface EnemyEntity {
  id: string;
  name: string;
  kind: TargetEntityKind;
  packId: number;
  x: number;
  y: number;
  gx: number;
  gy: number;
  homeGx: number;
  homeGy: number;
  patrolTarget: GridPos | null;
  patrolWaitTimer: number;
  path: GridPos[];
  pathRecalcTimer: number;
  state: 'ALIVE' | 'DYING' | 'DEAD' | 'SPAWNING';
  deathAnimTimer: number;
  respawnTimer: number;
  spawnAnimTimer: number;
  footRadius: number;
  hitRadius: number;
  angle: number;
  facingRight: boolean;
  moving: boolean;
  attackAnim: number;
  hitFlash: number;
  hp: number;
  maxHp: number;
  aggroed: boolean;
  aggroTarget: 'player';
  playerThreat: number;
  tauntTimer: number;
  slowTimer: number;
  /** Remaining duration of active visual tether from Guardião's Correntes de Chumbo */
  chainedTimer: number;
  stunTimer: number;
  poisonTimer: number;
  poisonTickAcc: number;
  poisonDmg: number;
  bleedTimer: number;
  bleedTickAcc: number;
  bleedDmg: number;
  drainTimer: number;
  drainTickAcc: number;
  drainDmg: number;
  voidCurseTimer: number;
  ruinLinkTimer: number;
  ruinLinkRole: 'none' | 'primary' | 'secondary';
  ruinLinkGroupId: number;
  meleeTimer: number;
  meleeWindup: MeleeWindup | null;
}

const MOB_DEATH_DURATION = 0.45;
const MOB_RESPAWN_DURATION = 12.0;
const MOB_SPAWN_DURATION = 0.55;

// Upgraded 32×32 Warspear-style tile resolution (42×28 = 1344×896 world px)
const TILE = 32;
const WORLD_SCALE = 2; // relative to former 16px grid so speed & radii feel identical
const GRID_COLS = 42;
const GRID_ROWS = 28;
const WORLD_W = GRID_COLS * TILE; // 1344
const WORLD_H = GRID_ROWS * TILE; // 896

const PLAYER_FOOT_R = 14;
const MOB_FOOT_R = 13;
const SPEED_SCALE = 0.42 * WORLD_SCALE;
const TREE_GCD_COLOR = '#F59E0B';
const TAUNT_SHOUT_RADIUS = 96 * WORLD_SCALE; // 192px (6 tiles)
const LEAD_CHAINS_RANGE = 112 * WORLD_SCALE; // 224px (7 tiles)
const MOB_AGGRO_RADIUS = 76 * WORLD_SCALE;
const MOB_SOCIAL_PULL_RADIUS = 92 * WORLD_SCALE;
const MOB_LEASH_RADIUS = 230 * WORLD_SCALE;
const NPC_INTERACT_RADIUS = 36 * WORLD_SCALE;
const ACTION_FALLBACK_RANGE = 130 * WORLD_SCALE;

// Guild Outpost courtyard zone (North / Center-Left)
const OUTPOST_MIN_X = 3;
const OUTPOST_MAX_X = 16;
const OUTPOST_MIN_Y = 3;
const OUTPOST_MAX_Y = 12;
const NPC_TILE: GridPos = { gx: 10, gy: 7 };
const PLAYER_SPAWN_TILE: GridPos = { gx: 10, gy: 10 };

// Hostile Raider Camp zone (South / Bottom-Right)
const CAMPFIRE_TILE: GridPos = { gx: 31, gy: 20 };

const OUTPOST_TORCHES: Vec2[] = [
  { x: 6 * TILE + 16, y: 2 * TILE + 20 },
  { x: 10 * TILE + 16, y: 2 * TILE + 20 },
  { x: 14 * TILE + 16, y: 2 * TILE + 20 },
];

const DIRS_8: Array<{ dx: number; dy: number; cost: number }> = [
  { dx: 1, dy: 0, cost: 1 },
  { dx: -1, dy: 0, cost: 1 },
  { dx: 0, dy: 1, cost: 1 },
  { dx: 0, dy: -1, cost: 1 },
  { dx: 1, dy: 1, cost: Math.SQRT2 },
  { dx: -1, dy: 1, cost: Math.SQRT2 },
  { dx: 1, dy: -1, cost: Math.SQRT2 },
  { dx: -1, dy: -1, cost: Math.SQRT2 },
];

function tileKey(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

function isInGrid(gx: number, gy: number): boolean {
  return gx >= 0 && gx < GRID_COLS && gy >= 0 && gy < GRID_ROWS;
}

function tileToWorld(gx: number, gy: number): Vec2 {
  return {
    x: gx * TILE + TILE / 2,
    y: gy * TILE + TILE / 2,
  };
}

function worldToTile(px: number, py: number): GridPos {
  return {
    gx: clamp(Math.floor(px / TILE), 0, GRID_COLS - 1),
    gy: clamp(Math.floor(py / TILE), 0, GRID_ROWS - 1),
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function octileHeuristic(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  const min = Math.min(dx, dy);
  const max = Math.max(dx, dy);
  return min * Math.SQRT2 + (max - min);
}

function reconstructPath(cameFrom: Map<string, GridPos>, end: GridPos, startK: string): GridPos[] {
  const path: GridPos[] = [];
  let cur: GridPos | undefined = end;
  while (cur && tileKey(cur.gx, cur.gy) !== startK) {
    path.push(cur);
    cur = cameFrom.get(tileKey(cur.gx, cur.gy));
  }
  path.reverse();
  return path;
}

function findGridPath(start: GridPos, goal: GridPos, blocked: Set<string>): GridPos[] {
  const startK = tileKey(start.gx, start.gy);
  const goalK = tileKey(goal.gx, goal.gy);
  if (startK === goalK) return [];

  const open: GridPos[] = [{ gx: start.gx, gy: start.gy }];
  const inOpen = new Set<string>([startK]);
  const closed = new Set<string>();
  const cameFrom = new Map<string, GridPos>();
  const gScore = new Map<string, number>([[startK, 0]]);
  const fScore = new Map<string, number>([[startK, octileHeuristic(start.gx, start.gy, goal.gx, goal.gy)]]);

  let bestNode: GridPos = start;
  let bestDist = Math.hypot(goal.gx - start.gx, goal.gy - start.gy);
  let bestG = 0;
  let iterations = 0;

  while (open.length > 0 && iterations < 1200) {
    iterations++;
    let bestIdx = 0;
    let lowestF = fScore.get(tileKey(open[0].gx, open[0].gy)) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(tileKey(open[i].gx, open[i].gy)) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        bestIdx = i;
      }
    }

    const current = open.splice(bestIdx, 1)[0];
    const currentK = tileKey(current.gx, current.gy);
    inOpen.delete(currentK);

    if (currentK === goalK) {
      return reconstructPath(cameFrom, current, startK);
    }

    closed.add(currentK);

    const curG = gScore.get(currentK) ?? Infinity;
    const dGoal = Math.hypot(goal.gx - current.gx, goal.gy - current.gy);
    if (dGoal < bestDist - 0.001 || (Math.abs(dGoal - bestDist) <= 0.001 && curG < bestG)) {
      bestDist = dGoal;
      bestNode = current;
      bestG = curG;
    }

    for (const dir of DIRS_8) {
      const nx = current.gx + dir.dx;
      const ny = current.gy + dir.dy;
      if (!isInGrid(nx, ny)) continue;

      const nk = tileKey(nx, ny);
      if (closed.has(nk) || blocked.has(nk)) continue;

      if (dir.dx !== 0 && dir.dy !== 0) {
        if (blocked.has(tileKey(current.gx + dir.dx, current.gy))) continue;
        if (blocked.has(tileKey(current.gx, current.gy + dir.dy))) continue;
      }

      const tentativeG = curG + dir.cost;
      const prevG = gScore.get(nk) ?? Infinity;
      if (tentativeG < prevG) {
        cameFrom.set(nk, current);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + octileHeuristic(nx, ny, goal.gx, goal.gy));
        if (!inOpen.has(nk)) {
          open.push({ gx: nx, gy: ny });
          inOpen.add(nk);
        }
      }
    }
  }

  if (tileKey(bestNode.gx, bestNode.gy) === startK) return [];
  return reconstructPath(cameFrom, bestNode, startK);
}

function isInOutpost(gx: number, gy: number): boolean {
  return gx >= OUTPOST_MIN_X && gx <= OUTPOST_MAX_X && gy >= OUTPOST_MIN_Y && gy <= OUTPOST_MAX_Y;
}

function isInCamp(gx: number, gy: number): boolean {
  const dx = (gx - 31) / 8.5;
  const dy = (gy - 20) / 5.5;
  return dx * dx + dy * dy <= 1.0;
}

function isTrailTile(gx: number, gy: number): boolean {
  if (gy >= 12 && gy <= 15 && gx >= 9 && gx <= 12) return true;
  if (gy >= 14 && gy <= 16 && gx >= 11 && gx <= 19) return true;
  if (gy >= 15 && gy <= 17 && gx >= 17 && gx <= 26) return true;
  return false;
}

function createRaider(id: string, name: string, gx: number, gy: number, packId: number): EnemyEntity {
  const pos = tileToWorld(gx, gy);
  return {
    id,
    name,
    kind: 'mob',
    packId,
    x: pos.x,
    y: pos.y,
    gx,
    gy,
    homeGx: gx,
    homeGy: gy,
    patrolTarget: null,
    patrolWaitTimer: 1.5 + Math.random() * 2.5,
    path: [],
    pathRecalcTimer: 0,
    state: 'ALIVE',
    deathAnimTimer: 0,
    respawnTimer: 0,
    spawnAnimTimer: 0,
    footRadius: MOB_FOOT_R,
    hitRadius: 28,
    angle: Math.PI / 2,
    facingRight: Math.random() > 0.5,
    moving: false,
    attackAnim: 0,
    hitFlash: 0,
    hp: 380,
    maxHp: 380,
    aggroed: false,
    aggroTarget: 'player',
    playerThreat: 0,
    tauntTimer: 0,
    slowTimer: 0,
    chainedTimer: 0,
    stunTimer: 0,
    poisonTimer: 0,
    poisonTickAcc: 0,
    poisonDmg: 0,
    bleedTimer: 0,
    bleedTickAcc: 0,
    bleedDmg: 0,
    drainTimer: 0,
    drainTickAcc: 0,
    drainDmg: 0,
    voidCurseTimer: 0,
    ruinLinkTimer: 0,
    ruinLinkRole: 'none',
    ruinLinkGroupId: 0,
    meleeTimer: 0.9 + Math.random() * 0.6,
    meleeWindup: null,
  };
}

function createRaiderPack(): EnemyEntity[] {
  return [
    // Pack 1: Camp Entrance Sentries (2 mobs)
    createRaider('raider_1', 'Saqueador Goblin', 26, 17, 1),
    createRaider('raider_2', 'Batedor Goblin', 27, 20, 1),
    // Pack 2: Campfire Trio (3 mobs — total 5 mobs so max 3 chain cap is clearly observable!)
    createRaider('raider_3', 'Saqueador Goblin', 30, 18, 2),
    createRaider('raider_4', 'Assaltante Goblin', 34, 19, 2),
    createRaider('raider_5', 'Brutamonte Goblin', 32, 23, 2),
  ];
}

export class TacticalCombatEngine {
  private displayCanvas: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;
  private bufferCanvas: HTMLCanvasElement;
  private bctx: CanvasRenderingContext2D;
  private mapCacheCanvas: HTMLCanvasElement;
  private atlas: PixelSpriteAtlas;
  private onSnapshot: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private snapshotTimer = 0;
  private worldTime = 0;

  // Dynamic crisp integer-zoom viewport
  private viewWidth = 1280;
  private viewHeight = 720;
  private pixelZoom = 2;
  private internalW = 640;
  private internalH = 360;
  private drawX = 0;
  private drawY = 0;
  private drawW = 1280;
  private drawH = 720;

  // Smooth camera in world pixel coordinates (snapped to integers at draw time)
  private camX = 0;
  private camY = 0;

  // Screen shake & hitstop
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private screenShakeEnabled = true;

  // World static layout
  private props: PropItem[] = [];
  private staticBlocked = new Set<string>();

  // NPC & Contract state
  private npcPos: Vec2 = tileToWorld(NPC_TILE.gx, NPC_TILE.gy);
  private pendingNpcTalk = false;
  private dialogOpen = false;
  private contractStatus: ContractStatus = 'AVAILABLE';
  private contractKills = 0;
  private gold = 0;
  private echoes = 0;
  private completionToast: string | null = null;
  private completionToastTimer = 0;

  // Input & A* pathfinding state
  private mouseScreen: Vec2 = { x: 200, y: 360 };
  private mouseWorld: Vec2 = { x: 320, y: 320 };
  private playerPath: GridPos[] = [];
  private pathGoalTile: GridPos | null = null;
  private selectedTargetId: string | null = null;
  private lastTrackedTargetTile: GridPos | null = null;
  private lastDisplayedTargetId: string | null = null;
  private autoAttackTimer = 0;

  // Game state
  private phase: GamePhase = 'MENU';
  private classId: ClassId = 'guardian';
  private buildId: BuildId = 'bastiao';

  // Player state
  private player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: Math.PI / 2,
    facingRight: true,
    moving: false,
    attackAnim: 0,
    hp: 1350,
    maxHp: 1350,
    energy: 100,
    maxEnergy: 100,
    alive: true,
    aegisTimer: 0,
    vowTimer: 0,
    thornsTimer: 0,
    poisonWeaponTimer: 0,
    invisibleTimer: 0,
    regenTickAcc: 0,
    sanctuaryTickAcc: 0,
    hitFlash: 0,
  };

  // Generic enemy targets array (5 Saqueadores)
  private targets: EnemyEntity[] = [];
  private nextLinkGroupId = 1;

  private cooldowns: Record<SkillId, number> = createEmptySkillRecord(0);
  private treeGcdRemaining = 0;
  private insufficientEnergySkill: SkillId | null = null;
  private insufficientEnergyTimer = 0;

  // Pixelated VFX & combat entity arrays
  private floatingTexts: FloatingText[] = [];
  private particles: PixelParticle[] = [];
  private rings: PixelRing[] = [];
  private slashes: PixelSlash[] = [];
  private beams: PixelBeam[] = [];
  private cracks: FloorCrack[] = [];
  private groundZones: GroundZone[] = [];
  private projectiles: SpellProjectile[] = [];

  private stats: FightStats = {
    elapsedSec: 0,
    physicalDamageDealt: 0,
    magicDamageDealt: 0,
    damageMitigated: 0,
    healingReceived: 0,
    echoesUsed: 0,
    mobsDefeated: 0,
    telegraphsInterrupted: 0,
  };

  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handleContextMenuBound: (e: MouseEvent) => void;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snapshot: HudSnapshot) => void) {
    this.displayCanvas = canvas;
    const dctx = canvas.getContext('2d', { alpha: false });
    if (!dctx) throw new Error('Could not acquire 2D canvas context');
    this.displayCtx = dctx;
    this.displayCtx.imageSmoothingEnabled = false;

    this.bufferCanvas = document.createElement('canvas');
    this.bufferCanvas.width = this.internalW;
    this.bufferCanvas.height = this.internalH;
    this.bctx = this.bufferCanvas.getContext('2d', { alpha: false })!;
    this.bctx.imageSmoothingEnabled = false;

    this.atlas = getSpriteAtlas();
    this.buildWorldLayout();
    this.mapCacheCanvas = this.bakeWorldTerrain();
    this.onSnapshot = onSnapshot;

    this.handleResizeBound = () => this.resize();
    this.handleKeyDownBound = (e) => this.onKeyDown(e);
    this.handlePointerMoveBound = (e) => this.onPointerMove(e);
    this.handlePointerDownBound = (e) => this.onPointerDown(e);
    this.handleContextMenuBound = (e) => e.preventDefault();

    this.resetWorld('MENU', false);
    this.resize();
    this.bindEvents();
    this.emitSnapshot(true);
    this.startLoop();
  }

  private buildWorldLayout(): void {
    this.props = [];
    this.staticBlocked = new Set<string>();

    for (let x = 0; x < GRID_COLS; x++) {
      this.staticBlocked.add(tileKey(x, 0));
      this.staticBlocked.add(tileKey(x, 1));
      this.staticBlocked.add(tileKey(x, GRID_ROWS - 1));
    }
    for (let y = 0; y < GRID_ROWS; y++) {
      this.staticBlocked.add(tileKey(0, y));
      this.staticBlocked.add(tileKey(GRID_COLS - 1, y));
    }

    for (let x = OUTPOST_MIN_X; x <= OUTPOST_MAX_X; x++) {
      this.staticBlocked.add(tileKey(x, 2));
    }
    for (let y = 3; y <= 11; y++) {
      this.staticBlocked.add(tileKey(2, y));
      this.staticBlocked.add(tileKey(17, y));
    }

    this.staticBlocked.add(tileKey(NPC_TILE.gx, NPC_TILE.gy));

    const addProp = (kind: PropItem['kind'], gx: number, gy: number, solid = true) => {
      const pos = tileToWorld(gx, gy);
      this.props.push({ kind, gx, gy, x: pos.x, y: pos.y, solid });
      if (solid) this.staticBlocked.add(tileKey(gx, gy));
    };

    // Guild Outpost props
    addProp('pillar', 3, 3);
    addProp('pillar', 16, 3);
    addProp('pillar', 3, 12);
    addProp('pillar', 16, 12);
    addProp('banner', 8, 3, false);
    addProp('banner', 12, 3, false);
    addProp('crate', 4, 5);
    addProp('crate', 5, 5);
    addProp('crate', 4, 6);
    addProp('crate', 15, 6);
    addProp('crate', 15, 7);
    addProp('crate', 14, 11);

    // Hostile Camp centerpiece
    addProp('campfire', CAMPFIRE_TILE.gx, CAMPFIRE_TILE.gy, true);
    addProp('crate', 35, 17, true);
    addProp('crate', 29, 23, true);

    const treeCoords: Array<[number, number]> = [
      [1, 14], [1, 18], [1, 22], [2, 25], [5, 25], [9, 25], [14, 25], [19, 25],
      [23, 25], [28, 26], [34, 26], [39, 25], [40, 22], [40, 17], [40, 12],
      [40, 7], [38, 3], [33, 2], [27, 2], [22, 3], [19, 2],
      [20, 6], [22, 8], [25, 6], [29, 5], [34, 6], [36, 9], [31, 10], [26, 10],
      [20, 11], [23, 12], [29, 13], [35, 13],
      [4, 16], [6, 19], [4, 21], [8, 22], [12, 21], [16, 22], [18, 20],
      [39, 19], [39, 23], [22, 22],
    ];
    for (const [gx, gy] of treeCoords) {
      if (!isInOutpost(gx, gy) && !isTrailTile(gx, gy) && !isInCamp(gx, gy)) {
        addProp('tree', gx, gy, true);
      }
    }

    const rockCoords: Array<[number, number]> = [
      [15, 19], [20, 19], [22, 14], [28, 15], [36, 15], [37, 22], [25, 23], [13, 17], [6, 15],
    ];
    for (const [gx, gy] of rockCoords) {
      if (!isTrailTile(gx, gy) && !isInOutpost(gx, gy)) {
        addProp('rock', gx, gy, true);
      }
    }
  }

  /** Pre-renders the 42×28 (1344×896 px) open-world map with stone curbs, dirt feathers, and cast wall/prop shadows. */
  private bakeWorldTerrain(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = WORLD_W;
    c.height = WORLD_H;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#0c130f';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 1. Base terrain pass
    for (let gy = 0; gy < GRID_ROWS; gy++) {
      for (let gx = 0; gx < GRID_COLS; gx++) {
        const tx = gx * TILE;
        const ty = gy * TILE;
        const hash = Math.abs((gx * 73 + gy * 37 + gx * gy * 11) % 100);

        if (isInOutpost(gx, gy)) {
          let variant = 0;
          if (Math.hypot(gx - NPC_TILE.gx, gy - NPC_TILE.gy) < 2.2 && (gx + gy) % 2 === 0) {
            variant = 4; // Guild sanctum crest slab
          } else if (hash < 18) {
            variant = 1;
          } else if (hash < 34) {
            variant = 2;
          } else if (hash < 50) {
            variant = 3;
          }
          ctx.drawImage(this.atlas.tiles.floors[variant], tx, ty);
        } else if (isTrailTile(gx, gy)) {
          ctx.drawImage(this.atlas.tiles.trail[(gx + gy + (hash % 3)) % 3], tx, ty);
        } else if (isInCamp(gx, gy)) {
          const dv = hash < 26 ? 1 : hash < 52 ? 2 : hash < 76 ? 3 : 0;
          ctx.drawImage(this.atlas.tiles.dirt[dv], tx, ty);
        } else {
          const gv = hash < 26 ? 1 : hash < 52 ? 2 : hash < 72 ? 3 : 0;
          ctx.drawImage(this.atlas.tiles.grass[gv], tx, ty);
        }
      }
    }

    // 2. Autotiled stone curbs, soft dirt feathers, and camp perimeter blending
    for (let gy = 1; gy < GRID_ROWS - 1; gy++) {
      for (let gx = 1; gx < GRID_COLS - 1; gx++) {
        const tx = gx * TILE;
        const ty = gy * TILE;

        // Guild Outpost south edge stone curb trim
        if (isInOutpost(gx, gy) && !isInOutpost(gx, gy + 1)) {
          if (!isTrailTile(gx, gy + 1)) {
            ctx.fillStyle = '#47445e';
            ctx.fillRect(tx, ty + TILE - 4, TILE, 2);
            ctx.fillStyle = '#15141f';
            ctx.fillRect(tx, ty + TILE - 2, TILE, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.34)';
            ctx.fillRect(tx, ty + TILE, TILE, 5);
          } else {
            // Threshold stone step into the cobbled trail
            ctx.fillStyle = '#5c5873';
            ctx.fillRect(tx + 2, ty + TILE - 3, TILE - 4, 3);
          }
        }

        // Cobbled trail curbs against grass/dirt
        if (isTrailTile(gx, gy)) {
          if (!isTrailTile(gx, gy - 1) && !isInOutpost(gx, gy - 1)) {
            ctx.fillStyle = '#241d19';
            ctx.fillRect(tx, ty, TILE, 3);
            ctx.fillStyle = '#595054';
            ctx.fillRect(tx + 2, ty + 1, 10, 2);
            ctx.fillRect(tx + 18, ty + 1, 11, 2);
          }
          if (!isTrailTile(gx, gy + 1) && !isInCamp(gx, gy + 1)) {
            ctx.fillStyle = '#241d19';
            ctx.fillRect(tx, ty + TILE - 3, TILE, 3);
            ctx.fillStyle = '#3d373b';
            ctx.fillRect(tx + 3, ty + TILE - 3, 12, 2);
            ctx.fillRect(tx + 19, ty + TILE - 3, 10, 2);
          }
          if (!isTrailTile(gx - 1, gy) && !isInOutpost(gx - 1, gy) && !isInCamp(gx - 1, gy)) {
            ctx.fillStyle = '#241d19';
            ctx.fillRect(tx, ty, 3, TILE);
          }
          if (!isTrailTile(gx + 1, gy) && !isInOutpost(gx + 1, gy) && !isInCamp(gx + 1, gy)) {
            ctx.fillStyle = '#241d19';
            ctx.fillRect(tx + TILE - 3, ty, 3, TILE);
          }
        }

        // Soft grass-to-dirt dither along hostile camp rim
        if (isInCamp(gx, gy)) {
          const dirtRim = 'rgba(28, 43, 33, 0.55)';
          if (!isInCamp(gx, gy - 1) && !isTrailTile(gx, gy - 1)) {
            for (let x = 0; x < TILE; x += 6) {
              ctx.fillStyle = dirtRim;
              ctx.fillRect(tx + x, ty, 4, 4);
              ctx.fillRect(tx + x + 1, ty + 4, 2, 2);
            }
          }
          if (!isInCamp(gx, gy + 1)) {
            for (let x = 2; x < TILE; x += 6) {
              ctx.fillStyle = dirtRim;
              ctx.fillRect(tx + x, ty + TILE - 4, 4, 4);
            }
          }
          if (!isInCamp(gx - 1, gy) && !isTrailTile(gx - 1, gy)) {
            for (let y = 0; y < TILE; y += 6) {
              ctx.fillStyle = dirtRim;
              ctx.fillRect(tx, ty + y, 4, 4);
            }
          }
          if (!isInCamp(gx + 1, gy)) {
            for (let y = 2; y < TILE; y += 6) {
              ctx.fillStyle = dirtRim;
              ctx.fillRect(tx + TILE - 4, ty + y, 4, 4);
            }
          }
        }

        // Cast ground shadows from Guild Outpost north & west walls (top-left light source)
        if (isInOutpost(gx, gy) && gy === OUTPOST_MIN_Y) {
          ctx.fillStyle = 'rgba(8, 6, 12, 0.42)';
          ctx.fillRect(tx, ty, TILE, 10);
          ctx.fillStyle = 'rgba(8, 6, 12, 0.2)';
          ctx.fillRect(tx, ty + 10, TILE, 5);
        }
        if (isInOutpost(gx, gy) && gx === OUTPOST_MIN_X) {
          ctx.fillStyle = 'rgba(8, 6, 12, 0.36)';
          ctx.fillRect(tx, ty, 9, TILE);
          ctx.fillStyle = 'rgba(8, 6, 12, 0.16)';
          ctx.fillRect(tx + 9, ty, 4, TILE);
        }
      }
    }

    // 3. North Guild Outpost stone wall face + top parapet
    for (let gx = OUTPOST_MIN_X - 1; gx <= OUTPOST_MAX_X + 1; gx++) {
      const x = gx * TILE;
      ctx.drawImage(this.atlas.tiles.wallTop, x, TILE + 8);
      ctx.drawImage(this.atlas.tiles.wallFaces[gx % 3], x, 2 * TILE);
    }

    // Side parapet walls framing Guild Outpost courtyard
    for (let gy = 3; gy <= 11; gy++) {
      const y = gy * TILE;
      ctx.drawImage(this.atlas.tiles.wallFaces[0], 2 * TILE, y, TILE, TILE);
      ctx.fillStyle = '#575575';
      ctx.fillRect(2 * TILE + 26, y, 6, TILE);
      ctx.fillStyle = '#171621';
      ctx.fillRect(2 * TILE + 30, y, 2, TILE);

      ctx.drawImage(this.atlas.tiles.wallFaces[1], 17 * TILE, y, TILE, TILE);
      ctx.fillStyle = '#1a1926';
      ctx.fillRect(17 * TILE, y, 6, TILE);
      ctx.fillStyle = '#575575';
      ctx.fillRect(17 * TILE + 6, y, 2, TILE);
    }

    // Subtle dark scorched ring around campfire
    const cf = tileToWorld(CAMPFIRE_TILE.gx, CAMPFIRE_TILE.gy);
    ctx.fillStyle = 'rgba(18, 12, 10, 0.45)';
    ctx.fillRect(cf.x - 32, cf.y - 22, 64, 46);
    ctx.fillStyle = 'rgba(18, 12, 10, 0.25)';
    ctx.fillRect(cf.x - 42, cf.y - 16, 84, 34);

    // Subtle outer forest vignette border
    ctx.fillStyle = '#09070d';
    ctx.fillRect(0, 0, WORLD_W, 18);
    ctx.fillRect(0, WORLD_H - 18, WORLD_W, 18);
    ctx.fillRect(0, 0, 14, WORLD_H);
    ctx.fillRect(WORLD_W - 14, 0, 14, WORLD_H);

    return c;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    this.displayCanvas.addEventListener('pointermove', this.handlePointerMoveBound);
    this.displayCanvas.addEventListener('pointerdown', this.handlePointerDownBound);
    this.displayCanvas.addEventListener('contextmenu', this.handleContextMenuBound);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    this.displayCanvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.displayCanvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.displayCanvas.removeEventListener('contextmenu', this.handleContextMenuBound);
  }

  /**
   * Computes an exact integer pixel zoom so 32x32 tiles stay razor-sharp on all displays
   * without stretching a tiny low-res buffer across large monitors.
   */
  private resize(): void {
    const parent = this.displayCanvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewWidth = Math.max(320, width);
    this.viewHeight = Math.max(240, height);
    this.displayCanvas.width = Math.floor(this.viewWidth * dpr);
    this.displayCanvas.height = Math.floor(this.viewHeight * dpr);
    this.displayCanvas.style.width = `${this.viewWidth}px`;
    this.displayCanvas.style.height = `${this.viewHeight}px`;
    this.displayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.displayCtx.imageSmoothingEnabled = false;

    // Portrait 9:16 integer pixel zoom: 1x on compact phones / 405x720 desktop frame, 2x on larger portrait screens (>= 540px wide)
    if (this.viewWidth >= 540) {
      this.pixelZoom = 2;
    } else {
      this.pixelZoom = 1;
    }

    const rawInternalW = Math.ceil(this.viewWidth / this.pixelZoom);
    const rawInternalH = Math.ceil(this.viewHeight / this.pixelZoom);
    this.internalW = Math.min(WORLD_W, rawInternalW);
    this.internalH = Math.min(WORLD_H, rawInternalH);

    this.bufferCanvas.width = this.internalW;
    this.bufferCanvas.height = this.internalH;
    this.bctx.imageSmoothingEnabled = false;

    this.drawW = this.internalW * this.pixelZoom;
    this.drawH = this.internalH * this.pixelZoom;
    this.drawX = Math.floor((this.viewWidth - this.drawW) / 2);
    this.drawY = Math.floor((this.viewHeight - this.drawH) / 2);

    this.camX = clamp(this.camX, 0, Math.max(0, WORLD_W - this.internalW));
    this.camY = clamp(this.camY, 0, Math.max(0, WORLD_H - this.internalH));
    this.updateMouseWorld();
  }

  private screenToWorld(sx: number, sy: number): Vec2 {
    const localX = ((sx - this.drawX) / Math.max(1, this.drawW)) * this.internalW;
    const localY = ((sy - this.drawY) / Math.max(1, this.drawH)) * this.internalH;
    return {
      x: localX + Math.round(this.camX),
      y: localY + Math.round(this.camY),
    };
  }

  private updateMouseWorld(): void {
    this.mouseWorld = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
  }

  // ==================== TARGETING & LIMIT HELPERS ====================

  private getLivingTargets(): EnemyEntity[] {
    return this.targets.filter((t) => (t.state === 'ALIVE' || t.state === 'SPAWNING') && t.hp > 0);
  }

  private getSelectedTarget(): EnemyEntity | null {
    if (!this.selectedTargetId) return null;
    const found = this.targets.find(
      (t) => t.id === this.selectedTargetId && (t.state === 'ALIVE' || t.state === 'SPAWNING') && t.hp > 0
    );
    if (!found) {
      this.selectedTargetId = null;
      this.lastTrackedTargetTile = null;
      return null;
    }
    return found;
  }

  private getNearestLivingTarget(fromX: number, fromY: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = Infinity;
    for (const t of this.targets) {
      if (t.hp <= 0) continue;
      const d = dist(fromX, fromY, t.x, t.y);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  /**
   * Selects targets within range obeying explicit per-entity limits (e.g. { mob: 3, player: 0 }).
   * Prioritizes `primary` if eligible and within range, then fills remaining slots by proximity.
   */
  private selectTargetsByLimits(
    primary: EnemyEntity | null,
    originX: number,
    originY: number,
    radius: number,
    limits: TargetLimits
  ): EnemyEntity[] {
    const remaining: TargetLimits = { ...limits };
    const selected: EnemyEntity[] = [];
    const chosenIds = new Set<string>();

    if (
      primary &&
      primary.hp > 0 &&
      remaining[primary.kind] > 0 &&
      dist(originX, originY, primary.x, primary.y) <= radius + primary.footRadius
    ) {
      selected.push(primary);
      chosenIds.add(primary.id);
      remaining[primary.kind] -= 1;
    }

    const candidates = this.getLivingTargets()
      .filter(
        (t) =>
          !chosenIds.has(t.id) &&
          remaining[t.kind] > 0 &&
          dist(originX, originY, t.x, t.y) <= radius + t.footRadius
      )
      .sort((a, b) => dist(originX, originY, a.x, a.y) - dist(originX, originY, b.x, b.y));

    for (const cand of candidates) {
      if (remaining[cand.kind] <= 0) continue;
      selected.push(cand);
      chosenIds.add(cand.id);
      remaining[cand.kind] -= 1;
    }

    return selected;
  }

  private getActionTarget(): EnemyEntity | null {
    const sel = this.getSelectedTarget();
    if (sel) return sel;
    const nearest = this.getNearestLivingTarget(this.player.x, this.player.y);
    if (nearest && dist(this.player.x, this.player.y, nearest.x, nearest.y) <= ACTION_FALLBACK_RANGE) {
      return nearest;
    }
    return null;
  }

  private getTargetAtPoint(wx: number, wy: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = Infinity;
    for (const t of this.targets) {
      if (t.hp <= 0) continue;
      const d = dist(wx, wy, t.x, t.y - 16);
      if (d <= t.hitRadius && d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  private isPointOnNpc(wx: number, wy: number): boolean {
    return dist(wx, wy, this.npcPos.x, this.npcPos.y - 18) <= 30;
  }

  private buildBlockedSet(ignoreEnemyId?: string, includePlayerTile = false): Set<string> {
    const blocked = new Set<string>(this.staticBlocked);
    for (const t of this.targets) {
      if (t.state === 'DYING' || t.state === 'DEAD' || t.hp <= 0 || t.id === ignoreEnemyId) continue;
      blocked.add(tileKey(t.gx, t.gy));
    }
    if (includePlayerTile) {
      const pt = worldToTile(this.player.x, this.player.y);
      blocked.add(tileKey(pt.gx, pt.gy));
    }
    return blocked;
  }

  private computePathToFloor(goal: GridPos): void {
    const start = worldToTile(this.player.x, this.player.y);
    const blocked = this.buildBlockedSet();
    this.playerPath = findGridPath(start, goal, blocked);
    this.pathGoalTile = this.playerPath.length > 0 ? this.playerPath[this.playerPath.length - 1] : null;
  }

  private computePathAdjacentToTile(goalTile: GridPos, ignoreEnemyId?: string): void {
    const start = worldToTile(this.player.x, this.player.y);
    const blocked = this.buildBlockedSet(ignoreEnemyId);
    const startK = tileKey(start.gx, start.gy);

    if (Math.max(Math.abs(start.gx - goalTile.gx), Math.abs(start.gy - goalTile.gy)) <= 1) {
      this.playerPath = [];
      this.pathGoalTile = null;
      return;
    }

    const candidates: GridPos[] = [];
    for (const dir of DIRS_8) {
      const gx = goalTile.gx + dir.dx;
      const gy = goalTile.gy + dir.dy;
      if (!isInGrid(gx, gy)) continue;
      if (!blocked.has(tileKey(gx, gy)) || tileKey(gx, gy) === startK) {
        candidates.push({ gx, gy });
      }
    }
    candidates.sort(
      (a, b) => Math.hypot(a.gx - start.gx, a.gy - start.gy) - Math.hypot(b.gx - start.gx, b.gy - start.gy)
    );

    let bestPath: GridPos[] | null = null;
    let bestGoal: GridPos | null = null;
    for (const cand of candidates) {
      const p = findGridPath(start, cand, blocked);
      if (p.length > 0 && (bestPath === null || p.length < bestPath.length)) {
        const last = p[p.length - 1];
        if (last.gx === cand.gx && last.gy === cand.gy) {
          bestPath = p;
          bestGoal = last;
        } else if (bestPath === null) {
          bestPath = p;
          bestGoal = last;
        }
      }
    }

    if (bestPath && bestGoal) {
      this.playerPath = bestPath;
      this.pathGoalTile = bestGoal;
    } else {
      const fallback = findGridPath(start, goalTile, blocked);
      this.playerPath = fallback;
      this.pathGoalTile = fallback.length > 0 ? fallback[fallback.length - 1] : null;
    }
  }

  private lockTarget(target: EnemyEntity, withRing = true): void {
    this.selectedTargetId = target.id;
    this.lastDisplayedTargetId = target.id;
    this.pendingNpcTalk = false;
    this.dialogOpen = false;
    this.computePathAdjacentToTile({ gx: target.gx, gy: target.gy });
    this.lastTrackedTargetTile = { gx: target.gx, gy: target.gy };
    if (withRing) {
      this.spawnRing(target.x, target.y, target.footRadius + 14, '#F43F5E', 0.28, 2);
    }
  }

  // ==================== PUBLIC API ====================

  private getEffectiveMaxHp(classId: ClassId = this.classId, buildId: BuildId = this.buildId): number {
    return Math.round(BUILDS[buildId].maxHp * CLASSES[classId].hpMult);
  }

  private getEffectiveEnergyRegen(): number {
    return BUILDS[this.buildId].energyRegen + CLASSES[this.classId].energyRegenBonus;
  }

  private getEffectiveMoveSpeed(): number {
    return BUILDS[this.buildId].moveSpeed * CLASSES[this.classId].moveMult;
  }

  public openMainMenu(): void {
    this.dialogOpen = false;
    this.phase = 'MENU';
    this.emitSnapshot(true);
  }

  public openClassSelect(): void {
    sfx.unlock();
    this.dialogOpen = false;
    this.phase = 'CLASS_SELECT';
    this.emitSnapshot(true);
  }

  public startFight(classId?: ClassId): void {
    sfx.unlock();
    if (classId) this.classId = classId;
    this.resetWorld('PLAYING', false);
  }

  public restartFight(): void {
    sfx.unlock();
    this.resetWorld('PLAYING', true);
  }

  public respawnDeadMobsNow(): void {
    let count = 0;
    for (const enemy of this.targets) {
      if (enemy.state === 'DEAD' || enemy.state === 'DYING') {
        this.spawnMobAtHome(enemy);
        count++;
      }
    }
    if (count > 0) {
      sfx.buildSwitch();
      this.emitSnapshot(true);
    }
  }

  public toggleScreenShake(): boolean {
    this.screenShakeEnabled = !this.screenShakeEnabled;
    if (!this.screenShakeEnabled) this.shakeTime = 0;
    this.emitSnapshot(true);
    return this.screenShakeEnabled;
  }

  public acceptContract(): void {
    if (this.contractStatus !== 'AVAILABLE') return;
    sfx.unlock();
    sfx.taunt();
    this.contractStatus = 'ACTIVE';
    this.dialogOpen = false;
    this.spawnRing(this.npcPos.x, this.npcPos.y, 44, '#F59E0B', 0.36, 2);
    this.spawnFloatingText(this.npcPos.x, this.npcPos.y - 46, 'CONTRATO ACEITO!', '#FDE047', 8);
    this.emitSnapshot(true);
  }

  public turnInContract(): void {
    if (this.contractStatus !== 'READY_TO_TURN_IN') return;
    sfx.unlock();
    sfx.victory();
    this.contractStatus = 'COMPLETED';
    this.gold += CONTRACT_REWARD_GOLD;
    this.echoes += CONTRACT_REWARD_ECHOES;
    this.dialogOpen = false;
    this.completionToast = `Contrato concluído! +${CONTRACT_REWARD_GOLD} Ouro · +${CONTRACT_REWARD_ECHOES} Ecos`;
    this.completionToastTimer = 5.0;
    this.spawnRing(this.player.x, this.player.y, 64, '#FACC15', 0.5, 3);
    this.spawnParticles(this.player.x, this.player.y - 18, '#FDE047', 16);
    this.spawnParticles(this.npcPos.x, this.npcPos.y - 18, '#C084FC', 12);
    this.spawnFloatingText(this.player.x, this.player.y - 44, `+${CONTRACT_REWARD_GOLD} OURO`, '#FDE047', 9);
    this.spawnFloatingText(this.player.x, this.player.y - 58, `+${CONTRACT_REWARD_ECHOES} ECOS`, '#C084FC', 9);
    this.emitSnapshot(true);
  }

  public closeDialog(): void {
    this.dialogOpen = false;
    this.emitSnapshot(true);
  }

  public setBuild(buildId: BuildId): void {
    if (this.buildId === buildId) return;
    sfx.unlock();
    const prevRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    this.buildId = buildId;
    const cfg = BUILDS[buildId];
    const newMaxHp = this.getEffectiveMaxHp(this.classId, buildId);
    this.player.maxHp = newMaxHp;
    this.player.hp = this.player.alive ? Math.max(1, Math.round(prevRatio * newMaxHp)) : 0;
    this.player.maxEnergy = cfg.maxEnergy;
    this.player.energy = clamp(this.player.energy, 0, cfg.maxEnergy);

    if (buildId === 'errante') {
      for (const s of SKILL_DEFS) {
        if (s.group === 'tree' && this.cooldowns[s.id] > 0) {
          this.cooldowns[s.id] = Math.min(this.cooldowns[s.id], s.baseCooldown * cfg.treeCooldownMult);
        }
      }
    }

    sfx.buildSwitch();
    this.spawnFloatingText(this.player.x, this.player.y - 40, cfg.name.toUpperCase(), '#FACC15', 9);
    this.spawnRing(this.player.x, this.player.y, 44, cfg.accentHex, 0.34, 2);
    this.spawnParticles(this.player.x, this.player.y - 16, cfg.accentHex, 12);
    this.emitSnapshot(true);
  }

  public toggleMute(): boolean {
    sfx.muted = !sfx.muted;
    this.emitSnapshot(true);
    return sfx.muted;
  }

  public triggerSkill(skillId: SkillId): void {
    if (this.phase !== 'PLAYING' || !this.player.alive) return;
    sfx.unlock();
    this.castSkill(skillId);
  }

  private resetWorld(targetPhase: GamePhase, preserveCurrency: boolean): void {
    const cfg = BUILDS[this.buildId];
    const maxHp = this.getEffectiveMaxHp(this.classId, this.buildId);
    this.phase = targetPhase;

    const pStart = tileToWorld(PLAYER_SPAWN_TILE.gx, PLAYER_SPAWN_TILE.gy);
    this.player = {
      x: pStart.x,
      y: pStart.y,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      facingRight: true,
      moving: false,
      attackAnim: 0,
      hp: maxHp,
      maxHp,
      energy: cfg.maxEnergy,
      maxEnergy: cfg.maxEnergy,
      alive: true,
      aegisTimer: 0,
      vowTimer: 0,
      thornsTimer: 0,
      poisonWeaponTimer: 0,
      invisibleTimer: 0,
      regenTickAcc: 0,
      sanctuaryTickAcc: 0,
      hitFlash: 0,
    };

    this.camX = clamp(this.player.x - this.internalW / 2, 0, Math.max(0, WORLD_W - this.internalW));
    this.camY = clamp(this.player.y - this.internalH / 2, 0, Math.max(0, WORLD_H - this.internalH));

    this.targets = createRaiderPack();
    this.contractStatus = 'AVAILABLE';
    this.contractKills = 0;
    this.dialogOpen = false;
    this.pendingNpcTalk = false;
    this.completionToast = null;
    this.completionToastTimer = 0;

    if (!preserveCurrency) {
      this.gold = 0;
      this.echoes = 0;
    }

    this.cooldowns = createEmptySkillRecord(0);
    this.treeGcdRemaining = 0;
    this.insufficientEnergySkill = null;
    this.insufficientEnergyTimer = 0;
    this.playerPath = [];
    this.pathGoalTile = null;
    this.selectedTargetId = null;
    this.lastTrackedTargetTile = null;
    this.lastDisplayedTargetId = null;
    this.autoAttackTimer = 0;
    this.floatingTexts = [];
    this.particles = [];
    this.rings = [];
    this.slashes = [];
    this.beams = [];
    this.cracks = [];
    this.groundZones = [];
    this.projectiles = [];
    this.shakeTime = 0;
    this.hitstopTimer = 0;

    this.stats = {
      elapsedSec: 0,
      physicalDamageDealt: 0,
      magicDamageDealt: 0,
      damageMitigated: 0,
      healingReceived: 0,
      echoesUsed: 0,
      mobsDefeated: 0,
      telegraphsInterrupted: 0,
    };

    this.emitSnapshot(true);
  }

  private onKeyDown(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();

    if (this.phase === 'MENU' || this.phase === 'CLASS_SELECT') {
      if (key === 'enter' || key === ' ') {
        if (this.phase === 'MENU') this.openClassSelect();
        else this.startFight();
      }
      return;
    }
    if (this.phase === 'DEFEAT') {
      if (key === 'enter' || key === ' ') this.restartFight();
      return;
    }
    if (key === 'escape' && this.dialogOpen) {
      this.closeDialog();
      return;
    }
    if (e.repeat) return;

    const cls = CLASSES[this.classId];
    if (key === '1' && cls.basicSkills[0]) this.triggerSkill(cls.basicSkills[0]);
    else if (key === '2' && cls.basicSkills[1]) this.triggerSkill(cls.basicSkills[1]);
    else if (key === '3' && cls.basicSkills[2]) this.triggerSkill(cls.basicSkills[2]);
    else if (key === '4' && cls.basicSkills[3]) this.triggerSkill(cls.basicSkills[3]);
    else if (key === '5' && cls.basicSkills[4]) this.triggerSkill(cls.basicSkills[4]);
    else if (key === 'q' && cls.treeSkills[0]) this.triggerSkill(cls.treeSkills[0]);
    else if (key === 'e' && cls.treeSkills[1]) this.triggerSkill(cls.treeSkills[1]);
    else if (key === 'r' && cls.treeSkills[2]) this.triggerSkill(cls.treeSkills[2]);
  }

  private onPointerMove(e: PointerEvent): void {
    const rect = this.displayCanvas.getBoundingClientRect();
    this.mouseScreen.x = e.clientX - rect.left;
    this.mouseScreen.y = e.clientY - rect.top;
    this.updateMouseWorld();
  }

  private onPointerDown(e: PointerEvent): void {
    const rect = this.displayCanvas.getBoundingClientRect();
    this.mouseScreen.x = e.clientX - rect.left;
    this.mouseScreen.y = e.clientY - rect.top;
    this.updateMouseWorld();

    if (this.phase !== 'PLAYING' || !this.player.alive) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    sfx.unlock();

    // 1. Check NPC click first
    if (this.isPointOnNpc(this.mouseWorld.x, this.mouseWorld.y)) {
      this.selectedTargetId = null;
      this.lastTrackedTargetTile = null;
      this.pendingNpcTalk = true;
      this.spawnRing(this.npcPos.x, this.npcPos.y, 32, '#FACC15', 0.25, 2);

      if (dist(this.player.x, this.player.y, this.npcPos.x, this.npcPos.y) <= NPC_INTERACT_RADIUS) {
        this.playerPath = [];
        this.pathGoalTile = null;
        this.pendingNpcTalk = false;
        this.dialogOpen = true;
        this.emitSnapshot(true);
      } else {
        this.computePathAdjacentToTile(NPC_TILE);
      }
      return;
    }

    // 2. Check enemy click
    const clickedEnemy = this.getTargetAtPoint(this.mouseWorld.x, this.mouseWorld.y);
    if (clickedEnemy) {
      this.lockTarget(clickedEnemy, true);
      return;
    }

    // 3. Floor click: cancel combat chase / NPC talk / dialog & A* path immediately
    this.selectedTargetId = null;
    this.lastTrackedTargetTile = null;
    this.pendingNpcTalk = false;
    if (this.dialogOpen) {
      this.dialogOpen = false;
      this.emitSnapshot(true);
    }
    const goalTile = worldToTile(this.mouseWorld.x, this.mouseWorld.y);
    this.computePathToFloor(goalTile);
  }

  private getEffectiveCooldown(skillId: SkillId): number {
    const def = SKILL_MAP[skillId];
    if (def.group === 'tree') {
      return def.baseCooldown * BUILDS[this.buildId].treeCooldownMult;
    }
    return def.baseCooldown;
  }

  // ==================== GENERIC SKILL EXECUTION ====================

  private castSkill(skillId: SkillId): boolean {
    const def = SKILL_MAP[skillId];
    if (this.cooldowns[skillId] > 0) return false;
    if (def.group === 'tree' && this.treeGcdRemaining > 0) {
      sfx.denied();
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 42,
        `GCD ${this.treeGcdRemaining.toFixed(1)}`,
        TREE_GCD_COLOR,
        9
      );
      return false;
    }
    if (this.player.energy < def.energyCost) {
      sfx.denied();
      this.insufficientEnergySkill = skillId;
      this.insufficientEnergyTimer = 0.55;
      this.spawnFloatingText(this.player.x, this.player.y - 42, 'SEM MP', '#FACC15', 9);
      return false;
    }

    const actionTarget = this.getActionTarget();

    const needsTarget: SkillId[] = [
      'twilight_strike',
      'stealth_strike',
      'shadow_step',
      'arterial_cut',
      'silent_execution',
      'shadow_orb',
      'essence_drain',
      'ruin_link',
    ];
    if (needsTarget.includes(skillId) && !actionTarget) {
      sfx.denied();
      this.spawnFloatingText(this.player.x, this.player.y - 42, 'SEM ALVO', '#94A3B8', 8);
      return false;
    }

    let chainTargets: EnemyEntity[] = [];
    if (skillId === 'lead_chains') {
      const limits = def.targetLimits ?? LEAD_CHAINS_TARGET_LIMITS;
      chainTargets = this.selectTargetsByLimits(
        this.getSelectedTarget(),
        this.player.x,
        this.player.y,
        LEAD_CHAINS_RANGE,
        limits
      );
      if (chainTargets.length === 0) {
        sfx.denied();
        this.spawnFloatingText(this.player.x, this.player.y - 42, 'SEM ALVO', '#94A3B8', 8);
        return false;
      }
    }

    this.player.energy = Math.max(0, this.player.energy - def.energyCost);
    this.cooldowns[skillId] = this.getEffectiveCooldown(skillId);

    // Using any skill other than Invisibility breaks stealth immediately
    if (skillId !== 'invisibility' && this.player.invisibleTimer > 0) {
      this.breakInvisibility(false);
    }

    if (def.group === 'tree') {
      this.treeGcdRemaining = TREE_GCD_SECONDS;
      this.stats.echoesUsed += 1;
    }

    let aimAngle = this.player.angle;
    const faceTarget = skillId === 'lead_chains' ? chainTargets[0] : actionTarget;
    if (faceTarget) {
      aimAngle = Math.atan2(faceTarget.y - this.player.y, faceTarget.x - this.player.x);
      this.player.angle = aimAngle;
      this.player.facingRight = Math.cos(aimAngle) >= 0;
    }

    switch (skillId) {
      // Guardião do Pacto
      case 'twilight_strike':
        if (actionTarget) {
          this.lockTarget(actionTarget, false);
          this.executeTwilightStrike(actionTarget, aimAngle);
        }
        break;
      case 'abyss_taunt':
        this.executeAbyssTaunt(actionTarget);
        break;
      case 'lead_chains':
        this.executeLeadChains(chainTargets);
        break;
      case 'aegis_stance':
        this.executeAegisStance();
        break;
      case 'seismic_rupture':
        this.executeSeismicRupture();
        break;
      case 'vow_sacrifice':
        this.executeVowSacrifice();
        break;
      case 'dark_thorns':
        this.executeDarkThorns();
        break;
      // Ladino
      case 'stealth_strike':
        if (actionTarget) this.executeStealthStrike(actionTarget, aimAngle);
        break;
      case 'smoke_bomb':
        this.executeSmokeBomb(actionTarget);
        break;
      case 'poison_blades':
        this.executePoisonBlades();
        break;
      case 'invisibility':
        this.executeInvisibility();
        break;
      case 'shadow_step':
        if (actionTarget) this.executeShadowStep(actionTarget);
        break;
      case 'arterial_cut':
        if (actionTarget) this.executeArterialCut(actionTarget, aimAngle);
        break;
      case 'silent_execution':
        if (actionTarget) this.executeSilentExecution(actionTarget, aimAngle);
        break;
      // Bruxo
      case 'shadow_orb':
        if (actionTarget) this.executeShadowOrb(actionTarget);
        break;
      case 'essence_drain':
        if (actionTarget) this.executeEssenceDrain(actionTarget);
        break;
      case 'singularity':
        this.executeSingularity(actionTarget);
        break;
      case 'abyssal_blast':
        this.executeAbyssalBlast(actionTarget);
        break;
      case 'ruin_link':
        if (actionTarget) this.executeRuinLink(actionTarget);
        break;
      case 'gravity_collapse':
        this.executeGravityCollapse(actionTarget);
        break;
      case 'unholy_pact':
        this.executeUnholyPact();
        break;
      case 'void_curse':
        this.executeVoidCurse(actionTarget);
        break;
    }

    this.emitSnapshot(true);
    return true;
  }

  private isEnemyIsolated(target: EnemyEntity, radiusTiles = 2.5): boolean {
    const r = radiusTiles * TILE;
    for (const other of this.getLivingTargets()) {
      if (other.id === target.id) continue;
      if (dist(target.x, target.y, other.x, other.y) <= r) {
        return false;
      }
    }
    return true;
  }

  private isEnemyInSmoke(enemy: EnemyEntity): boolean {
    for (const z of this.groundZones) {
      if (z.kind === 'smoke' && dist(enemy.x, enemy.y, z.x, z.y) <= z.radius + enemy.footRadius) {
        return true;
      }
    }
    return false;
  }

  private breakInvisibility(showText = true): void {
    if (this.player.invisibleTimer <= 0) return;
    this.player.invisibleTimer = 0;
    this.spawnParticles(this.player.x, this.player.y - 16, '#2DD4BF', 8);
    if (showText) {
      this.spawnFloatingText(this.player.x, this.player.y - 42, 'REVELADO', '#5EEAD4', 8);
    }
  }

  private clearAllAggro(): void {
    for (const t of this.getLivingTargets()) {
      t.aggroed = false;
      t.tauntTimer = 0;
      t.playerThreat = 0;
      t.meleeWindup = null;
      t.path = [];
    }
  }

  private tryConsumePoisonWeapon(target: EnemyEntity): boolean {
    if (this.player.poisonWeaponTimer <= 0) return false;
    this.player.poisonWeaponTimer = 0;
    const phys = CLASSES[this.classId].physPower;
    target.poisonTimer = 5.0;
    target.poisonTickAcc = 0;
    target.poisonDmg = Math.round(phys * 0.3);
    sfx.poison();
    this.spawnParticles(target.x, target.y - 16, '#A3E635', 10);
    this.spawnFloatingText(target.x, target.y - 50, 'ENVENENADO!', '#A3E635', 8);
    return true;
  }

  private findFreeTileAdjacentTo(goal: GridPos, preferredFrom?: Vec2): GridPos | null {
    const blocked = this.buildBlockedSet();
    const cands: GridPos[] = [];
    for (const dir of DIRS_8) {
      const gx = goal.gx + dir.dx;
      const gy = goal.gy + dir.dy;
      if (!isInGrid(gx, gy)) continue;
      if (!blocked.has(tileKey(gx, gy))) cands.push({ gx, gy });
    }
    if (cands.length === 0) return null;
    if (preferredFrom) {
      // Pick the tile behind target relative to player for classic assassin backstab feel!
      cands.sort((a, b) => {
        const pa = tileToWorld(a.gx, a.gy);
        const pb = tileToWorld(b.gx, b.gy);
        return dist(pb.x, pb.y, preferredFrom.x, preferredFrom.y) - dist(pa.x, pa.y, preferredFrom.x, preferredFrom.y);
      });
    }
    return cands[0];
  }

  private findNearestFreeTileNear(center: GridPos, ignoreEnemyId: string, taken: Set<string>): GridPos | null {
    const blocked = this.buildBlockedSet(ignoreEnemyId, true);
    for (const k of taken) blocked.add(k);
    for (let ring = 0; ring <= 4; ring++) {
      const cands: GridPos[] = [];
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const gx = center.gx + dx;
          const gy = center.gy + dy;
          if (!isInGrid(gx, gy)) continue;
          if (!blocked.has(tileKey(gx, gy))) cands.push({ gx, gy });
        }
      }
      if (cands.length > 0) return cands[Math.floor(Math.random() * cands.length)];
    }
    return null;
  }

  private aggroPack(enemy: EnemyEntity): void {
    enemy.aggroed = true;
    for (const other of this.getLivingTargets()) {
      if (other.id === enemy.id || other.aggroed) continue;
      if (
        other.packId === enemy.packId &&
        dist(enemy.x, enemy.y, other.x, other.y) <= MOB_SOCIAL_PULL_RADIUS
      ) {
        other.aggroed = true;
        other.playerThreat = Math.max(other.playerThreat, 20);
        this.spawnFloatingText(other.x, other.y - 40, '!', '#FB7185', 10);
      }
    }
  }

  private executeTwilightStrike(target: EnemyEntity, aimAngle: number): void {
    sfx.strike();
    this.player.attackAnim = 0.22;
    const reach = 48 * WORLD_SCALE;
    const spread = Math.PI * 0.72;

    this.slashes.push({
      x: this.player.x,
      y: this.player.y - 16,
      angle: aimAngle,
      radius: reach * 0.68,
      spread,
      color: '#F8FAFC',
      accent: '#C084FC',
      life: 0.22,
      maxLife: 0.22,
    });

    const dToTarget = dist(this.player.x, this.player.y, target.x, target.y);
    if (dToTarget <= reach + target.footRadius) {
      this.aggroPack(target);
      const phys = Math.round(48 + Math.random() * 12);
      const magic = Math.round(30 + Math.random() * 9);
      this.damageEnemy(target, phys, 'physical', -12);
      this.damageEnemy(target, magic, 'magic', 12);
      target.playerThreat += 62;
      this.spawnParticles(target.x, target.y - 18, '#C084FC', 10);
      this.spawnParticles(target.x, target.y - 18, '#F8FAFC', 6);
    } else {
      target.playerThreat += 16;
    }
  }

  private executeAbyssTaunt(primary: EnemyEntity | null): void {
    sfx.taunt();
    this.spawnRing(this.player.x, this.player.y, TAUNT_SHOUT_RADIUS * 0.8, '#F59E0B', 0.42, 3);

    const affected = new Set<EnemyEntity>();
    if (primary && primary.hp > 0) affected.add(primary);
    for (const t of this.getLivingTargets()) {
      if (dist(this.player.x, this.player.y, t.x, t.y) <= TAUNT_SHOUT_RADIUS + t.footRadius) {
        affected.add(t);
      }
    }

    for (const t of affected) {
      this.aggroPack(t);
      t.tauntTimer = 8.0;
      t.aggroTarget = 'player';
      t.playerThreat += 65;

      this.beams.push({
        x1: this.player.x,
        y1: this.player.y - 18,
        x2: t.x,
        y2: t.y - 18,
        color: '#F59E0B',
        life: 0.34,
        maxLife: 0.34,
      });
      this.spawnFloatingText(t.x, t.y - 46, 'PROVOCADO', '#FACC15', 8);
      this.spawnParticles(t.x, t.y - 18, '#F59E0B', 10);
    }

    this.triggerShake(0.12, 2);
  }

  /** Executes Correntes de Chumbo on the exact limited list of mobs (max 3 mobs, 0 players). */
  private executeLeadChains(targets: EnemyEntity[]): void {
    sfx.chains();
    const duration = SKILL_MAP.lead_chains.duration ?? 4.0;
    const maxMobs = SKILL_MAP.lead_chains.targetLimits?.mob ?? 3;

    this.spawnRing(this.player.x, this.player.y, 40, '#EAB308', 0.32, 2);

    for (const target of targets) {
      this.aggroPack(target);
      target.slowTimer = duration;
      target.chainedTimer = duration;
      target.playerThreat += 24;

      this.beams.push({
        x1: this.player.x,
        y1: this.player.y - 16,
        x2: target.x,
        y2: target.y - 16,
        color: '#EAB308',
        life: 0.42,
        maxLife: 0.42,
      });
      this.damageEnemy(target, Math.round(24 + Math.random() * 8), 'magic', 0);
      this.spawnFloatingText(target.x, target.y - 44, 'LENTO -35%', '#FACC15', 8);
      this.spawnRing(target.x, target.y, target.footRadius + 22, '#EAB308', 0.34, 2);
      this.spawnParticles(target.x, target.y - 16, '#EAB308', 10);
    }

    this.spawnFloatingText(
      this.player.x,
      this.player.y - 48,
      `CORRENTES ${targets.length}/${maxMobs}`,
      '#FEF08A',
      8
    );
  }

  private executeAegisStance(): void {
    sfx.aegis();
    this.player.aegisTimer = 5.0;
    this.spawnRing(this.player.x, this.player.y, 48, '#38BDF8', 0.36, 3);
    this.spawnFloatingText(this.player.x, this.player.y - 44, 'AEGIS -35%', '#FACC15', 9);
    this.spawnParticles(this.player.x, this.player.y - 18, '#7DD3FC', 12);
  }

  private executeSeismicRupture(): void {
    sfx.seismic();
    const radius = 72 * WORLD_SCALE;
    const fx = Math.round(this.player.x + Math.cos(this.player.angle) * 20);
    const fy = Math.round(this.player.y + Math.sin(this.player.angle) * 14);

    this.spawnRing(fx, fy, radius, '#C084FC', 0.48, 4);
    this.spawnRing(fx, fy, radius * 0.65, '#F59E0B', 0.34, 3);
    this.spawnFloorCrack(fx, fy, radius * 0.8);
    this.spawnParticles(fx, fy, '#C084FC', 22, 95);
    this.spawnParticles(fx, fy, '#94A3B8', 14, 115);
    this.triggerShake(0.24, 4);
    this.hitstopTimer = 0.045;

    for (const t of this.getLivingTargets()) {
      if (dist(fx, fy, t.x, t.y) <= radius + t.footRadius) {
        this.aggroPack(t);
        const dmg = Math.round(135 + Math.random() * 24);
        this.damageEnemy(t, dmg, 'magic', 0);
        if (t.hp <= 0) continue;

        t.stunTimer = 1.5;
        t.playerThreat += 52;

        if (t.meleeWindup) {
          t.meleeWindup = null;
          sfx.interrupt();
          this.stats.telegraphsInterrupted += 1;
          this.spawnFloatingText(t.x, t.y - 48, 'INTERROMPIDO!', '#FACC15', 8);
        } else {
          this.spawnFloatingText(t.x, t.y - 44, 'ATORDOADO', '#FACC15', 8);
        }
      }
    }
  }

  private executeVowSacrifice(): void {
    sfx.vow();
    this.player.vowTimer = 5.0;
    this.spawnRing(this.player.x, this.player.y, 48, '#F472B6', 0.35, 3);
    this.spawnParticles(this.player.x, this.player.y - 18, '#F472B6', 10);
    this.spawnFloatingText(this.player.x, this.player.y - 44, 'VOTO -15%', '#F472B6', 9);
  }

  private executeDarkThorns(): void {
    sfx.thorns();
    this.player.thornsTimer = 6.0;
    for (const t of this.getLivingTargets()) {
      if (t.aggroed) t.playerThreat += 36;
    }
    this.spawnRing(this.player.x, this.player.y, 56, '#A855F7', 0.38, 3);
    this.spawnParticles(this.player.x, this.player.y - 18, '#C084FC', 14);
    this.spawnFloatingText(this.player.x, this.player.y - 44, 'ESPINHOS 6S', '#C084FC', 9);
  }

  // ==================== LADINO SKILLS ====================

  private executeStealthStrike(target: EnemyEntity, aimAngle: number): void {
    this.lockTarget(target, false);
    this.player.attackAnim = 0.22;
    sfx.strike();
    const reach = 52 * WORLD_SCALE;
    this.slashes.push({
      x: this.player.x,
      y: this.player.y - 16,
      angle: aimAngle,
      radius: 46,
      spread: Math.PI * 0.65,
      color: '#34D399',
      accent: '#F8FAFC',
      life: 0.2,
      maxLife: 0.2,
    });
    if (dist(this.player.x, this.player.y, target.x, target.y) <= reach + target.footRadius) {
      this.aggroPack(target);
      const isolated = this.isEnemyIsolated(target, 2.5);
      const base = CLASSES.rogue.physPower * 1.45 + Math.random() * 16;
      const dmg = Math.round(isolated ? base * 1.6 : base);
      this.damageEnemy(target, dmg, 'physical', 0);
      if (isolated) {
        this.spawnFloatingText(target.x, target.y - 54, 'ISOLADO!', '#34D399', 9);
        this.spawnRing(target.x, target.y, 34, '#34D399', 0.3, 2);
      }
      this.tryConsumePoisonWeapon(target);
      target.playerThreat += 42;
      this.spawnParticles(target.x, target.y - 16, '#34D399', 10);
      this.triggerShake(0.1, 2);
    }
  }

  private executeSmokeBomb(target: EnemyEntity | null): void {
    sfx.smoke();
    const cx = target && dist(this.player.x, this.player.y, target.x, target.y) <= 220 ? target.x : this.player.x;
    const cy = target && dist(this.player.x, this.player.y, target.x, target.y) <= 220 ? target.y : this.player.y;
    const radius = 86;
    const dur = SKILL_MAP.smoke_bomb.duration ?? 5.5;
    this.groundZones.push({
      kind: 'smoke',
      x: cx,
      y: cy,
      radius,
      life: dur,
      maxLife: dur,
    });
    this.spawnRing(cx, cy, radius, '#94A3B8', 0.38, 3);
    this.spawnParticles(cx, cy - 10, '#CBD5E1', 16);
    this.spawnFloatingText(cx, cy - 38, 'FUMAÇA!', '#E2E8F0', 9);
  }

  private executePoisonBlades(): void {
    sfx.poison();
    this.player.poisonWeaponTimer = SKILL_MAP.poison_blades.duration ?? 10.0;
    this.spawnRing(this.player.x, this.player.y, 38, '#A3E635', 0.32, 2);
    this.spawnParticles(this.player.x, this.player.y - 16, '#84CC16', 12);
    this.spawnFloatingText(this.player.x, this.player.y - 44, 'VENENO PRONTO', '#A3E635', 8);
  }

  private executeInvisibility(): void {
    sfx.vanish();
    this.player.invisibleTimer = SKILL_MAP.invisibility.duration ?? 10.0;
    this.selectedTargetId = null;
    this.lastTrackedTargetTile = null;
    this.clearAllAggro();
    this.spawnRing(this.player.x, this.player.y, 44, '#2DD4BF', 0.4, 2);
    this.spawnParticles(this.player.x, this.player.y - 16, '#5EEAD4', 16);
    this.spawnFloatingText(this.player.x, this.player.y - 44, 'INVISÍVEL', '#2DD4BF', 9);
  }

  private executeShadowStep(target: EnemyEntity): void {
    sfx.shadowStep();
    const ox = this.player.x;
    const oy = this.player.y;
    const destTile = this.findFreeTileAdjacentTo({ gx: target.gx, gy: target.gy }, { x: ox, y: oy });
    this.spawnParticles(ox, oy - 16, '#A78BFA', 14);
    this.spawnRing(ox, oy, 32, '#A78BFA', 0.28, 2);

    if (destTile) {
      const destPos = tileToWorld(destTile.gx, destTile.gy);
      this.player.x = destPos.x;
      this.player.y = destPos.y;
      this.playerPath = [];
      this.pathGoalTile = null;
      this.player.moving = false;
    }

    this.beams.push({
      x1: ox,
      y1: oy - 16,
      x2: this.player.x,
      y2: this.player.y - 16,
      color: '#A78BFA',
      life: 0.24,
      maxLife: 0.24,
    });

    this.lockTarget(target, false);
    this.aggroPack(target);
    const dmg = Math.round(CLASSES.rogue.physPower * 0.85 + Math.random() * 10);
    this.damageEnemy(target, dmg, 'physical', 0);
    this.tryConsumePoisonWeapon(target);
    this.spawnParticles(this.player.x, this.player.y - 16, '#A78BFA', 12);
    this.spawnFloatingText(this.player.x, this.player.y - 46, 'PASSO SOMBRIO', '#C4B5FD', 8);
  }

  private executeArterialCut(target: EnemyEntity, aimAngle: number): void {
    this.lockTarget(target, false);
    this.player.attackAnim = 0.25;
    sfx.strike();
    this.slashes.push({
      x: this.player.x,
      y: this.player.y - 16,
      angle: aimAngle,
      radius: 48,
      spread: Math.PI * 0.72,
      color: '#FB7185',
      accent: '#FFE4E6',
      life: 0.24,
      maxLife: 0.24,
    });
    const reach = 56 * WORLD_SCALE;
    if (dist(this.player.x, this.player.y, target.x, target.y) <= reach + target.footRadius) {
      this.aggroPack(target);
      const wasPoisoned = target.poisonTimer > 0;
      const baseDmg = Math.round(CLASSES.rogue.physPower * 1.25 + Math.random() * 12);
      this.damageEnemy(target, baseDmg, 'physical', -8);
      target.bleedTimer = 4.0;
      target.bleedTickAcc = 0;
      target.bleedDmg = Math.round(CLASSES.rogue.physPower * 0.28);
      if (wasPoisoned) {
        const bonusDmg = Math.round(CLASSES.rogue.physPower * 0.9);
        this.damageEnemy(target, bonusDmg, 'physical', 12);
        this.spawnFloatingText(target.x, target.y - 54, 'SINERGIA +VENENO!', '#A3E635', 9);
      } else {
        this.tryConsumePoisonWeapon(target);
        this.spawnFloatingText(target.x, target.y - 48, 'SANGRAMENTO', '#FB7185', 8);
      }
      this.spawnParticles(target.x, target.y - 16, '#F43F5E', 14);
      this.triggerShake(0.14, 2);
    }
  }

  private executeSilentExecution(target: EnemyEntity, aimAngle: number): void {
    this.lockTarget(target, false);
    this.player.attackAnim = 0.28;
    sfx.execute();
    this.slashes.push({
      x: target.x,
      y: target.y - 16,
      angle: aimAngle,
      radius: 40,
      spread: Math.PI * 1.4,
      color: '#F43F5E',
      accent: '#FFF1F2',
      life: 0.28,
      maxLife: 0.28,
    });
    const reach = 64 * WORLD_SCALE;
    if (dist(this.player.x, this.player.y, target.x, target.y) <= reach + target.footRadius) {
      this.aggroPack(target);
      const lowHp = target.hp / target.maxHp < 0.35;
      const isolated = this.isEnemyIsolated(target, 2.5);
      const isCrit = lowHp || isolated;
      const dmg = Math.round(CLASSES.rogue.physPower * (isCrit ? 2.95 : 1.35) + Math.random() * 18);
      this.damageEnemy(target, dmg, 'physical', 0);
      if (isCrit) {
        this.spawnFloatingText(
          target.x,
          target.y - 58,
          lowHp ? 'EXECUÇÃO!' : 'ISOLADO!',
          '#FB7185',
          11
        );
        this.spawnRing(target.x, target.y, 52, '#F43F5E', 0.36, 3);
        this.triggerShake(0.22, 4);
        this.hitstopTimer = 0.05;
      } else {
        this.triggerShake(0.12, 2);
      }
      this.tryConsumePoisonWeapon(target);
      this.spawnParticles(target.x, target.y - 16, '#F43F5E', 18);
    }
  }

  // ==================== BRUXO SKILLS ====================

  private executeShadowOrb(target: EnemyEntity): void {
    this.lockTarget(target, false);
    this.player.attackAnim = 0.2;
    sfx.orb();
    const dmg = Math.round(CLASSES.warlock.magicPower * 1.38 + Math.random() * 14);
    this.projectiles.push({
      x: this.player.x,
      y: this.player.y - 18,
      targetId: target.id,
      speed: 360,
      damage: dmg,
      color: '#9333EA',
      accent: '#F3E8FF',
      radius: 5,
    });
  }

  private executeEssenceDrain(target: EnemyEntity): void {
    this.lockTarget(target, false);
    this.player.attackAnim = 0.22;
    sfx.drain();
    this.aggroPack(target);
    target.drainTimer = SKILL_MAP.essence_drain.duration ?? 5.0;
    target.drainTickAcc = 0;
    target.drainDmg = Math.round(CLASSES.warlock.magicPower * 0.44);
    this.beams.push({
      x1: target.x,
      y1: target.y - 16,
      x2: this.player.x,
      y2: this.player.y - 18,
      color: '#F472B6',
      life: 0.35,
      maxLife: 0.35,
    });
    this.spawnFloatingText(target.x, target.y - 48, 'DRENO!', '#F472B6', 9);
    this.spawnParticles(target.x, target.y - 16, '#EC4899', 10);
  }

  private executeSingularity(target: EnemyEntity | null): void {
    sfx.singularity();
    const cx = target ? target.x : this.player.x + Math.cos(this.player.angle) * 72;
    const cy = target ? target.y : this.player.y + Math.sin(this.player.angle) * 72;
    const radius = 88;
    const dur = SKILL_MAP.singularity.duration ?? 4.0;
    this.groundZones.push({
      kind: 'singularity',
      x: cx,
      y: cy,
      radius,
      life: dur,
      maxLife: dur,
    });
    this.spawnRing(cx, cy, radius, '#818CF8', 0.45, 3);
    this.triggerShake(0.18, 3);
    for (const t of this.getLivingTargets()) {
      if (dist(cx, cy, t.x, t.y) <= radius + t.footRadius) {
        this.aggroPack(t);
        t.stunTimer = Math.max(t.stunTimer, 4.0);
        if (t.meleeWindup) {
          t.meleeWindup = null;
          sfx.interrupt();
          this.stats.telegraphsInterrupted += 1;
          this.spawnFloatingText(t.x, t.y - 50, 'INTERROMPIDO!', '#FACC15', 8);
        } else {
          this.spawnFloatingText(t.x, t.y - 48, 'STUN 4S!', '#A5B4FC', 9);
        }
        this.damageEnemy(t, Math.round(CLASSES.warlock.magicPower * 0.65), 'magic', 0);
      }
    }
  }

  private executeAbyssalBlast(target: EnemyEntity | null): void {
    sfx.seismic();
    const cx = target ? target.x : this.player.x;
    const cy = target ? target.y : this.player.y;
    const radius = 98;
    this.spawnRing(cx, cy, radius, '#E879F9', 0.42, 4);
    this.spawnRing(cx, cy, radius * 0.55, '#FDF4FF', 0.28, 2);
    this.spawnParticles(cx, cy - 12, '#E879F9', 22, 40);
    this.triggerShake(0.22, 3);
    this.hitstopTimer = 0.035;
    for (const t of this.getLivingTargets()) {
      if (dist(cx, cy, t.x, t.y) <= radius + t.footRadius) {
        this.aggroPack(t);
        const dmg = Math.round(CLASSES.warlock.magicPower * 1.85 + Math.random() * 18);
        this.damageEnemy(t, dmg, 'magic', 0);
      }
    }
  }

  private executeRuinLink(primary: EnemyEntity): void {
    sfx.ruinLink();
    const dur = SKILL_MAP.ruin_link.duration ?? 6.0;
    const groupId = this.nextLinkGroupId++;
    const linked = this.selectTargetsByLimits(
      primary,
      primary.x,
      primary.y,
      138,
      SKILL_MAP.ruin_link.targetLimits ?? RUIN_LINK_TARGET_LIMITS
    );
    // Clear previous link group tags cleanly
    for (const t of this.targets) {
      t.ruinLinkTimer = 0;
      t.ruinLinkRole = 'none';
      t.ruinLinkGroupId = 0;
    }
    primary.ruinLinkTimer = dur;
    primary.ruinLinkRole = 'primary';
    primary.ruinLinkGroupId = groupId;
    this.aggroPack(primary);
    let extraCount = 0;
    for (const mob of linked) {
      if (mob.id === primary.id) continue;
      mob.ruinLinkTimer = dur;
      mob.ruinLinkRole = 'secondary';
      mob.ruinLinkGroupId = groupId;
      this.aggroPack(mob);
      extraCount++;
      this.beams.push({
        x1: primary.x,
        y1: primary.y - 16,
        x2: mob.x,
        y2: mob.y - 16,
        color: '#FB7185',
        life: 0.4,
        maxLife: 0.4,
      });
    }
    this.spawnRing(primary.x, primary.y, 44, '#FB7185', 0.34, 2);
    this.spawnFloatingText(
      primary.x,
      primary.y - 52,
      extraCount > 0 ? `VÍNCULO (${extraCount + 1})` : 'VÍNCULO',
      '#FB7185',
      9
    );
  }

  private executeGravityCollapse(target: EnemyEntity | null): void {
    sfx.singularity();
    const cx = target ? target.x : this.player.x + Math.cos(this.player.angle) * 80;
    const cy = target ? target.y : this.player.y + Math.sin(this.player.angle) * 80;
    const centerTile = worldToTile(cx, cy);
    const radius = 156;
    this.spawnRing(cx, cy, radius, '#A855F7', 0.44, 3);
    this.spawnParticles(cx, cy - 10, '#C084FC', 18);
    this.triggerShake(0.18, 3);
    const taken = new Set<string>();
    let pulled = 0;
    for (const t of this.getLivingTargets()) {
      if (dist(cx, cy, t.x, t.y) <= radius + t.footRadius) {
        this.aggroPack(t);
        const dest = this.findNearestFreeTileNear(centerTile, t.id, taken);
        if (dest) {
          taken.add(tileKey(dest.gx, dest.gy));
          const oldX = t.x;
          const oldY = t.y;
          const np = tileToWorld(dest.gx, dest.gy);
          t.gx = dest.gx;
          t.gy = dest.gy;
          t.x = np.x;
          t.y = np.y;
          t.path = [];
          t.meleeWindup = null;
          this.beams.push({
            x1: oldX,
            y1: oldY - 14,
            x2: t.x,
            y2: t.y - 14,
            color: '#A855F7',
            life: 0.3,
            maxLife: 0.3,
          });
          pulled++;
        }
        this.damageEnemy(t, Math.round(CLASSES.warlock.magicPower * 0.55), 'magic', 0);
      }
    }
    this.spawnFloatingText(cx, cy - 42, pulled > 0 ? `PUXADOS: ${pulled}` : 'COLAPSO!', '#D8B4FE', 9);
  }

  private executeUnholyPact(): void {
    sfx.pact();
    const costHp = Math.min(Math.max(0, this.player.hp - 1), Math.round(this.player.maxHp * 0.18));
    this.player.hp = Math.max(1, this.player.hp - costHp);
    const energyGain = 55;
    this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + energyGain);
    this.spawnRing(this.player.x, this.player.y, 48, '#EC4899', 0.38, 3);
    this.spawnParticles(this.player.x, this.player.y - 16, '#EC4899', 14);
    this.spawnFloatingText(this.player.x, this.player.y - 38, `-${costHp} HP`, '#FB7185', 9);
    this.spawnFloatingText(this.player.x, this.player.y - 52, `+${energyGain} MP`, '#D8B4FE', 10);
  }

  private executeVoidCurse(target: EnemyEntity | null): void {
    sfx.curse();
    const cx = target ? target.x : this.player.x;
    const cy = target ? target.y : this.player.y;
    const radius = 104;
    const dur = SKILL_MAP.void_curse.duration ?? 6.0;
    this.groundZones.push({
      kind: 'void_curse',
      x: cx,
      y: cy,
      radius,
      life: dur,
      maxLife: dur,
    });
    this.spawnRing(cx, cy, radius, '#9333EA', 0.45, 3);
    for (const t of this.getLivingTargets()) {
      if (dist(cx, cy, t.x, t.y) <= radius + t.footRadius) {
        this.aggroPack(t);
        t.voidCurseTimer = Math.max(t.voidCurseTimer, dur);
        this.spawnFloatingText(t.x, t.y - 48, 'MALDIÇÃO +35% MAG', '#D8B4FE', 8);
      }
    }
  }

  private damageEnemy(
    enemy: EnemyEntity,
    amount: number,
    type: 'physical' | 'magic',
    xOffset = 0,
    isReplicated = false
  ): void {
    if (this.phase !== 'PLAYING' || enemy.hp <= 0) return;
    let finalAmt = amount;
    if (type === 'magic' && enemy.voidCurseTimer > 0) {
      finalAmt = Math.round(finalAmt * 1.35);
    }

    enemy.hp = Math.max(0, enemy.hp - finalAmt);
    enemy.hitFlash = 0.12;
    this.lastDisplayedTargetId = enemy.id;
    if (type === 'physical') this.stats.physicalDamageDealt += finalAmt;
    else this.stats.magicDamageDealt += finalAmt;

    this.spawnFloatingText(
      enemy.x + xOffset + (Math.random() - 0.5) * 10,
      enemy.y - 36 + (Math.random() - 0.5) * 6,
      isReplicated ? `~${finalAmt}` : `${finalAmt}`,
      isReplicated ? '#FB7185' : type === 'physical' ? '#FFFFFF' : '#C084FC',
      type === 'magic' && finalAmt >= 100 ? 12 : 10
    );

    // Replicate 45% of damage from Ruin Link primary target to linked secondary mobs
    if (!isReplicated && enemy.ruinLinkTimer > 0 && enemy.ruinLinkRole === 'primary' && enemy.ruinLinkGroupId > 0) {
      const share = Math.max(1, Math.round(finalAmt * 0.45));
      for (const other of this.getLivingTargets()) {
        if (
          other.id !== enemy.id &&
          other.ruinLinkTimer > 0 &&
          other.ruinLinkRole === 'secondary' &&
          other.ruinLinkGroupId === enemy.ruinLinkGroupId
        ) {
          this.beams.push({
            x1: enemy.x,
            y1: enemy.y - 16,
            x2: other.x,
            y2: other.y - 16,
            color: '#FB7185',
            life: 0.18,
            maxLife: 0.18,
          });
          this.damageEnemy(other, share, type, 0, true);
        }
      }
    }

    if (enemy.hp <= 0) {
      enemy.state = 'DYING';
      enemy.deathAnimTimer = MOB_DEATH_DURATION;
      enemy.respawnTimer = MOB_RESPAWN_DURATION;
      enemy.spawnAnimTimer = 0;
      enemy.path = [];
      enemy.patrolTarget = null;
      enemy.meleeWindup = null;
      enemy.aggroed = false;
      enemy.tauntTimer = 0;
      enemy.slowTimer = 0;
      enemy.chainedTimer = 0;
      enemy.stunTimer = 0;
      enemy.poisonTimer = 0;
      enemy.bleedTimer = 0;
      enemy.drainTimer = 0;
      enemy.voidCurseTimer = 0;
      enemy.ruinLinkTimer = 0;
      enemy.ruinLinkRole = 'none';
      this.stats.mobsDefeated += 1;

      if (this.selectedTargetId === enemy.id) {
        this.selectedTargetId = null;
        this.lastTrackedTargetTile = null;
      }

      this.spawnRing(enemy.x, enemy.y, 44, '#6FA84E', 0.4, 3);
      this.spawnParticles(enemy.x, enemy.y - 16, '#DC2626', 14, 110);
      this.spawnParticles(enemy.x, enemy.y - 16, '#94A3B8', 10, 65);
      this.triggerShake(0.16, 2);

      if (this.contractStatus === 'ACTIVE') {
        this.contractKills = Math.min(CONTRACT_GOAL, this.contractKills + 1);
        if (this.contractKills >= CONTRACT_GOAL) {
          this.contractStatus = 'READY_TO_TURN_IN';
          sfx.interrupt();
          this.spawnFloatingText(this.player.x, this.player.y - 54, 'RETORNE A GUILDA!', '#FDE047', 9);
        }
      }

      this.emitSnapshot(true);
    }
  }

  private damagePlayer(rawAmount: number, attacker: EnemyEntity | null): void {
    if (!this.player.alive || this.phase !== 'PLAYING') return;
    const cfg = BUILDS[this.buildId];
    let mult = cfg.damageTakenMult;
    if (this.player.aegisTimer > 0) mult *= 0.65;
    if (this.player.vowTimer > 0) mult *= 0.85;
    const finalDmg = Math.max(1, Math.round(rawAmount * mult));
    const mitigated = Math.max(0, Math.round(rawAmount - finalDmg));
    this.stats.damageMitigated += mitigated;

    this.player.hp = Math.max(0, this.player.hp - finalDmg);
    this.player.hitFlash = 0.16;

    this.spawnFloatingText(
      this.player.x + (Math.random() - 0.5) * 14,
      this.player.y - 38,
      `-${finalDmg}`,
      '#FFFFFF',
      10
    );

    if (mitigated >= 12 && (this.player.aegisTimer > 0 || this.player.vowTimer > 0)) {
      this.spawnFloatingText(this.player.x + 22, this.player.y - 22, `BLQ ${mitigated}`, '#FACC15', 8);
    }

    this.spawnParticles(this.player.x, this.player.y - 18, '#F43F5E', 7);

    if (attacker && this.player.thornsTimer > 0 && attacker.hp > 0) {
      sfx.reflect();
      this.damageEnemy(attacker, Math.round(34 + Math.random() * 12), 'magic', -14);
      attacker.playerThreat += 28;
      this.beams.push({
        x1: this.player.x,
        y1: this.player.y - 18,
        x2: attacker.x,
        y2: attacker.y - 18,
        color: '#A855F7',
        life: 0.22,
        maxLife: 0.22,
      });
    }

    if (this.player.hp <= 0) {
      this.player.alive = false;
      this.phase = 'DEFEAT';
      this.dialogOpen = false;
      this.spawnParticles(this.player.x, this.player.y - 16, '#60A5FA', 24, 105);
      this.triggerShake(0.35, 4);
      sfx.defeat();
      this.emitSnapshot(true);
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    if (!this.screenShakeEnabled) return;
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size = 9): void {
    this.floatingTexts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 20,
      vy: -38 - Math.random() * 14,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private spawnParticles(x: number, y: number, color: string, count: number, gravity = 0): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (24 + Math.random() * 68) * WORLD_SCALE * 0.72;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (gravity > 0 ? 30 : 0),
        size: Math.random() > 0.4 ? 2 : 3,
        color,
        life: 0.25 + Math.random() * 0.28,
        maxLife: 0.53,
        gravity,
      });
    }
  }

  private spawnRing(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    duration: number,
    thickness = 2
  ): void {
    this.rings.push({ x, y, radius: 8, maxRadius, color, life: duration, maxLife: duration, thickness });
  }

  private spawnFloorCrack(x: number, y: number, radius: number): void {
    const branches = 7;
    for (let b = 0; b < branches; b++) {
      const baseAngle = (b * Math.PI * 2) / branches + (Math.random() - 0.5) * 0.4;
      const pts: Vec2[] = [{ x: Math.round(x), y: Math.round(y) }];
      let cx = x;
      let cy = y;
      for (let s = 1; s <= 4; s++) {
        const step = radius * 0.25 * (0.7 + Math.random() * 0.45);
        const a = baseAngle + (Math.random() - 0.5) * 0.65;
        cx += Math.cos(a) * step;
        cy += Math.sin(a) * step * 0.72;
        pts.push({ x: Math.round(cx), y: Math.round(cy) });
      }
      this.cracks.push({ x, y, points: pts, life: 2.2, maxLife: 2.2 });
    }
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05);
      this.worldTime += dt;

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.update(dt);
      }

      this.render();

      this.snapshotTimer += dt;
      if (this.snapshotTimer >= 0.06) {
        this.snapshotTimer = 0;
        this.emitSnapshot(false);
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.insufficientEnergyTimer > 0) {
      this.insufficientEnergyTimer = Math.max(0, this.insufficientEnergyTimer - dt);
      if (this.insufficientEnergyTimer === 0) this.insufficientEnergySkill = null;
    }
    if (this.completionToastTimer > 0) {
      this.completionToastTimer = Math.max(0, this.completionToastTimer - dt);
      if (this.completionToastTimer === 0) this.completionToast = null;
    }

    this.updateVfx(dt);

    if (this.phase !== 'PLAYING') return;

    this.stats.elapsedSec += dt;

    for (const s of SKILL_DEFS) {
      if (this.cooldowns[s.id] > 0) {
        this.cooldowns[s.id] = Math.max(0, this.cooldowns[s.id] - dt);
      }
    }
    if (this.treeGcdRemaining > 0) {
      this.treeGcdRemaining = Math.max(0, this.treeGcdRemaining - dt);
    }

    this.updatePlayer(dt);
    this.updateProjectiles(dt);
    this.updateGroundZones(dt);
    this.updateTargets(dt);

    // Smooth camera follow centered slightly above bottom SkillBar for portrait playability
    const maxCamX = Math.max(0, WORLD_W - this.internalW);
    const maxCamY = Math.max(0, WORLD_H - this.internalH);
    const targetCamX = clamp(this.player.x - this.internalW / 2, 0, maxCamX);
    const targetCamY = clamp(this.player.y - this.internalH * 0.44, 0, maxCamY);
    const follow = 1 - Math.exp(-7.5 * dt);
    this.camX += (targetCamX - this.camX) * follow;
    this.camY += (targetCamY - this.camY) * follow;
    this.updateMouseWorld();
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const target = this.targets.find((t) => t.id === pr.targetId && t.hp > 0);
      if (!target) {
        this.projectiles.splice(i, 1);
        continue;
      }
      const dx = target.x - pr.x;
      const dy = (target.y - 16) - pr.y;
      const d = Math.hypot(dx, dy);
      const step = pr.speed * dt;
      if (d <= step + 8) {
        this.aggroPack(target);
        this.damageEnemy(target, pr.damage, 'magic', 0);
        target.playerThreat += pr.isAutoAttack ? 18 : 28;
        this.spawnParticles(target.x, target.y - 16, pr.color, 8);
        this.projectiles.splice(i, 1);
      } else {
        pr.x += (dx / d) * step;
        pr.y += (dy / d) * step;
        if (Math.random() < 0.5) {
          this.particles.push({
            x: pr.x,
            y: pr.y,
            vx: (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.5) * 14,
            size: 2,
            color: pr.color,
            life: 0.16,
            maxLife: 0.16,
          });
        }
      }
    }
  }

  private updateGroundZones(dt: number): void {
    for (let i = this.groundZones.length - 1; i >= 0; i--) {
      const z = this.groundZones[i];
      z.life -= dt;
      if (z.life <= 0) this.groundZones.splice(i, 1);
    }
  }

  private updatePlayer(dt: number): void {
    const cls = CLASSES[this.classId];
    this.player.energy = Math.min(
      this.player.maxEnergy,
      this.player.energy + this.getEffectiveEnergyRegen() * dt
    );

    if (this.player.aegisTimer > 0) {
      this.player.aegisTimer = Math.max(0, this.player.aegisTimer - dt);
      this.player.regenTickAcc += dt;
      if (this.player.regenTickAcc >= 0.5 && this.player.hp < this.player.maxHp) {
        this.player.regenTickAcc -= 0.5;
        const regenAmt = 14;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + regenAmt);
        this.stats.healingReceived += regenAmt;
        this.spawnFloatingText(this.player.x, this.player.y - 34, `+${regenAmt}`, '#4ADE80', 8);
      }
    } else {
      this.player.regenTickAcc = 0;
    }

    const pTile = worldToTile(this.player.x, this.player.y);
    const anyAggroed = this.getLivingTargets().some((t) => t.aggroed);
    if (isInOutpost(pTile.gx, pTile.gy) && !anyAggroed && this.player.hp < this.player.maxHp) {
      this.player.sanctuaryTickAcc += dt;
      if (this.player.sanctuaryTickAcc >= 0.6) {
        this.player.sanctuaryTickAcc -= 0.6;
        const healAmt = Math.min(this.player.maxHp - this.player.hp, 26);
        this.player.hp += healAmt;
        this.stats.healingReceived += healAmt;
        this.spawnFloatingText(this.player.x, this.player.y - 34, `+${healAmt}`, '#4ADE80', 8);
      }
    } else {
      this.player.sanctuaryTickAcc = 0;
    }

    if (this.player.vowTimer > 0) this.player.vowTimer = Math.max(0, this.player.vowTimer - dt);
    if (this.player.thornsTimer > 0) this.player.thornsTimer = Math.max(0, this.player.thornsTimer - dt);
    if (this.player.poisonWeaponTimer > 0) {
      this.player.poisonWeaponTimer = Math.max(0, this.player.poisonWeaponTimer - dt);
    }
    if (this.player.invisibleTimer > 0) {
      this.player.invisibleTimer = Math.max(0, this.player.invisibleTimer - dt);
    }
    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
    if (this.player.attackAnim > 0) this.player.attackAnim = Math.max(0, this.player.attackAnim - dt);

    const pxSpeed = this.getEffectiveMoveSpeed() * SPEED_SCALE;
    if (this.autoAttackTimer > 0) {
      this.autoAttackTimer = Math.max(0, this.autoAttackTimer - dt);
    }

    const lockedTarget = this.getSelectedTarget();
    const blocked = this.buildBlockedSet();

    if (lockedTarget) {
      const dTargetNow = dist(this.player.x, this.player.y, lockedTarget.x, lockedTarget.y);
      if (cls.isRanged && dTargetNow <= cls.attackRange) {
        // Ranged Warlock stops as soon as inside cast range
        this.playerPath = [];
        this.pathGoalTile = null;
      } else {
        const movedTile =
          !this.lastTrackedTargetTile ||
          this.lastTrackedTargetTile.gx !== lockedTarget.gx ||
          this.lastTrackedTargetTile.gy !== lockedTarget.gy;
        if (movedTile) {
          this.computePathAdjacentToTile({ gx: lockedTarget.gx, gy: lockedTarget.gy });
          this.lastTrackedTargetTile = { gx: lockedTarget.gx, gy: lockedTarget.gy };
        }
      }
    } else if (this.playerPath.length > 0 && this.pathGoalTile) {
      const nextTile = this.playerPath[0];
      if (blocked.has(tileKey(nextTile.gx, nextTile.gy))) {
        if (this.pendingNpcTalk) this.computePathAdjacentToTile(NPC_TILE);
        else this.computePathToFloor(this.pathGoalTile);
      }
    }

    if (this.playerPath.length > 0) {
      const nextNode = this.playerPath[0];
      const nextPos = tileToWorld(nextNode.gx, nextNode.gy);
      const dx = nextPos.x - this.player.x;
      const dy = nextPos.y - this.player.y;
      const d = Math.hypot(dx, dy);
      const step = pxSpeed * dt;

      if (d <= Math.max(2, step)) {
        this.player.x = nextPos.x;
        this.player.y = nextPos.y;
        this.playerPath.shift();
        if (this.playerPath.length === 0) {
          this.pathGoalTile = null;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.moving = false;
        }
      } else {
        this.player.vx = (dx / d) * pxSpeed;
        this.player.vy = (dy / d) * pxSpeed;
        this.player.x += this.player.vx * dt;
        this.player.y += this.player.vy * dt;
        this.player.moving = true;
        this.player.angle = Math.atan2(dy, dx);
        if (Math.abs(this.player.vx) > 2) this.player.facingRight = this.player.vx >= 0;
      }
    } else {
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.moving = false;
    }

    if (
      this.pendingNpcTalk &&
      dist(this.player.x, this.player.y, this.npcPos.x, this.npcPos.y) <= NPC_INTERACT_RADIUS
    ) {
      this.pendingNpcTalk = false;
      this.playerPath = [];
      this.pathGoalTile = null;
      this.player.moving = false;
      this.player.facingRight = this.npcPos.x >= this.player.x;
      this.dialogOpen = true;
      this.emitSnapshot(true);
    }

    if (lockedTarget && !this.player.moving) {
      const curTile = worldToTile(this.player.x, this.player.y);
      const chebyshev = Math.max(Math.abs(curTile.gx - lockedTarget.gx), Math.abs(curTile.gy - lockedTarget.gy));
      const dTarget = dist(this.player.x, this.player.y, lockedTarget.x, lockedTarget.y);
      const reach = cls.isRanged ? cls.attackRange : PLAYER_FOOT_R + lockedTarget.footRadius + 28;
      const dx = lockedTarget.x - this.player.x;
      const dy = lockedTarget.y - this.player.y;
      this.player.angle = Math.atan2(dy, dx);
      if (Math.abs(dx) > 2) this.player.facingRight = dx >= 0;

      if ((cls.isRanged ? dTarget <= reach : chebyshev <= 1 || dTarget <= reach) && this.autoAttackTimer <= 0) {
        this.performAutoAttack(lockedTarget);
      }
    }

    this.player.x = clamp(this.player.x, TILE + PLAYER_FOOT_R, WORLD_W - TILE - PLAYER_FOOT_R);
    this.player.y = clamp(this.player.y, TILE * 2 + PLAYER_FOOT_R, WORLD_H - TILE - PLAYER_FOOT_R);
  }

  private performAutoAttack(target: EnemyEntity): void {
    const cls = CLASSES[this.classId];
    this.autoAttackTimer = cls.attackInterval;
    this.player.attackAnim = 0.2;
    const ang = Math.atan2(target.y - this.player.y, target.x - this.player.x);
    this.player.angle = ang;
    this.player.facingRight = Math.cos(ang) >= 0;

    if (this.player.invisibleTimer > 0) this.breakInvisibility(false);

    if (cls.isRanged) {
      sfx.orb();
      const mag = Math.round(cls.magicPower * 0.62 + Math.random() * 8);
      this.projectiles.push({
        x: this.player.x,
        y: this.player.y - 18,
        targetId: target.id,
        speed: 340,
        damage: mag,
        color: '#A855F7',
        accent: '#F3E8FF',
        radius: 4,
        isAutoAttack: true,
      });
      return;
    }

    sfx.strike();
    this.aggroPack(target);
    this.slashes.push({
      x: this.player.x,
      y: this.player.y - 16,
      angle: ang,
      radius: 44,
      spread: Math.PI * 0.56,
      color: this.classId === 'rogue' ? '#A7F3D0' : '#E2E8F0',
      life: 0.18,
      maxLife: 0.18,
    });

    const phys = Math.round(cls.physPower * 0.65 + Math.random() * 9);
    this.damageEnemy(target, phys, 'physical', (Math.random() - 0.5) * 16);
    if (this.classId === 'rogue') this.tryConsumePoisonWeapon(target);
    target.playerThreat += 18;
    this.spawnParticles(target.x, target.y - 16, '#F8FAFC', 5);
  }

  private spawnMobAtHome(enemy: EnemyEntity): void {
    const homePos = tileToWorld(enemy.homeGx, enemy.homeGy);
    enemy.gx = enemy.homeGx;
    enemy.gy = enemy.homeGy;
    enemy.x = homePos.x;
    enemy.y = homePos.y;
    enemy.hp = enemy.maxHp;
    enemy.state = 'SPAWNING';
    enemy.deathAnimTimer = 0;
    enemy.respawnTimer = 0;
    enemy.spawnAnimTimer = MOB_SPAWN_DURATION;
    enemy.path = [];
    enemy.pathRecalcTimer = 0;
    enemy.patrolTarget = null;
    enemy.patrolWaitTimer = 2.0 + Math.random() * 2.0;
    enemy.aggroed = false;
    enemy.playerThreat = 0;
    enemy.tauntTimer = 0;
    enemy.slowTimer = 0;
    enemy.chainedTimer = 0;
    enemy.stunTimer = 0;
    enemy.poisonTimer = 0;
    enemy.bleedTimer = 0;
    enemy.drainTimer = 0;
    enemy.voidCurseTimer = 0;
    enemy.ruinLinkTimer = 0;
    enemy.ruinLinkRole = 'none';
    enemy.ruinLinkGroupId = 0;
    enemy.hitFlash = 0;
    enemy.attackAnim = 0;
    enemy.meleeWindup = null;
    enemy.meleeTimer = 1.0 + Math.random() * 0.5;
    this.spawnRing(enemy.x, enemy.y, 38, '#6EE7B7', 0.5, 2);
    this.spawnParticles(enemy.x, enemy.y - 14, '#6EE7B7', 10);
  }

  private computeMobPathAdjacentTo(enemy: EnemyEntity, goalTile: GridPos): void {
    const start: GridPos = { gx: enemy.gx, gy: enemy.gy };
    const blocked = this.buildBlockedSet(enemy.id, true);
    const startK = tileKey(start.gx, start.gy);

    if (Math.max(Math.abs(start.gx - goalTile.gx), Math.abs(start.gy - goalTile.gy)) <= 1) {
      enemy.path = [];
      return;
    }

    const candidates: GridPos[] = [];
    for (const dir of DIRS_8) {
      const gx = goalTile.gx + dir.dx;
      const gy = goalTile.gy + dir.dy;
      if (!isInGrid(gx, gy)) continue;
      if (!blocked.has(tileKey(gx, gy)) || tileKey(gx, gy) === startK) {
        candidates.push({ gx, gy });
      }
    }
    candidates.sort(
      (a, b) => Math.hypot(a.gx - start.gx, a.gy - start.gy) - Math.hypot(b.gx - start.gx, b.gy - start.gy)
    );

    for (const cand of candidates) {
      const p = findGridPath(start, cand, blocked);
      if (p.length > 0) {
        enemy.path = p;
        return;
      }
    }
    enemy.path = [];
  }

  private stepMobAlongGridPath(enemy: EnemyEntity, moveSpeed: number, dt: number): boolean {
    if (enemy.path.length === 0) {
      enemy.moving = false;
      return false;
    }

    const nextNode = enemy.path[0];
    // Stop cleanly if another living mob just stepped onto our next node
    const blocked = this.buildBlockedSet(enemy.id, false);
    if (blocked.has(tileKey(nextNode.gx, nextNode.gy))) {
      enemy.path = [];
      enemy.pathRecalcTimer = 0.25;
      enemy.moving = false;
      return false;
    }

    const nextPos = tileToWorld(nextNode.gx, nextNode.gy);
    const dx = nextPos.x - enemy.x;
    const dy = nextPos.y - enemy.y;
    const d = Math.hypot(dx, dy);
    const step = moveSpeed * dt;

    if (d <= Math.max(2, step)) {
      enemy.x = nextPos.x;
      enemy.y = nextPos.y;
      enemy.gx = nextNode.gx;
      enemy.gy = nextNode.gy;
      enemy.path.shift();
      enemy.moving = enemy.path.length > 0;
    } else {
      enemy.x += (dx / d) * step;
      enemy.y += (dy / d) * step;
      enemy.facingRight = dx >= 0;
      enemy.moving = true;
      // Keep logical tile synced to current occupied center tile
      const cur = worldToTile(enemy.x, enemy.y);
      if (!this.staticBlocked.has(tileKey(cur.gx, cur.gy))) {
        enemy.gx = cur.gx;
        enemy.gy = cur.gy;
      }
    }
    return true;
  }

  private updateTargets(dt: number): void {
    for (const enemy of this.targets) {
      this.updateSingleMob(enemy, dt);
    }
  }

  private updateSingleMob(enemy: EnemyEntity, dt: number): void {
    // Handle death dissolution -> completely gone (no ghost!) -> respawn timer -> spawn pop-in
    if (enemy.state === 'DYING') {
      enemy.deathAnimTimer = Math.max(0, enemy.deathAnimTimer - dt);
      enemy.respawnTimer = Math.max(0, enemy.respawnTimer - dt);
      if (enemy.deathAnimTimer <= 0) {
        enemy.state = 'DEAD';
      }
      return;
    }

    if (enemy.state === 'DEAD') {
      enemy.respawnTimer = Math.max(0, enemy.respawnTimer - dt);
      if (enemy.respawnTimer <= 0) {
        this.spawnMobAtHome(enemy);
      }
      return;
    }

    if (enemy.state === 'SPAWNING') {
      enemy.spawnAnimTimer = Math.max(0, enemy.spawnAnimTimer - dt);
      if (enemy.spawnAnimTimer <= 0) {
        enemy.state = 'ALIVE';
      }
      return;
    }

    if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    if (enemy.tauntTimer > 0) enemy.tauntTimer = Math.max(0, enemy.tauntTimer - dt);
    if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
    if (enemy.chainedTimer > 0) enemy.chainedTimer = Math.max(0, enemy.chainedTimer - dt);
    if (enemy.attackAnim > 0) enemy.attackAnim = Math.max(0, enemy.attackAnim - dt);
    if (enemy.pathRecalcTimer > 0) enemy.pathRecalcTimer = Math.max(0, enemy.pathRecalcTimer - dt);
    if (enemy.voidCurseTimer > 0) enemy.voidCurseTimer = Math.max(0, enemy.voidCurseTimer - dt);
    if (enemy.ruinLinkTimer > 0) {
      enemy.ruinLinkTimer = Math.max(0, enemy.ruinLinkTimer - dt);
      if (enemy.ruinLinkTimer <= 0) {
        enemy.ruinLinkRole = 'none';
        enemy.ruinLinkGroupId = 0;
      }
    }

    // Periodic DoT ticks: Poison (Ladino), Bleed (Ladino), Essence Drain (Bruxo)
    if (enemy.poisonTimer > 0) {
      enemy.poisonTimer = Math.max(0, enemy.poisonTimer - dt);
      enemy.poisonTickAcc += dt;
      if (enemy.poisonTickAcc >= 1.0) {
        enemy.poisonTickAcc -= 1.0;
        this.damageEnemy(enemy, enemy.poisonDmg, 'physical', -10);
        this.spawnParticles(enemy.x, enemy.y - 18, '#A3E635', 4);
        if (enemy.hp <= 0) return;
      }
    }
    if (enemy.bleedTimer > 0) {
      enemy.bleedTimer = Math.max(0, enemy.bleedTimer - dt);
      enemy.bleedTickAcc += dt;
      if (enemy.bleedTickAcc >= 1.0) {
        enemy.bleedTickAcc -= 1.0;
        this.damageEnemy(enemy, enemy.bleedDmg, 'physical', 10);
        this.spawnParticles(enemy.x, enemy.y - 18, '#FB7185', 4);
        if (enemy.hp <= 0) return;
      }
    }
    if (enemy.drainTimer > 0) {
      enemy.drainTimer = Math.max(0, enemy.drainTimer - dt);
      enemy.drainTickAcc += dt;
      if (enemy.drainTickAcc >= 1.0) {
        enemy.drainTickAcc -= 1.0;
        this.damageEnemy(enemy, enemy.drainDmg, 'magic', 0);
        const healAmt = Math.max(1, Math.round(enemy.drainDmg * 0.55));
        if (this.player.alive && this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
          this.stats.healingReceived += healAmt;
          this.spawnFloatingText(this.player.x, this.player.y - 36, `+${healAmt}`, '#F472B6', 8);
        }
        this.beams.push({
          x1: enemy.x,
          y1: enemy.y - 16,
          x2: this.player.x,
          y2: this.player.y - 18,
          color: '#F472B6',
          life: 0.2,
          maxLife: 0.2,
        });
        if (enemy.hp <= 0) return;
      }
    }

    if (enemy.stunTimer > 0) {
      enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      enemy.moving = false;
      return;
    }

    const dToPlayer = dist(enemy.x, enemy.y, this.player.x, this.player.y);
    const homePos = tileToWorld(enemy.homeGx, enemy.homeGy);
    const dFromHome = dist(enemy.x, enemy.y, homePos.x, homePos.y);
    const playerTile = worldToTile(this.player.x, this.player.y);
    const chebyshevToPlayer = Math.max(
      Math.abs(enemy.gx - playerTile.gx),
      Math.abs(enemy.gy - playerTile.gy)
    );

    if (!enemy.aggroed && dToPlayer <= MOB_AGGRO_RADIUS && this.player.alive && this.player.invisibleTimer <= 0) {
      this.aggroPack(enemy);
    } else if (enemy.aggroed && dFromHome > MOB_LEASH_RADIUS && enemy.tauntTimer <= 0) {
      enemy.aggroed = false;
      enemy.meleeWindup = null;
      enemy.playerThreat = 0;
      enemy.path = findGridPath(
        { gx: enemy.gx, gy: enemy.gy },
        { gx: enemy.homeGx, gy: enemy.homeGy },
        this.buildBlockedSet(enemy.id, true)
      );
    }

    const inSmoke = this.isEnemyInSmoke(enemy);
    const speedMult = (enemy.slowTimer > 0 ? 0.65 : 1.0) * (inSmoke ? 0.62 : 1.0);

    if (enemy.meleeWindup) {
      enemy.moving = false;
      enemy.meleeWindup.elapsed += dt * speedMult;
      if (enemy.meleeWindup.elapsed >= enemy.meleeWindup.duration) {
        const mw = enemy.meleeWindup;
        enemy.meleeWindup = null;
        enemy.attackAnim = 0.24;
        sfx.bossMelee();
        this.slashes.push({
          x: enemy.x,
          y: enemy.y - 16,
          angle: mw.angle,
          radius: mw.range * 0.72,
          spread: Math.PI * 0.56,
          color: '#F43F5E',
          accent: '#FFE4E6',
          life: 0.2,
          maxLife: 0.2,
        });
        if (dist(enemy.x, enemy.y, this.player.x, this.player.y) <= mw.range + 16) {
          if (inSmoke && Math.random() < 0.35) {
            this.spawnFloatingText(this.player.x, this.player.y - 38, 'ERROU!', '#CBD5E1', 9);
          } else {
            this.damagePlayer(mw.damage, enemy);
          }
        }
      }
      return;
    }

    if (enemy.aggroed && this.player.alive) {
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      enemy.angle = Math.atan2(dy, dx);
      if (Math.abs(dx) > 2) enemy.facingRight = dx >= 0;

      const moveSpeed = 39 * WORLD_SCALE * speedMult;
      if (chebyshevToPlayer > 1) {
        if (enemy.pathRecalcTimer <= 0) {
          this.computeMobPathAdjacentTo(enemy, playerTile);
          enemy.pathRecalcTimer = 0.35;
        }
        this.stepMobAlongGridPath(enemy, moveSpeed, dt);
      } else {
        enemy.path = [];
        enemy.moving = false;
      }

      enemy.meleeTimer -= dt * speedMult;
      if (enemy.meleeTimer <= 0 && (chebyshevToPlayer <= 1 || dToPlayer <= PLAYER_FOOT_R + enemy.footRadius + 30)) {
        enemy.meleeTimer = 1.9 + Math.random() * 0.4;
        enemy.meleeWindup = {
          angle: enemy.angle,
          range: 28 * WORLD_SCALE,
          elapsed: 0,
          duration: 0.42,
          damage: 48 + Math.round(Math.random() * 14),
        };
      }
    } else {
      // Grid-aligned A* patrol around home tile
      if (enemy.path.length > 0) {
        this.stepMobAlongGridPath(enemy, 18 * WORLD_SCALE * speedMult, dt);
      } else {
        enemy.moving = false;
        enemy.patrolWaitTimer -= dt;
        if (enemy.patrolWaitTimer <= 0) {
          const candX = enemy.homeGx + Math.floor(Math.random() * 3) - 1;
          const candY = enemy.homeGy + Math.floor(Math.random() * 3) - 1;
          const blocked = this.buildBlockedSet(enemy.id, true);
          if (isInGrid(candX, candY) && !blocked.has(tileKey(candX, candY))) {
            enemy.path = findGridPath({ gx: enemy.gx, gy: enemy.gy }, { gx: candX, gy: candY }, blocked);
          }
          enemy.patrolWaitTimer = 2.6 + Math.random() * 2.5;
        }
      }
    }
  }

  private updateVfx(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy *= 0.92;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.vx *= 0.94;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const prog = 1 - clamp(r.life / r.maxLife, 0, 1);
      r.radius = 8 + (r.maxRadius - 8) * (1 - Math.pow(1 - prog, 3));
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.cracks.length - 1; i >= 0; i--) {
      this.cracks[i].life -= dt;
      if (this.cracks[i].life <= 0) this.cracks.splice(i, 1);
    }
  }

  // ==================== CRISP INTEGER-ZOOM PIXEL RENDERER ====================

  private render(): void {
    const ctx = this.bctx;
    ctx.imageSmoothingEnabled = false;

    const icamX = Math.round(this.camX);
    const icamY = Math.round(this.camY);

    ctx.fillStyle = '#09070d';
    ctx.fillRect(0, 0, this.internalW, this.internalH);

    ctx.save();
    ctx.translate(-icamX, -icamY);

    // 1. Pre-baked 32×32 terrain slice
    ctx.drawImage(
      this.mapCacheCanvas,
      icamX,
      icamY,
      this.internalW,
      this.internalH,
      icamX,
      icamY,
      this.internalW,
      this.internalH
    );

    // 2. Outpost wall torches & flickering warm pools
    const flicker = Math.floor(this.worldTime * 7) % 3;
    for (let i = 0; i < OUTPOST_TORCHES.length; i++) {
      const t = OUTPOST_TORCHES[i];
      const f = (flicker + i) % 3;
      const hr = f === 1 ? 52 : 44;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
      ctx.fillRect(Math.round(t.x - hr), Math.round(t.y - hr + 12), hr * 2, Math.round(hr * 1.4));
      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.fillRect(Math.round(t.x - hr * 0.5), Math.round(t.y - hr * 0.5 + 12), hr, Math.round(hr * 0.9));
      ctx.drawImage(this.atlas.tiles.torch[f], Math.round(t.x - 8), Math.round(t.y - 12));
    }

    // 3. Campfire warm halo
    const cf = tileToWorld(CAMPFIRE_TILE.gx, CAMPFIRE_TILE.gy);
    const cfFrame = Math.floor(this.worldTime * 8) % 3;
    const cHr = cfFrame === 1 ? 70 : 58;
    ctx.fillStyle = 'rgba(249, 115, 22, 0.09)';
    ctx.fillRect(Math.round(cf.x - cHr), Math.round(cf.y - cHr * 0.72), cHr * 2, Math.round(cHr * 1.45));
    ctx.fillStyle = 'rgba(251, 191, 36, 0.1)';
    ctx.fillRect(Math.round(cf.x - cHr * 0.5), Math.round(cf.y - cHr * 0.4), cHr, Math.round(cHr * 0.8));

    // 4. Ground zones (Smoke Bomb, Singularity, Void Curse), floor cracks & mob melee windups
    this.drawGroundZones(ctx);
    this.drawFloorCracks(ctx);
    this.drawMobWindups(ctx);

    // 5. Grid A* path breadcrumbs & destination bracket
    this.drawGridPathTrail(ctx);

    // 6. Ground rings & burst beams
    this.drawPixelRings(ctx);
    this.drawPixelBeams(ctx);

    // 7. Depth-sorted world props, NPC, Player, and Raiders
    const renderList: { y: number; draw: () => void }[] = [];

    for (const prop of this.props) {
      if (
        prop.x < icamX - 64 ||
        prop.x > icamX + this.internalW + 64 ||
        prop.y < icamY - 64 ||
        prop.y > icamY + this.internalH + 64
      ) {
        continue;
      }
      renderList.push({
        y: prop.y + (prop.kind === 'banner' ? -6 : 6),
        draw: () => this.drawProp(ctx, prop, cfFrame),
      });
    }

    renderList.push({ y: this.npcPos.y, draw: () => this.drawNpcSprite(ctx) });
    renderList.push({ y: this.player.y, draw: () => this.drawPlayerSprite(ctx) });

    for (const enemy of this.targets) {
      if (enemy.state === 'DEAD') continue;
      if (
        enemy.x < icamX - 56 ||
        enemy.x > icamX + this.internalW + 56 ||
        enemy.y < icamY - 56 ||
        enemy.y > icamY + this.internalH + 56
      ) {
        continue;
      }
      renderList.push({ y: enemy.y, draw: () => this.drawMobSprite(ctx, enemy) });
    }

    renderList.sort((a, b) => a.y - b.y);
    for (const item of renderList) item.draw();

    // 8. Live persistent pixel chains & Warlock Ruin Links
    this.drawActiveLeadChains(ctx);
    this.drawActiveRuinLinks(ctx);

    // 9. Projectiles, slashes, particles, overhead status markers & floating numbers
    this.drawProjectiles(ctx);
    this.drawPixelSlashes(ctx);
    this.drawPixelParticles(ctx);
    this.drawNpcMarker(ctx);
    for (const enemy of this.targets) {
      if (enemy.hp > 0 && (enemy.aggroed || enemy.tauntTimer > 0)) {
        this.drawMobAggroTag(ctx, enemy);
      }
    }
    this.drawFloatingTexts(ctx);

    ctx.restore();

    // 10. Off-camera objective pointer & crisp crosshair
    this.drawObjectivePointer(ctx, icamX, icamY);
    this.drawPixelCrosshair(ctx, icamX, icamY);

    // 11. Blit at exact integer zoom to fill viewport crisply
    const dctx = this.displayCtx;
    dctx.fillStyle = '#09070d';
    dctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      const mag = Math.round(this.shakeIntensity * (this.shakeTime / 0.35) * this.pixelZoom);
      sx = Math.round((Math.random() - 0.5) * 2 * Math.max(1, mag));
      sy = Math.round((Math.random() - 0.5) * 2 * Math.max(1, mag));
    }

    dctx.imageSmoothingEnabled = false;
    dctx.drawImage(
      this.bufferCanvas,
      0,
      0,
      this.internalW,
      this.internalH,
      this.drawX + sx,
      this.drawY + sy,
      this.drawW,
      this.drawH
    );
  }

  private drawProp(ctx: CanvasRenderingContext2D, prop: PropItem, cfFrame: number): void {
    const x = Math.round(prop.x);
    const y = Math.round(prop.y);
    switch (prop.kind) {
      case 'tree':
        this.drawFootShadow(ctx, x + 4, y + 6, 36, 12);
        ctx.drawImage(this.atlas.tiles.tree, x - 24, y - 44);
        break;
      case 'crate':
        this.drawFootShadow(ctx, x + 3, y + 5, 28, 9);
        ctx.drawImage(this.atlas.tiles.crate, x - 16, y - 22);
        break;
      case 'rock':
        this.drawFootShadow(ctx, x + 3, y + 5, 28, 10);
        ctx.drawImage(this.atlas.tiles.rock, x - 16, y - 20);
        break;
      case 'pillar':
        this.drawFootShadow(ctx, x + 3, y + 6, 26, 10);
        ctx.drawImage(this.atlas.tiles.pillar, x - 16, y - 38);
        break;
      case 'banner':
        ctx.drawImage(this.atlas.tiles.banner, x - 12, y - 34);
        break;
      case 'campfire':
        ctx.drawImage(this.atlas.tiles.campfire[cfFrame], x - 16, y - 20);
        break;
    }
  }

  private drawNpcSprite(ctx: CanvasRenderingContext2D): void {
    const x = Math.round(this.npcPos.x);
    const y = Math.round(this.npcPos.y);
    this.drawFootShadow(ctx, x, y + 4, 24, 8);
    this.drawDottedPixelOval(ctx, x, y + 2, 17, 6, '#d99e32', Math.floor(this.worldTime * 2));

    const spr = Math.floor(this.worldTime * 2.2) % 2 === 0 ? this.atlas.npc.idle0 : this.atlas.npc.idle1;
    ctx.save();
    ctx.translate(x, y - 27);
    if (this.player.x < this.npcPos.x) ctx.scale(-1, 1);
    ctx.drawImage(spr, -16, 0);
    ctx.restore();
  }

  private drawNpcMarker(ctx: CanvasRenderingContext2D): void {
    const x = Math.round(this.npcPos.x);
    const bob = Math.round(Math.sin(this.worldTime * 5) * 2.5);
    const y = Math.round(this.npcPos.y - 42 + bob);

    if (this.contractStatus === 'COMPLETED') {
      ctx.fillStyle = '#08060c';
      ctx.fillRect(x - 7, y - 6, 14, 12);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(x - 4, y, 2, 2);
      ctx.fillRect(x - 2, y + 2, 2, 2);
      ctx.fillRect(x, y, 2, 2);
      ctx.fillRect(x + 2, y - 2, 2, 3);
      return;
    }

    const ready = this.contractStatus === 'READY_TO_TURN_IN';
    const active = this.contractStatus === 'ACTIVE';
    const blink = Math.floor(this.worldTime * 8) % 2 === 0;

    ctx.fillStyle = '#08060c';
    ctx.fillRect(x - 7, y - 8, 14, 16);
    ctx.fillStyle = ready ? (blink ? '#f59e0b' : '#b45309') : active ? '#334155' : '#451a03';
    ctx.fillRect(x - 6, y - 7, 12, 14);
    ctx.fillStyle = ready ? '#fde047' : active ? '#64748b' : '#d97706';
    ctx.fillRect(x - 6, y - 7, 12, 1);

    ctx.font = '700 10px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ready ? '#fef08a' : active ? '#cbd5e1' : '#fde047';
    ctx.fillText(active || ready ? '?' : '!', x, y + 0.5);

    if (ready && blink) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x - 9, y - 1, 2, 2);
      ctx.fillRect(x + 7, y - 1, 2, 2);
    }
  }

  private drawObjectivePointer(ctx: CanvasRenderingContext2D, icamX: number, icamY: number): void {
    if (this.phase !== 'PLAYING' || this.contractStatus === 'COMPLETED') return;

    let targetPos: Vec2 | null = null;
    let color = '#fde047';

    if (this.contractStatus === 'ACTIVE') {
      const nearest = this.getNearestLivingTarget(this.player.x, this.player.y);
      if (nearest) {
        targetPos = { x: nearest.x, y: nearest.y };
        color = '#fb7185';
      }
    } else if (this.contractStatus === 'READY_TO_TURN_IN' || this.contractStatus === 'AVAILABLE') {
      targetPos = this.npcPos;
      color = '#fde047';
    }

    if (!targetPos) return;
    const sx = targetPos.x - icamX;
    const sy = targetPos.y - icamY;
    if (sx > 24 && sx < this.internalW - 24 && sy > 96 && sy < this.internalH - 130) return;

    const ang = Math.atan2(sy - this.internalH * 0.44, sx - this.internalW / 2);
    const maxX = Math.max(30, this.internalW / 2 - 22);
    const maxY = Math.max(40, this.internalH * 0.34);
    const px = Math.round(clamp(this.internalW / 2 + Math.cos(ang) * maxX, 20, this.internalW - 20));
    const py = Math.round(clamp(this.internalH * 0.44 + Math.sin(ang) * maxY, 108, this.internalH - 138));

    ctx.fillStyle = '#08060c';
    ctx.fillRect(px - 6, py - 6, 12, 12);
    ctx.fillStyle = color;
    ctx.fillRect(px - 4, py - 4, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 1, py - 1, 2, 2);
  }

  private drawGridPathTrail(ctx: CanvasRenderingContext2D): void {
    if (this.playerPath.length === 0) return;

    const chasing = this.selectedTargetId !== null;
    const npcWalk = this.pendingNpcTalk;
    const trailCol = npcWalk
      ? 'rgba(250, 204, 21, 0.5)'
      : chasing
      ? 'rgba(251, 113, 133, 0.45)'
      : 'rgba(125, 211, 252, 0.42)';
    const stepPhase = Math.floor(this.worldTime * 8);

    for (let i = 0; i < this.playerPath.length; i++) {
      const node = this.playerPath[i];
      const pos = tileToWorld(node.gx, node.gy);
      const isGoal = i === this.playerPath.length - 1;

      if (!isGoal) {
        const bright = (i - stepPhase) % 3 === 0;
        ctx.fillStyle = bright
          ? npcWalk
            ? 'rgba(254, 240, 138, 0.85)'
            : chasing
            ? 'rgba(254, 240, 138, 0.78)'
            : 'rgba(186, 230, 253, 0.75)'
          : trailCol;
        ctx.fillRect(Math.round(pos.x - 2), Math.round(pos.y - 2), 4, 4);
      } else {
        const mx = Math.round(pos.x);
        const my = Math.round(pos.y);
        const tx = node.gx * TILE;
        const ty = node.gy * TILE;
        const pulse = stepPhase % 2 === 0;

        ctx.fillStyle = npcWalk
          ? 'rgba(250, 204, 21, 0.14)'
          : chasing
          ? 'rgba(244, 63, 94, 0.14)'
          : 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(tx + 2, ty + 2, TILE - 4, TILE - 4);

        const corner = npcWalk
          ? '#FDE047'
          : chasing
          ? pulse
            ? '#FB7185'
            : '#FEF08A'
          : pulse
          ? '#7DD3FC'
          : '#BAE6FD';
        ctx.fillStyle = corner;
        ctx.fillRect(tx + 2, ty + 2, 6, 2);
        ctx.fillRect(tx + 2, ty + 2, 2, 6);
        ctx.fillRect(tx + TILE - 8, ty + 2, 6, 2);
        ctx.fillRect(tx + TILE - 4, ty + 2, 2, 6);
        ctx.fillRect(tx + 2, ty + TILE - 4, 6, 2);
        ctx.fillRect(tx + 2, ty + TILE - 8, 2, 6);
        ctx.fillRect(tx + TILE - 8, ty + TILE - 4, 6, 2);
        ctx.fillRect(tx + TILE - 4, ty + TILE - 8, 2, 6);

        ctx.fillStyle = '#FDE047';
        ctx.fillRect(mx - 1, my - 1, 2, 2);
      }
    }
  }

  private drawFootShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(rx - Math.floor(w / 2) + 3, ry - Math.floor(h / 2), w - 6, h);
    ctx.fillRect(rx - Math.floor(w / 2), ry - Math.floor(h / 2) + 2, w, Math.max(1, h - 4));
  }

  private drawPlayerSprite(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const invisible = p.invisibleTimer > 0 && p.alive;

    this.drawFootShadow(ctx, x, y + 3, 24, 8);

    const set = this.atlas.player[this.classId][this.buildId];
    let sprite = set.idle0;
    if (p.attackAnim > 0) sprite = set.attack;
    else if (p.moving) sprite = Math.floor(this.worldTime * 8) % 2 === 0 ? set.walk0 : set.walk1;
    else sprite = Math.floor(this.worldTime * 2.5) % 2 === 0 ? set.idle0 : set.idle1;

    if (p.thornsTimer > 0 && p.alive) {
      for (let i = 0; i < 8; i++) {
        const a = this.worldTime * 2.8 + (i * Math.PI * 2) / 8;
        const tx = Math.round(x + Math.cos(a) * 22);
        const ty = Math.round(y - 16 + Math.sin(a) * 14);
        ctx.fillStyle = '#08060c';
        ctx.fillRect(tx - 2, ty - 2, 6, 6);
        ctx.fillStyle = i % 2 === 0 ? '#E9D5FF' : '#A855F7';
        ctx.fillRect(tx - 1, ty - 1, 4, 4);
      }
    }

    if (p.vowTimer > 0 && p.alive) {
      this.drawDottedPixelOval(ctx, x, y + 2, 24, 9, '#F472B6', Math.floor(this.worldTime * 5));
    }

    if (p.poisonWeaponTimer > 0 && p.alive) {
      this.drawDottedPixelOval(ctx, x, y + 2, 20, 7, '#A3E635', Math.floor(this.worldTime * 7));
    }

    if (p.aegisTimer > 0 && p.alive) {
      const col = Math.floor(this.worldTime * 10) % 2 === 0 ? '#7DD3FC' : '#38BDF8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(x - 19, y - 34, 38, 34);
      ctx.fillStyle = col;
      ctx.fillRect(x - 14, y - 36, 28, 2);
      ctx.fillRect(x - 14, y + 2, 28, 2);
      ctx.fillRect(x - 20, y - 30, 2, 26);
      ctx.fillRect(x + 18, y - 30, 2, 26);
    }

    ctx.save();
    ctx.translate(x, y - 27);
    if (!p.facingRight) ctx.scale(-1, 1);
    if (!p.alive) ctx.globalAlpha = 0.4;
    else if (invisible) ctx.globalAlpha = 0.38;
    ctx.drawImage(sprite, -16, 0);
    if (p.hitFlash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(-16, 0, 32, 32);
    }
    ctx.restore();

    if (p.alive) {
      const bw = 28;
      const ratio = clamp(p.hp / p.maxHp, 0, 1);
      ctx.fillStyle = '#08060c';
      ctx.fillRect(x - bw / 2 - 1, y + 7, bw + 2, 5);
      ctx.fillStyle = ratio < 0.3 ? '#F43F5E' : invisible ? '#2DD4BF' : '#38BDF8';
      ctx.fillRect(x - bw / 2, y + 8, Math.round(bw * ratio), 3);
    }
  }

  private drawMobSprite(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    if (e.state === 'DEAD') return;
    const x = Math.round(e.x);
    const y = Math.round(e.y);
    const isAlive = e.state === 'ALIVE';
    const isSelected = this.selectedTargetId === e.id && isAlive && e.hp > 0;

    // Death dissolve / shrink animation (no ghost corpse!)
    if (e.state === 'DYING') {
      const p = clamp(e.deathAnimTimer / MOB_DEATH_DURATION, 0, 1); // 1 -> 0
      const scaleX = 0.25 + 0.75 * p;
      const scaleY = p;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(x, y + 4);
      ctx.scale(e.facingRight ? scaleX : -scaleX, Math.max(0.05, scaleY));
      ctx.drawImage(this.atlas.raider.idle0, -14, -31);
      ctx.restore();
      return;
    }

    // Spawn pop-in animation at original spawn tile
    if (e.state === 'SPAWNING') {
      const p = 1 - clamp(e.spawnAnimTimer / MOB_SPAWN_DURATION, 0, 1); // 0 -> 1
      const scale = 0.35 + 0.65 * (1 - Math.pow(1 - p, 3));
      this.drawFootShadow(ctx, x, y + 3, Math.round(22 * scale), 7);
      // Rising emerald spawn ring
      ctx.globalAlpha = 1 - p * 0.6;
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(x - 10, Math.round(y - 38 * p), 2, Math.round(24 * (1 - p)));
      ctx.fillRect(x + 8, Math.round(y - 32 * p), 2, Math.round(20 * (1 - p)));
      ctx.save();
      ctx.globalAlpha = clamp(p * 1.4, 0.2, 1);
      ctx.translate(x, y + 4);
      ctx.scale(e.facingRight ? scale : -scale, scale);
      ctx.drawImage(this.atlas.raider.idle0, -14, -31);
      ctx.restore();
      ctx.globalAlpha = 1;
      return;
    }

    this.drawFootShadow(ctx, x, y + 3, 22, 7);

    if (isSelected) {
      const col = Math.floor(this.worldTime * 6) % 2 === 0 ? '#FB7185' : '#FEF08A';
      this.drawDottedPixelOval(ctx, x, y + 1, 20, 8, col, Math.floor(this.worldTime * 6));
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(x - 25, y - 1, 5, 3);
      ctx.fillRect(x + 20, y - 1, 5, 3);
    }

    if (e.slowTimer > 0 && e.hp > 0) {
      this.drawDottedPixelOval(ctx, x, y + 1, 23, 9, '#EAB308', Math.floor(this.worldTime * 4));
    }

    if (e.tauntTimer > 0 && e.hp > 0) {
      this.drawDottedPixelOval(ctx, x, y + 1, 26, 10, '#F59E0B', -Math.floor(this.worldTime * 5));
    }

    let spr = this.atlas.raider.idle0;
    if (e.attackAnim > 0 || e.meleeWindup) spr = this.atlas.raider.attack;
    else if (e.moving) spr = Math.floor(this.worldTime * 8) % 2 === 0 ? this.atlas.raider.walk0 : this.atlas.raider.walk1;
    else spr = Math.floor(this.worldTime * 2.5) % 2 === 0 ? this.atlas.raider.idle0 : this.atlas.raider.idle1;

    ctx.save();
    ctx.translate(x, y - 27);
    if (!e.facingRight) ctx.scale(-1, 1);
    ctx.drawImage(spr, -14, 0);
    if (e.hitFlash > 0 && e.hp > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,228,230,0.6)';
      ctx.fillRect(-14, 0, 28, 32);
    }
    ctx.restore();

    if (e.hp > 0 && (e.hp < e.maxHp || isSelected || e.aggroed)) {
      const bw = 26;
      const ratio = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = '#08060c';
      ctx.fillRect(x - bw / 2 - 1, y + 7, bw + 2, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x - bw / 2, y + 8, Math.round(bw * ratio), 3);
    }

    if (e.stunTimer > 0 && e.hp > 0) {
      for (let i = 0; i < 3; i++) {
        const a = this.worldTime * 6 + (i * Math.PI * 2) / 3;
        const sx = Math.round(x + Math.cos(a) * 12);
        const sy = Math.round(y - 31 + Math.sin(a) * 4);
        ctx.fillStyle = '#08060c';
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
        ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#C084FC';
        ctx.fillRect(sx - 1, sy - 1, 3, 3);
      }
    }

    // Iron-gold shackles wrapped across chained mob
    if (e.slowTimer > 0 && e.hp > 0) {
      this.drawPixelChainLine(ctx, x - 14, y - 4, x + 14, y - 16, '#EAB308', '#FEF08A', 7);
      this.drawPixelChainLine(ctx, x + 14, y - 4, x - 14, y - 16, '#EAB308', '#FEF08A', 7);
    }

    // Class status pips under/around mob
    if (e.voidCurseTimer > 0 && e.hp > 0) {
      this.drawDottedPixelOval(ctx, x, y + 1, 24, 9, '#A855F7', -Math.floor(this.worldTime * 4));
    }
    if (e.poisonTimer > 0 && e.hp > 0) {
      ctx.fillStyle = '#A3E635';
      const oy = Math.round(Math.sin(this.worldTime * 6 + e.gx) * 2);
      ctx.fillRect(x - 10, y - 24 + oy, 3, 3);
      ctx.fillRect(x + 8, y - 20 - oy, 2, 2);
    }
    if (e.bleedTimer > 0 && e.hp > 0) {
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(x - 5, y - 12 + ((Math.floor(this.worldTime * 10) + e.gy) % 6), 2, 3);
    }
  }

  /** Renders ground zones for Ladino Bomba de Fumaça, Bruxo Singularidade, and Maldição do Vazio. */
  private drawGroundZones(ctx: CanvasRenderingContext2D): void {
    for (const z of this.groundZones) {
      const alpha = clamp(z.life / Math.min(0.8, z.maxLife), 0, 1);
      const cx = Math.round(z.x);
      const cy = Math.round(z.y);
      ctx.globalAlpha = alpha;

      if (z.kind === 'smoke') {
        // Layered pixel smoke puffs
        for (let i = 0; i < 12; i++) {
          const a = i * 0.52 + this.worldTime * 0.35;
          const distR = z.radius * (0.28 + (i % 3) * 0.23);
          const px = Math.round(cx + Math.cos(a) * distR);
          const py = Math.round(cy + Math.sin(a) * distR * 0.72);
          const s = 18 + (i % 3) * 6;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(100,116,139,0.32)' : 'rgba(203,213,225,0.26)';
          ctx.fillRect(px - s / 2, py - s / 2, s, Math.round(s * 0.75));
        }
        this.drawDottedPixelOval(ctx, cx, cy, z.radius, Math.round(z.radius * 0.72), '#94A3B8', Math.floor(this.worldTime * 2));
      } else if (z.kind === 'singularity') {
        ctx.fillStyle = 'rgba(15, 10, 35, 0.5)';
        ctx.fillRect(cx - z.radius * 0.5, cy - z.radius * 0.35, z.radius, z.radius * 0.7);
        this.drawDottedPixelOval(ctx, cx, cy, z.radius, Math.round(z.radius * 0.72), '#818CF8', Math.floor(this.worldTime * 9));
        this.drawDottedPixelOval(ctx, cx, cy, Math.round(z.radius * 0.55), Math.round(z.radius * 0.4), '#C084FC', -Math.floor(this.worldTime * 11));
        ctx.fillStyle = '#09070d';
        ctx.fillRect(cx - 8, cy - 6, 16, 12);
        ctx.fillStyle = '#EEF2FF';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      } else if (z.kind === 'void_curse') {
        ctx.fillStyle = 'rgba(88, 28, 135, 0.25)';
        ctx.fillRect(cx - z.radius * 0.75, cy - z.radius * 0.52, Math.round(z.radius * 1.5), Math.round(z.radius * 1.04));
        this.drawDottedPixelOval(ctx, cx, cy, z.radius, Math.round(z.radius * 0.72), '#A855F7', -Math.floor(this.worldTime * 5));
        this.drawDottedPixelOval(ctx, cx, cy, Math.round(z.radius * 0.6), Math.round(z.radius * 0.44), '#E879F9', Math.floor(this.worldTime * 4));
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Renders live Warlock Ruin Link tethers connecting primary target to linked mobs. */
  private drawActiveRuinLinks(ctx: CanvasRenderingContext2D): void {
    const primaries = this.targets.filter(
      (t) => t.hp > 0 && t.ruinLinkTimer > 0 && t.ruinLinkRole === 'primary'
    );
    for (const primary of primaries) {
      const fade = clamp(primary.ruinLinkTimer / 0.6, 0, 1);
      ctx.globalAlpha = fade;
      for (const other of this.targets) {
        if (
          other.id === primary.id ||
          other.hp <= 0 ||
          other.ruinLinkTimer <= 0 ||
          other.ruinLinkGroupId !== primary.ruinLinkGroupId
        ) {
          continue;
        }
        const d = dist(primary.x, primary.y, other.x, other.y);
        const links = clamp(Math.round(d / 10), 4, 20);
        this.drawPixelChainLine(
          ctx,
          primary.x,
          primary.y - 16,
          other.x,
          other.y - 16,
          Math.floor(this.worldTime * 10) % 2 === 0 ? '#FB7185' : '#E879F9',
          '#FFF1F2',
          links
        );
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const pr of this.projectiles) {
      const px = Math.round(pr.x);
      const py = Math.round(pr.y);
      ctx.fillStyle = '#08060c';
      ctx.fillRect(px - pr.radius - 1, py - pr.radius - 1, pr.radius * 2 + 2, pr.radius * 2 + 2);
      ctx.fillStyle = pr.color;
      ctx.fillRect(px - pr.radius, py - pr.radius, pr.radius * 2, pr.radius * 2);
      ctx.fillStyle = pr.accent;
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }
  }

  /** Renders live sagging pixel chains linking the Guardião directly to every chained mob (max 3). */
  private drawActiveLeadChains(ctx: CanvasRenderingContext2D): void {
    if (!this.player.alive) return;
    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y - 14);
    for (const enemy of this.targets) {
      if (enemy.hp <= 0 || enemy.chainedTimer <= 0) continue;
      const ex = Math.round(enemy.x);
      const ey = Math.round(enemy.y - 13);
      const d = dist(px, py, ex, ey);
      const links = clamp(Math.round(d / 9), 5, 22);
      const sag = clamp(d * 0.14, 4, 18) + Math.sin(this.worldTime * 8 + enemy.gx) * 2;
      const fade = clamp(enemy.chainedTimer / 0.6, 0, 1);

      ctx.globalAlpha = fade;
      for (let i = 0; i <= links; i++) {
        const t = i / links;
        const lx = Math.round(px + (ex - px) * t);
        const ly = Math.round(py + (ey - py) * t + Math.sin(t * Math.PI) * sag);
        ctx.fillStyle = '#08060c';
        ctx.fillRect(lx - 2, ly - 2, 5, 5);
        ctx.fillStyle = i % 2 === 0 ? '#CA8A04' : '#FEF08A';
        ctx.fillRect(lx - 1, ly - 1, 3, 3);
        ctx.fillStyle = i % 2 === 0 ? '#713F12' : '#FFFFFF';
        ctx.fillRect(lx, ly, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawMobWindups(ctx: CanvasRenderingContext2D): void {
    for (const enemy of this.targets) {
      if (enemy.hp <= 0 || !enemy.meleeWindup) continue;
      const mw = enemy.meleeWindup;
      const prog = clamp(mw.elapsed / mw.duration, 0, 1);
      const half = Math.PI * 0.3;
      for (let d = 14; d <= mw.range; d += 8) {
        for (let a = -half; a <= half; a += 0.18) {
          const px = Math.round(enemy.x + Math.cos(mw.angle + a) * d);
          const py = Math.round(enemy.y + Math.sin(mw.angle + a) * d * 0.75);
          ctx.fillStyle = prog > 0.65 ? 'rgba(254, 240, 138, 0.52)' : 'rgba(244, 63, 94, 0.45)';
          ctx.fillRect(px, py, 4, 4);
        }
      }
    }
  }

  private drawMobAggroTag(ctx: CanvasRenderingContext2D, enemy: EnemyEntity): void {
    const isTaunted = enemy.tauntTimer > 0;
    const x = Math.round(enemy.x);
    const y = Math.round(enemy.y - 36);

    const w = isTaunted ? 12 : 9;
    ctx.fillStyle = '#08060c';
    ctx.fillRect(x - Math.floor(w / 2) - 1, y - 5, w + 2, 9);
    ctx.fillStyle = isTaunted ? '#f59e0b' : '#f43f5e';
    ctx.fillRect(x - Math.floor(w / 2), y - 4, w, 7);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 1, y - 2, 2, 3);
  }

  private drawFloorCracks(ctx: CanvasRenderingContext2D): void {
    for (const c of this.cracks) {
      const alpha = clamp(c.life / c.maxLife, 0, 1);
      ctx.fillStyle = `rgba(10, 6, 16, ${alpha * 0.9})`;
      for (let i = 0; i < c.points.length - 1; i++) {
        this.drawBresenhamLine(ctx, c.points[i].x, c.points[i].y, c.points[i + 1].x, c.points[i + 1].y, 3);
      }
      if (alpha > 0.45) {
        ctx.fillStyle = `rgba(192, 132, 252, ${(alpha - 0.45) * 0.9})`;
        for (let i = 0; i < Math.min(2, c.points.length - 1); i++) {
          this.drawBresenhamLine(ctx, c.points[i].x, c.points[i].y, c.points[i + 1].x, c.points[i + 1].y, 2);
        }
      }
    }
  }

  private drawBresenhamLine(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    size: number
  ): void {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const steps = Math.max(dx, dy, 1);
    for (let i = 0; i <= steps; i++) {
      const px = Math.round(x0 + ((x1 - x0) * i) / steps);
      const py = Math.round(y0 + ((y1 - y0) * i) / steps);
      ctx.fillRect(px, py, size, size);
    }
  }

  private drawDottedPixelOval(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: string,
    phaseOffset: number
  ): void {
    const pts = 20;
    for (let i = 0; i < pts; i++) {
      if ((i + phaseOffset) % 2 !== 0) continue;
      const a = (i * Math.PI * 2) / pts;
      const px = Math.round(cx + Math.cos(a) * rx);
      const py = Math.round(cy + Math.sin(a) * ry);
      ctx.fillStyle = '#08060c';
      ctx.fillRect(px - 1, py - 1, 4, 4);
      ctx.fillStyle = color;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  private drawPixelChainLine(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    col1: string,
    col2: string,
    links = 7
  ): void {
    for (let i = 0; i <= links; i++) {
      const px = Math.round(x1 + ((x2 - x1) * i) / links);
      const py = Math.round(y1 + ((y2 - y1) * i) / links);
      ctx.fillStyle = '#08060c';
      ctx.fillRect(px - 1, py - 1, 4, 4);
      ctx.fillStyle = i % 2 === 0 ? col1 : col2;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  private drawPixelRings(ctx: CanvasRenderingContext2D): void {
    for (const r of this.rings) {
      const alpha = clamp(r.life / r.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      const pts = Math.max(20, Math.round(r.radius * 1.1));
      ctx.fillStyle = r.color;
      for (let i = 0; i < pts; i++) {
        const a = (i * Math.PI * 2) / pts;
        const px = Math.round(r.x + Math.cos(a) * r.radius);
        const py = Math.round(r.y + Math.sin(a) * r.radius * 0.72);
        ctx.fillRect(px, py, r.thickness, r.thickness);
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawPixelBeams(ctx: CanvasRenderingContext2D): void {
    for (const b of this.beams) {
      const alpha = clamp(b.life / b.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = Math.round(b.x1 + (b.x2 - b.x1) * t);
        const py = Math.round(b.y1 + (b.y2 - b.y1) * t);
        ctx.fillStyle = b.color;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        if (i % 2 === 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px, py, 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawPixelSlashes(ctx: CanvasRenderingContext2D): void {
    for (const s of this.slashes) {
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      const steps = 16;
      const half = s.spread / 2;
      for (let i = 0; i <= steps; i++) {
        const a = s.angle - half + (s.spread * i) / steps;
        const ox = Math.round(s.x + Math.cos(a) * s.radius);
        const oy = Math.round(s.y + Math.sin(a) * s.radius * 0.78);
        ctx.fillStyle = s.color;
        ctx.fillRect(ox - 2, oy - 2, 4, 4);
        if (s.accent) {
          const ax = Math.round(s.x + Math.cos(a) * (s.radius - 7));
          const ay = Math.round(s.y + Math.sin(a) * (s.radius - 7) * 0.78);
          ctx.fillStyle = s.accent;
          ctx.fillRect(ax - 1, ay - 1, 3, 3);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawPixelParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#08060c';
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, p.size + 2, p.size + 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawPixelCrosshair(ctx: CanvasRenderingContext2D, icamX: number, icamY: number): void {
    if (this.phase !== 'PLAYING') return;
    const mx = Math.round(this.mouseWorld.x - icamX);
    const my = Math.round(this.mouseWorld.y - icamY);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    ctx.fillRect(mx - 5, my, 3, 1);
    ctx.fillRect(mx + 3, my, 3, 1);
    ctx.fillRect(mx, my - 5, 1, 3);
    ctx.fillRect(mx, my + 3, 1, 3);
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of this.floatingTexts) {
      const alpha = clamp(f.life / (f.maxLife * 0.4), 0, 1);
      ctx.globalAlpha = alpha;
      const tx = Math.round(f.x);
      const ty = Math.round(f.y);
      ctx.font = `700 ${f.size}px "Silkscreen", monospace`;
      ctx.fillStyle = '#08060c';
      ctx.fillText(f.text, tx + 1, ty + 1);
      ctx.fillText(f.text, tx - 1, ty + 1);
      ctx.fillText(f.text, tx, ty + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, tx, ty);
    }
    ctx.globalAlpha = 1;
  }

  private emitSnapshot(_force: boolean): void {
    const cls = CLASSES[this.classId];
    const pTile = worldToTile(this.player.x, this.player.y);
    const living = this.getLivingTargets();
    const aggroedCount = living.filter((t) => t.aggroed).length;
    const chainedMobsCount = living.filter((t) => t.chainedTimer > 0).length;
    const linkedMobsCount = living.filter((t) => t.ruinLinkTimer > 0).length;

    let displayTarget: EnemyEntity | null = this.getSelectedTarget();
    if (!displayTarget && this.lastDisplayedTargetId) {
      const last = this.targets.find((t) => t.id === this.lastDisplayedTargetId && t.hp > 0);
      if (last && (last.aggroed || dist(this.player.x, this.player.y, last.x, last.y) < 300)) {
        displayTarget = last;
      }
    }
    if (!displayTarget && aggroedCount > 0) {
      displayTarget = living.find((t) => t.aggroed) ?? null;
    }

    const effectiveCooldowns = createEmptySkillRecord(0);
    for (const s of SKILL_DEFS) {
      effectiveCooldowns[s.id] = this.getEffectiveCooldown(s.id);
    }

    this.onSnapshot({
      phase: this.phase,
      classId: this.classId,
      buildId: this.buildId,
      player: {
        name: cls.name,
        hp: Math.ceil(this.player.hp),
        maxHp: this.player.maxHp,
        energy: Math.floor(this.player.energy),
        maxEnergy: this.player.maxEnergy,
        energyRegen: this.getEffectiveEnergyRegen(),
        aegisRemaining: this.player.aegisTimer,
        vowRemaining: this.player.vowTimer,
        thornsRemaining: this.player.thornsTimer,
        poisonWeaponRemaining: this.player.poisonWeaponTimer,
        invisibleRemaining: this.player.invisibleTimer,
        alive: this.player.alive,
        gold: this.gold,
        echoes: this.echoes,
        inSanctuary: isInOutpost(pTile.gx, pTile.gy) && aggroedCount === 0,
      },
      target: displayTarget
        ? {
            id: displayTarget.id,
            name: displayTarget.name,
            hp: Math.ceil(displayTarget.hp),
            maxHp: displayTarget.maxHp,
            aggroTarget: displayTarget.aggroTarget,
            tauntRemaining: displayTarget.tauntTimer,
            slowRemaining: displayTarget.slowTimer,
            stunRemaining: displayTarget.stunTimer,
            poisonRemaining: displayTarget.poisonTimer,
            bleedRemaining: displayTarget.bleedTimer,
            drainRemaining: displayTarget.drainTimer,
            curseRemaining: displayTarget.voidCurseTimer,
            linkedRemaining: displayTarget.ruinLinkTimer,
            isolated: this.isEnemyIsolated(displayTarget, 2.5),
            threat: Math.round(displayTarget.playerThreat),
            telegraphActive: displayTarget.meleeWindup !== null,
            aggroedCount,
          }
        : null,
      contract: {
        npcName: 'Oficial Aldric',
        npcTitle: 'Guilda do Pacto',
        status: this.contractStatus,
        kills: this.contractKills,
        goal: CONTRACT_GOAL,
        rewardGold: CONTRACT_REWARD_GOLD,
        rewardEchoes: CONTRACT_REWARD_ECHOES,
        dialogOpen: this.dialogOpen,
        completionToast: this.completionToast,
      },
      cooldowns: { ...this.cooldowns },
      effectiveCooldowns,
      treeGcdRemaining: this.treeGcdRemaining,
      treeGcdTotal: TREE_GCD_SECONDS,
      stats: { ...this.stats },
      muted: sfx.muted,
      screenShakeEnabled: this.screenShakeEnabled,
      insufficientEnergySkill: this.insufficientEnergySkill,
      chainedMobsCount,
      leadChainsMaxMobs: LEAD_CHAINS_TARGET_LIMITS.mob,
      linkedMobsCount,
      deadMobsCount: this.targets.filter((t) => t.state === 'DEAD' || t.state === 'DYING').length,
      nextRespawnSec:
        this.targets.reduce(
          (min, t) =>
            (t.state === 'DEAD' || t.state === 'DYING') && t.respawnTimer < min ? t.respawnTimer : min,
          Infinity
        ) === Infinity
          ? 0
          : Math.ceil(
              this.targets.reduce(
                (min, t) =>
                  (t.state === 'DEAD' || t.state === 'DYING') && t.respawnTimer < min
                    ? t.respawnTimer
                    : min,
                Infinity
              )
            ),
    });
  }
}
