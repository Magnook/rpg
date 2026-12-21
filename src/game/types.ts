export type GamePhase = 'MENU' | 'CLASS_SELECT' | 'PLAYING' | 'DEFEAT';

export type ClassId = 'guardian' | 'rogue' | 'warlock';

export type BuildId = 'bastiao' | 'erudito' | 'errante';

export type SkillId =
  // Guardião do Pacto (1–4, Q/E/R)
  | 'twilight_strike'
  | 'abyss_taunt'
  | 'lead_chains'
  | 'aegis_stance'
  | 'seismic_rupture'
  | 'vow_sacrifice'
  | 'dark_thorns'
  // Ladino (1–4, Q/E/R)
  | 'stealth_strike'
  | 'smoke_bomb'
  | 'poison_blades'
  | 'invisibility'
  | 'shadow_step'
  | 'arterial_cut'
  | 'silent_execution'
  // Bruxo (1–5, Q/E/R)
  | 'shadow_orb'
  | 'essence_drain'
  | 'singularity'
  | 'abyssal_blast'
  | 'ruin_link'
  | 'gravity_collapse'
  | 'unholy_pact'
  | 'void_curse';

export type SkillGroup = 'basic' | 'tree';

export type AggroTarget = 'player';

export type ContractStatus = 'AVAILABLE' | 'ACTIVE' | 'READY_TO_TURN_IN' | 'COMPLETED';

export type TargetEntityKind = 'mob' | 'player';

export type TargetLimits = Record<TargetEntityKind, number>;

export interface ClassConfig {
  id: ClassId;
  name: string;
  shortName: string;
  role: string;
  summary: string;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
  hpMult: number;
  energyRegenBonus: number;
  moveMult: number;
  physPower: number;
  magicPower: number;
  attackInterval: number;
  /** World px reach (melee ~56px, ranged ~196px) */
  attackRange: number;
  isRanged: boolean;
  basicSkills: SkillId[];
  treeSkills: SkillId[];
}

export interface BuildConfig {
  id: BuildId;
  name: string;
  tagline: string;
  maxHp: number;
  maxEnergy: number;
  energyRegen: number;
  /** Multiplier applied to incoming damage (< 1 = tankier, > 1 = squishier) */
  damageTakenMult: number;
  /** Display defense rating text */
  defenseLabel: string;
  moveSpeed: number;
  /** Multiplier for Tree skill individual cooldowns (0.8 = 20% faster) */
  treeCooldownMult: number;
  accentHex: string;
  statsSummary: string;
}

export interface SkillDefinition {
  id: SkillId;
  key: string;
  name: string;
  shortDesc: string;
  group: SkillGroup;
  energyCost: number;
  baseCooldown: number;
  duration?: number;
  accentHex: string;
  /** Optional explicit per-entity target cap */
  targetLimits?: TargetLimits;
  /** Short HUD/tooltip label summarizing target caps */
  targetLimitLabel?: string;
}

export interface FightStats {
  elapsedSec: number;
  physicalDamageDealt: number;
  magicDamageDealt: number;
  damageMitigated: number;
  healingReceived: number;
  echoesUsed: number;
  mobsDefeated: number;
  telegraphsInterrupted: number;
}

export interface TargetHudSnapshot {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  aggroTarget: AggroTarget;
  tauntRemaining: number;
  slowRemaining: number;
  stunRemaining: number;
  poisonRemaining: number;
  bleedRemaining: number;
  drainRemaining: number;
  curseRemaining: number;
  linkedRemaining: number;
  isolated: boolean;
  threat: number;
  telegraphActive: boolean;
  aggroedCount: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  classId: ClassId;
  buildId: BuildId;
  player: {
    name: string;
    hp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
    energyRegen: number;
    aegisRemaining: number;
    vowRemaining: number;
    thornsRemaining: number;
    poisonWeaponRemaining: number;
    invisibleRemaining: number;
    alive: boolean;
    gold: number;
    echoes: number;
    inSanctuary: boolean;
  };
  target: TargetHudSnapshot | null;
  contract: {
    npcName: string;
    npcTitle: string;
    status: ContractStatus;
    kills: number;
    goal: number;
    rewardGold: number;
    rewardEchoes: number;
    dialogOpen: boolean;
    completionToast: string | null;
  };
  cooldowns: Record<SkillId, number>;
  effectiveCooldowns: Record<SkillId, number>;
  treeGcdRemaining: number;
  treeGcdTotal: number;
  stats: FightStats;
  muted: boolean;
  screenShakeEnabled: boolean;
  insufficientEnergySkill: SkillId | null;
  chainedMobsCount: number;
  leadChainsMaxMobs: number;
  linkedMobsCount: number;
  deadMobsCount: number;
  nextRespawnSec: number;
}

export const TREE_GCD_SECONDS = 4.0;
export const CONTRACT_GOAL = 4;
export const CONTRACT_REWARD_GOLD = 120;
export const CONTRACT_REWARD_ECHOES = 2;
export const LEAD_CHAINS_TARGET_LIMITS: TargetLimits = { mob: 3, player: 0 };
export const RUIN_LINK_TARGET_LIMITS: TargetLimits = { mob: 4, player: 0 };

export const BUILDS: Record<BuildId, BuildConfig> = {
  bastiao: {
    id: 'bastiao',
    name: 'Bastião',
    tagline: 'Muralha de ferro',
    maxHp: 1350,
    maxEnergy: 100,
    energyRegen: 6.5,
    damageTakenMult: 0.74,
    defenseLabel: '+26% Def',
    moveSpeed: 215,
    treeCooldownMult: 1.0,
    accentHex: '#60A5FA',
    statsSummary: 'HP alto · +26% Defesa · Energia 6.5/s',
  },
  erudito: {
    id: 'erudito',
    name: 'Erudito',
    tagline: 'Fluxo arcano',
    maxHp: 900,
    maxEnergy: 100,
    energyRegen: 17.5,
    damageTakenMult: 1.15,
    defenseLabel: '-15% Def',
    moveSpeed: 235,
    treeCooldownMult: 1.0,
    accentHex: '#C084FC',
    statsSummary: 'HP menor · -15% Defesa · Energia 17.5/s',
  },
  errante: {
    id: 'errante',
    name: 'Errante',
    tagline: 'Cadência ágil',
    maxHp: 980,
    maxEnergy: 100,
    energyRegen: 10.8,
    damageTakenMult: 0.96,
    defenseLabel: '+4% Def',
    moveSpeed: 292,
    treeCooldownMult: 0.8,
    accentHex: '#34D399',
    statsSummary: 'HP médio · +36% Vel · CD Árvore -20%',
  },
};

export const BUILD_ORDER: BuildId[] = ['bastiao', 'erudito', 'errante'];

export const CLASSES: Record<ClassId, ClassConfig> = {
  guardian: {
    id: 'guardian',
    name: 'Guardião do Pacto',
    shortName: 'Guardião',
    role: 'Tanque',
    summary: 'Provoca grupos, prende até 3 mobs com correntes e mitiga dano com pactos.',
    accentHex: '#60A5FA',
    badgeBg: 'bg-sky-900/70',
    badgeText: 'text-sky-200',
    hpMult: 1.0,
    energyRegenBonus: 0,
    moveMult: 1.0,
    physPower: 52,
    magicPower: 34,
    attackInterval: 1.1,
    attackRange: 60,
    isRanged: false,
    basicSkills: ['twilight_strike', 'abyss_taunt', 'lead_chains', 'aegis_stance'],
    treeSkills: ['seismic_rupture', 'vow_sacrifice', 'dark_thorns'],
  },
  rogue: {
    id: 'rogue',
    name: 'Ladino',
    shortName: 'Ladino',
    role: 'Físico / Furtivo',
    summary: 'Explode alvos isolados, usa fumaça, veneno, invisibilidade e Passo das Sombras.',
    accentHex: '#34D399',
    badgeBg: 'bg-emerald-900/70',
    badgeText: 'text-emerald-200',
    hpMult: 0.78,
    energyRegenBonus: 1.0,
    moveMult: 1.18,
    physPower: 84,
    magicPower: 16,
    attackInterval: 0.78,
    attackRange: 58,
    isRanged: false,
    basicSkills: ['stealth_strike', 'smoke_bomb', 'poison_blades', 'invisibility'],
    treeSkills: ['shadow_step', 'arterial_cut', 'silent_execution'],
  },
  warlock: {
    id: 'warlock',
    name: 'Bruxo',
    shortName: 'Bruxo',
    role: 'Mágico / Vínculo',
    summary: 'Conjura à distância com dreno, stun gravitacional, vínculo de dano e maldições.',
    accentHex: '#C084FC',
    badgeBg: 'bg-purple-900/70',
    badgeText: 'text-purple-200',
    hpMult: 0.72,
    energyRegenBonus: 2.0,
    moveMult: 1.04,
    physPower: 22,
    magicPower: 78,
    attackInterval: 1.05,
    attackRange: 196,
    isRanged: true,
    basicSkills: ['shadow_orb', 'essence_drain', 'singularity', 'abyssal_blast', 'ruin_link'],
    treeSkills: ['gravity_collapse', 'unholy_pact', 'void_curse'],
  },
};

export const CLASS_ORDER: ClassId[] = ['guardian', 'rogue', 'warlock'];

export const SKILL_DEFS: SkillDefinition[] = [
  // ---- Guardião do Pacto ----
  {
    id: 'twilight_strike',
    key: '1',
    name: 'Golpe do Crepúsculo',
    shortDesc: 'Dano misto físico + mágico no alvo selecionado. Gera aggro extra.',
    group: 'basic',
    energyCost: 6,
    baseCooldown: 1.5,
    accentHex: '#94A3B8',
  },
  {
    id: 'abyss_taunt',
    key: '2',
    name: 'Desafio do Abismo',
    shortDesc: 'Provoca o alvo e inimigos próximos a focarem no Guardião por 8s.',
    group: 'basic',
    energyCost: 10,
    baseCooldown: 8.0,
    duration: 8.0,
    accentHex: '#F59E0B',
  },
  {
    id: 'lead_chains',
    key: '3',
    name: 'Correntes de Chumbo',
    shortDesc: 'Prende até 3 mobs próximos com correntes, reduzindo vel. e ataque em 35% por 4s.',
    group: 'basic',
    energyCost: 12,
    baseCooldown: 9.0,
    duration: 4.0,
    accentHex: '#EAB308',
    targetLimits: LEAD_CHAINS_TARGET_LIMITS,
    targetLimitLabel: 'Alvos: máx. 3 mobs',
  },
  {
    id: 'aegis_stance',
    key: '4',
    name: 'Postura da Aegis',
    shortDesc: '-35% dano recebido e regeneração contínua de vida por 5s.',
    group: 'basic',
    energyCost: 10,
    baseCooldown: 12.0,
    duration: 5.0,
    accentHex: '#38BDF8',
  },
  {
    id: 'seismic_rupture',
    key: 'Q',
    name: 'Ruptura Sísmica',
    shortDesc: 'Dano mágico em área e atordoa todos os inimigos atingidos por 1.5s.',
    group: 'tree',
    energyCost: 35,
    baseCooldown: 12.0,
    duration: 1.5,
    accentHex: '#C084FC',
  },
  {
    id: 'vow_sacrifice',
    key: 'E',
    name: 'Voto de Sacrifício',
    shortDesc: 'Sela um pacto defensivo por 5s (-15% dano recebido).',
    group: 'tree',
    energyCost: 30,
    baseCooldown: 15.0,
    duration: 5.0,
    accentHex: '#F472B6',
  },
  {
    id: 'dark_thorns',
    key: 'R',
    name: 'Espinhos Sombrios',
    shortDesc: 'Por 6s, devolve dano mágico a quem atacar e gera aggro extra.',
    group: 'tree',
    energyCost: 30,
    baseCooldown: 14.0,
    duration: 6.0,
    accentHex: '#A855F7',
  },

  // ---- Ladino ----
  {
    id: 'stealth_strike',
    key: '1',
    name: 'Golpe Furtivo',
    shortDesc: 'Dano físico alto. Se o alvo estiver isolado (2.5 tiles), causa +60% de bônus.',
    group: 'basic',
    energyCost: 8,
    baseCooldown: 2.2,
    accentHex: '#34D399',
  },
  {
    id: 'smoke_bomb',
    key: '2',
    name: 'Bomba de Fumaça',
    shortDesc: 'Nuvem na área por 5.5s: mobs dentro perdem vel. ataque e erram mais golpes.',
    group: 'basic',
    energyCost: 14,
    baseCooldown: 11.0,
    duration: 5.5,
    accentHex: '#94A3B8',
  },
  {
    id: 'poison_blades',
    key: '3',
    name: 'Lâminas Envenenadas',
    shortDesc: 'Encanta a arma: próximo ataque aplica veneno periódico (% dano físico) por 5s.',
    group: 'basic',
    energyCost: 10,
    baseCooldown: 7.0,
    duration: 10.0,
    accentHex: '#84CC16',
  },
  {
    id: 'invisibility',
    key: '4',
    name: 'Invisibilidade',
    shortDesc: 'Fica oculto e limpa o aggro dos mobs. Termina ao atacar ou usar skill.',
    group: 'basic',
    energyCost: 14,
    baseCooldown: 13.0,
    duration: 10.0,
    accentHex: '#2DD4BF',
  },
  {
    id: 'shadow_step',
    key: 'Q',
    name: 'Passo das Sombras',
    shortDesc: 'Teleporta no grid para um tile adjacente ao alvo e desfere dano leve.',
    group: 'tree',
    energyCost: 28,
    baseCooldown: 10.0,
    accentHex: '#A78BFA',
  },
  {
    id: 'arterial_cut',
    key: 'E',
    name: 'Corte Arterial',
    shortDesc: 'Dano físico + sangramento (4s). Bônus imediato se o alvo estiver envenenado.',
    group: 'tree',
    energyCost: 32,
    baseCooldown: 12.0,
    duration: 4.0,
    accentHex: '#FB7185',
  },
  {
    id: 'silent_execution',
    key: 'R',
    name: 'Execução Silenciosa',
    shortDesc: 'Dano físico massivo se o alvo estiver abaixo de 35% HP ou isolado.',
    group: 'tree',
    energyCost: 36,
    baseCooldown: 15.0,
    accentHex: '#F43F5E',
  },

  // ---- Bruxo ----
  {
    id: 'shadow_orb',
    key: '1',
    name: 'Esfera Sombria',
    shortDesc: 'Dispara um projétil mágico sombrio à distância no alvo.',
    group: 'basic',
    energyCost: 8,
    baseCooldown: 1.8,
    accentHex: '#C084FC',
  },
  {
    id: 'essence_drain',
    key: '2',
    name: 'Dreno de Essência',
    shortDesc: 'Dano mágico contínuo (5s) que converte 55% do dano em HP para o Bruxo.',
    group: 'basic',
    energyCost: 12,
    baseCooldown: 6.5,
    duration: 5.0,
    accentHex: '#F472B6',
  },
  {
    id: 'singularity',
    key: '3',
    name: 'Singularidade',
    shortDesc: 'Campo gravitacional na área do alvo: atordoa inimigos por 4s (CD longo).',
    group: 'basic',
    energyCost: 18,
    baseCooldown: 18.0,
    duration: 4.0,
    accentHex: '#818CF8',
  },
  {
    id: 'abyssal_blast',
    key: '4',
    name: 'Explosão Abissal',
    shortDesc: 'Detona energia sombria em área causando alto dano mágico (185% PM).',
    group: 'basic',
    energyCost: 15,
    baseCooldown: 7.5,
    accentHex: '#E879F9',
  },
  {
    id: 'ruin_link',
    key: '5',
    name: 'Vínculo da Ruína',
    shortDesc: 'Liga o alvo aos mobs próximos por 6s; 45% do dano no principal replica neles.',
    group: 'basic',
    energyCost: 16,
    baseCooldown: 14.0,
    duration: 6.0,
    accentHex: '#FB7185',
    targetLimits: RUIN_LINK_TARGET_LIMITS,
    targetLimitLabel: 'Vínculo: até 4 mobs',
  },
  {
    id: 'gravity_collapse',
    key: 'Q',
    name: 'Colapso Gravitacional',
    shortDesc: 'Puxa inimigos próximos para o centro da área alvo no grid.',
    group: 'tree',
    energyCost: 34,
    baseCooldown: 13.0,
    accentHex: '#A855F7',
  },
  {
    id: 'unholy_pact',
    key: 'E',
    name: 'Pacto Profano',
    shortDesc: 'Sacrifica 18% do HP máx. para recuperar 55 de Energia imediatamente.',
    group: 'tree',
    energyCost: 0,
    baseCooldown: 15.0,
    accentHex: '#EC4899',
  },
  {
    id: 'void_curse',
    key: 'R',
    name: 'Maldição do Vazio',
    shortDesc: 'Reduz defesa mágica dos inimigos na área (+35% dano mágico) por 6s.',
    group: 'tree',
    energyCost: 34,
    baseCooldown: 16.0,
    duration: 6.0,
    accentHex: '#9333EA',
  },
];

export const SKILL_MAP: Record<SkillId, SkillDefinition> = SKILL_DEFS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SkillId, SkillDefinition>
);

export function getClassBasicSkills(classId: ClassId): SkillDefinition[] {
  return CLASSES[classId].basicSkills.map((id) => SKILL_MAP[id]);
}

export function getClassTreeSkills(classId: ClassId): SkillDefinition[] {
  return CLASSES[classId].treeSkills.map((id) => SKILL_MAP[id]);
}

export function createEmptySkillRecord(val = 0): Record<SkillId, number> {
  return SKILL_DEFS.reduce(
    (acc, s) => {
      acc[s.id] = val;
      return acc;
    },
    {} as Record<SkillId, number>
  );
}
