import { BuildId, ClassId, SkillId } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function bakeMatrix(rows: string[], palette: Record<string, string>): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0]?.length ?? 1;
  const [canvas, ctx] = makeCanvas(w, h);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

/** Applies a razor-sharp 1px 4-neighbor dark outline without blurring or altering interior pixels. */
function withOutline(src: HTMLCanvasElement, color = '#08060c'): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const [out, ctx] = makeCanvas(w, h);
  const sctx = src.getContext('2d')!;
  const data = sctx.getImageData(0, 0, w, h).data;
  const isOpaque = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return data[(y * w + x) * 4 + 3] > 20;
  };

  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(x, y)) continue;
      if (
        isOpaque(x - 1, y) ||
        isOpaque(x + 1, y) ||
        isOpaque(x, y - 1) ||
        isOpaque(x, y + 1)
      ) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.drawImage(src, 0, 0);
  return out;
}

/** Seeded deterministic hash for crisp pixel texture variation */
function hash2(x: number, y: number, seed: number): number {
  let n = x * 374761393 + y * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

// ==================== PLAYER: GUARDIÃO DO PACTO (32×32, 3/4 detailed) ====================

interface PlayerPalette {
  armorDeep: string;
  armorDark: string;
  armorMid: string;
  armorLight: string;
  armorSpec: string;
  bladeDark: string;
  bladeMid: string;
  bladeBright: string;
  goldDeep: string;
  goldMid: string;
  goldBright: string;
  clothDeep: string;
  clothDark: string;
  clothMid: string;
  clothBright: string;
  visorGlow: string;
  visorCore: string;
  leatherDark: string;
  leatherMid: string;
}

const PLAYER_PALETTES: Record<BuildId, PlayerPalette> = {
  bastiao: {
    armorDeep: '#1b2130',
    armorDark: '#303b52',
    armorMid: '#4f5f7f',
    armorLight: '#8295ba',
    armorSpec: '#cbd5e1',
    bladeDark: '#64748b',
    bladeMid: '#cbd5e1',
    bladeBright: '#f8fafc',
    goldDeep: '#8c5d12',
    goldMid: '#d99e32',
    goldBright: '#fce28b',
    clothDeep: '#0f2557',
    clothDark: '#1d4ed8',
    clothMid: '#3b82f6',
    clothBright: '#60a5fa',
    visorGlow: '#38bdf8',
    visorCore: '#e0f2fe',
    leatherDark: '#261a14',
    leatherMid: '#4d3629',
  },
  erudito: {
    armorDeep: '#1a1529',
    armorDark: '#2f274a',
    armorMid: '#4d4175',
    armorLight: '#7b6aa8',
    armorSpec: '#c4b5fd',
    bladeDark: '#6d5d96',
    bladeMid: '#ddd6fe',
    bladeBright: '#faf5ff',
    goldDeep: '#8c5d12',
    goldMid: '#d99e32',
    goldBright: '#fde68a',
    clothDeep: '#2e1065',
    clothDark: '#5b21b6',
    clothMid: '#9333ea',
    clothBright: '#c084fc',
    visorGlow: '#e879f9',
    visorCore: '#fae8ff',
    leatherDark: '#211524',
    leatherMid: '#422a47',
  },
  errante: {
    armorDeep: '#132024',
    armorDark: '#263b40',
    armorMid: '#3f5f66',
    armorLight: '#6b9499',
    armorSpec: '#cbd5e1',
    bladeDark: '#64748b',
    bladeMid: '#cbd5e1',
    bladeBright: '#f0fdf4',
    goldDeep: '#8a6219',
    goldMid: '#d9a438',
    goldBright: '#fef08a',
    clothDeep: '#064e3b',
    clothDark: '#047857',
    clothMid: '#10b981',
    clothBright: '#6ee7b7',
    visorGlow: '#34d399',
    visorCore: '#d1fae5',
    leatherDark: '#241b13',
    leatherMid: '#473626',
  },
};

function paintKnightFrame(
  pal: PlayerPalette,
  pose: 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'attack'
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bob = pose === 'idle1' ? 1 : 0;
  const walkStep = pose === 'walk0' ? -1 : pose === 'walk1' ? 1 : 0;
  const capeSway = pose === 'walk0' ? -2 : pose === 'walk1' ? -1 : pose === 'idle1' ? 1 : 0;
  const attacking = pose === 'attack';

  // --- Back Cape (flowing 4-tone cloth behind legs & torso) ---
  px(ctx, 8 + capeSway, 13 + bob, pal.clothDeep, 6, 10);
  px(ctx, 7 + capeSway, 16 + bob, pal.clothDeep, 4, 9);
  px(ctx, 9 + capeSway, 13 + bob, pal.clothDark, 5, 9);
  px(ctx, 8 + capeSway, 18 + bob, pal.clothDark, 3, 6);
  px(ctx, 10 + capeSway, 14 + bob, pal.clothMid, 2, 7);
  px(ctx, 9 + capeSway, 21 + bob, pal.clothMid, 1, 3);
  px(ctx, 11 + capeSway, 14 + bob, pal.clothBright, 1, 3);
  // Subtle cape gold trim at hem
  px(ctx, 7 + capeSway, 24 + bob, pal.goldDeep, 4, 1);

  // --- Right Arm & Longsword (behind/side on idle, sweeping forward on attack) ---
  if (!attacking) {
    // Upright longsword held behind right shoulder
    px(ctx, 23, 3 + bob, pal.bladeBright, 1, 10);
    px(ctx, 24, 4 + bob, pal.bladeMid, 1, 9);
    px(ctx, 25, 5 + bob, pal.bladeDark, 1, 8);
    px(ctx, 24, 3 + bob, pal.bladeBright, 1, 1); // tip
    // Crossguard
    px(ctx, 21, 13 + bob, pal.goldMid, 6, 2);
    px(ctx, 22, 13 + bob, pal.goldBright, 4, 1);
    px(ctx, 21, 14 + bob, pal.goldDeep, 6, 1);
    // Grip & pommel
    px(ctx, 23, 15 + bob, pal.leatherDark, 2, 3);
    px(ctx, 23, 18 + bob, pal.goldMid, 2, 1);
    // Right gauntlet
    px(ctx, 21, 15 + bob, pal.armorDark, 3, 3);
    px(ctx, 21, 15 + bob, pal.armorLight, 2, 1);
    px(ctx, 22, 16 + bob, pal.armorMid, 1, 2);
  } else {
    // Forward diagonal slash swing
    px(ctx, 20, 15, pal.armorDark, 3, 3);
    px(ctx, 21, 15, pal.armorLight, 2, 1);
    // Crossguard tilted
    px(ctx, 21, 16, pal.goldMid, 2, 4);
    px(ctx, 21, 16, pal.goldBright, 1, 2);
    px(ctx, 22, 18, pal.goldDeep, 1, 2);
    // Extending long blade to right
    for (let i = 0; i < 8; i++) {
      px(ctx, 23 + i, 17 - Math.floor(i * 0.45), pal.bladeBright, 1, 1);
      px(ctx, 23 + i, 18 - Math.floor(i * 0.45), pal.bladeMid, 1, 1);
      px(ctx, 23 + i, 19 - Math.floor(i * 0.45), pal.bladeDark, 1, 1);
    }
    px(ctx, 30, 14, pal.visorGlow, 1, 2); // pact energy glint on tip
  }

  // --- Legs / Greaves / Sabatons ---
  const lLegX = 12 + (walkStep > 0 ? -1 : walkStep < 0 ? 1 : 0);
  const rLegX = 16 + (walkStep > 0 ? 2 : walkStep < 0 ? -1 : 0);
  const lLegY = 23 + (walkStep < 0 ? 0 : walkStep > 0 ? 1 : 0);
  const rLegY = 23 + (walkStep > 0 ? 0 : walkStep < 0 ? 1 : 0);

  // Left leg
  px(ctx, lLegX, lLegY, pal.armorDeep, 3, 6);
  px(ctx, lLegX, lLegY, pal.armorMid, 2, 4);
  px(ctx, lLegX, lLegY, pal.armorLight, 1, 2);
  px(ctx, lLegX - 1, lLegY + 5, pal.armorDark, 4, 2);
  px(ctx, lLegX, lLegY + 5, pal.armorMid, 2, 1);
  px(ctx, lLegX - 1, lLegY + 6, pal.leatherDark, 4, 1);

  // Right leg
  px(ctx, rLegX, rLegY, pal.armorDeep, 3, 6);
  px(ctx, rLegX, rLegY, pal.armorMid, 2, 4);
  px(ctx, rLegX, rLegY + 1, pal.armorLight, 1, 2);
  px(ctx, rLegX, rLegY + 5, pal.armorDark, 4, 2);
  px(ctx, rLegX + 1, rLegY + 5, pal.armorMid, 2, 1);
  px(ctx, rLegX, rLegY + 6, pal.leatherDark, 4, 1);

  // --- Front Tabard / Tassets ---
  px(ctx, 13, 19 + bob, pal.clothDeep, 6, 5);
  px(ctx, 14, 19 + bob, pal.clothDark, 4, 4);
  px(ctx, 15, 20 + bob, pal.clothMid, 2, 3);
  px(ctx, 14, 23 + bob, pal.goldMid, 4, 1);
  px(ctx, 15, 23 + bob, pal.goldBright, 2, 1);

  // --- Torso Cuirass (4-tone steel + gold trim) ---
  px(ctx, 11, 12 + bob, pal.armorDeep, 10, 7);
  px(ctx, 12, 12 + bob, pal.armorDark, 8, 6);
  px(ctx, 13, 12 + bob, pal.armorMid, 6, 5);
  px(ctx, 13, 13 + bob, pal.armorLight, 4, 3);
  px(ctx, 14, 13 + bob, pal.armorSpec, 2, 1);
  // Central chest crest / pact rune
  px(ctx, 15, 14 + bob, pal.goldMid, 2, 3);
  px(ctx, 15, 14 + bob, pal.goldBright, 1, 2);
  px(ctx, 16, 15 + bob, pal.visorGlow, 1, 1);
  // Waist belt & brass buckle
  px(ctx, 11, 18 + bob, pal.leatherDark, 10, 2);
  px(ctx, 12, 18 + bob, pal.leatherMid, 8, 1);
  px(ctx, 14, 18 + bob, pal.goldMid, 4, 2);
  px(ctx, 15, 18 + bob, pal.goldBright, 2, 1);

  // --- Layered Pauldrons (Shoulders) ---
  // Left pauldron
  px(ctx, 9, 11 + bob, pal.armorDark, 4, 4);
  px(ctx, 10, 11 + bob, pal.armorLight, 3, 2);
  px(ctx, 10, 11 + bob, pal.armorSpec, 1, 1);
  px(ctx, 9, 14 + bob, pal.goldMid, 4, 1);
  // Right pauldron
  px(ctx, 19, 11 + bob, pal.armorDeep, 4, 4);
  px(ctx, 19, 11 + bob, pal.armorMid, 3, 2);
  px(ctx, 20, 11 + bob, pal.armorLight, 2, 1);
  px(ctx, 19, 14 + bob, pal.goldMid, 4, 1);

  // --- Crested Knight Helm ---
  // Plume / Crest
  px(ctx, 15, 1 + bob, pal.clothBright, 2, 2);
  px(ctx, 14, 2 + bob, pal.clothMid, 3, 2);
  px(ctx, 13, 3 + bob, pal.clothDark, 3, 2);
  // Helm dome
  px(ctx, 12, 4 + bob, pal.armorDeep, 8, 8);
  px(ctx, 13, 4 + bob, pal.armorDark, 6, 7);
  px(ctx, 13, 4 + bob, pal.armorMid, 5, 5);
  px(ctx, 13, 4 + bob, pal.armorLight, 3, 3);
  px(ctx, 14, 5 + bob, pal.armorSpec, 2, 1);
  // Gold crown ridge / brow
  px(ctx, 12, 6 + bob, pal.goldDeep, 8, 1);
  px(ctx, 13, 6 + bob, pal.goldMid, 6, 1);
  px(ctx, 15, 5 + bob, pal.goldBright, 2, 3);
  // Visor slit & glowing pact eyes
  px(ctx, 13, 8 + bob, '#09070d', 6, 2);
  px(ctx, 14, 8 + bob, pal.visorGlow, 2, 1);
  px(ctx, 17, 8 + bob, pal.visorGlow, 1, 1);
  px(ctx, 14, 8 + bob, pal.visorCore, 1, 1);
  // Chin guard bevel
  px(ctx, 13, 10 + bob, pal.armorMid, 6, 2);
  px(ctx, 14, 10 + bob, pal.armorLight, 3, 1);
  px(ctx, 12, 11 + bob, pal.goldDeep, 8, 1);

  // --- Kite Shield (front left, multi-tone steel + heraldic field) ---
  const sx = 6 + (attacking ? -1 : 0);
  const sy = 14 + bob;
  px(ctx, sx, sy, pal.goldMid, 7, 8);
  px(ctx, sx + 1, sy + 8, pal.goldDeep, 5, 2);
  px(ctx, sx + 2, sy + 10, pal.goldDeep, 3, 1);
  // Metallic bevel rim
  px(ctx, sx, sy, pal.goldBright, 5, 1);
  px(ctx, sx, sy, pal.goldBright, 1, 6);
  // Inner painted field
  px(ctx, sx + 1, sy + 1, pal.clothDeep, 5, 7);
  px(ctx, sx + 1, sy + 1, pal.clothDark, 4, 5);
  px(ctx, sx + 2, sy + 1, pal.clothMid, 2, 3);
  px(ctx, sx + 2, sy + 8, pal.clothDark, 3, 1);
  // Gold cross/pact emblem
  px(ctx, sx + 3, sy + 2, pal.goldBright, 1, 5);
  px(ctx, sx + 2, sy + 4, pal.goldMid, 3, 1);
  px(ctx, sx + 3, sy + 4, pal.visorCore, 1, 1);

  return withOutline(c, '#08060c');
}

// ==================== PLAYER: LADINO (32×32, 3/4 HOODED ASSASSIN) ====================

function paintRogueFrame(
  pal: PlayerPalette,
  pose: 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'attack'
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bob = pose === 'idle1' ? 1 : 0;
  const step = pose === 'walk0' ? -1 : pose === 'walk1' ? 1 : 0;
  const sway = pose === 'walk0' ? -2 : pose === 'walk1' ? -1 : pose === 'idle1' ? 1 : 0;
  const attacking = pose === 'attack';

  // Flowing shadow scarf / cloak tail behind
  px(ctx, 7 + sway, 12 + bob, '#11181c', 7, 10);
  px(ctx, 6 + sway, 16 + bob, pal.clothDeep, 5, 9);
  px(ctx, 8 + sway, 13 + bob, pal.clothDark, 4, 8);
  px(ctx, 7 + sway, 20 + bob, pal.clothMid, 2, 4);
  px(ctx, 9 + sway, 15 + bob, pal.clothBright, 1, 3);

  // Back left dagger (reverse grip)
  px(ctx, 6, 15 + bob, '#475569', 2, 6);
  px(ctx, 5, 19 + bob, '#cbd5e1', 1, 4);
  px(ctx, 6, 20 + bob, '#84cc16', 1, 2); // subtle poison edge glint
  px(ctx, 6, 14 + bob, pal.leatherDark, 3, 2);

  // Agile leather boots & greaves
  const lx = 12 + (step > 0 ? -2 : step < 0 ? 1 : 0);
  const rx = 17 + (step > 0 ? 2 : step < 0 ? -1 : 0);
  const ly = 23 + (step < 0 ? 0 : step > 0 ? 1 : 0);
  const ry = 23 + (step > 0 ? 0 : step < 0 ? 1 : 0);

  px(ctx, lx, ly, '#18141d', 3, 6);
  px(ctx, lx, ly, '#334155', 2, 3);
  px(ctx, lx - 1, ly + 4, pal.leatherDark, 4, 3);
  px(ctx, lx, ly + 4, pal.leatherMid, 2, 2);

  px(ctx, rx, ry, '#18141d', 3, 6);
  px(ctx, rx, ry, '#334155', 2, 3);
  px(ctx, rx, ry + 4, pal.leatherDark, 4, 3);
  px(ctx, rx + 1, ry + 4, pal.leatherMid, 2, 2);

  // Leather coat skirt
  px(ctx, 11, 19 + bob, '#151921', 10, 5);
  px(ctx, 12, 19 + bob, pal.clothDeep, 8, 4);
  px(ctx, 14, 19 + bob, pal.clothDark, 4, 3);
  px(ctx, 15, 20 + bob, pal.goldMid, 2, 3);

  // Fitted assassin vest & belt pouches
  px(ctx, 11, 13 + bob, '#151921', 10, 7);
  px(ctx, 12, 13 + bob, '#242c38', 8, 6);
  px(ctx, 13, 13 + bob, '#3b4657', 5, 4);
  // Diagonal bandolier strap
  px(ctx, 12, 13 + bob, pal.leatherMid, 2, 2);
  px(ctx, 14, 15 + bob, pal.leatherMid, 2, 2);
  px(ctx, 16, 17 + bob, pal.leatherMid, 2, 2);
  px(ctx, 13, 14 + bob, '#cbd5e1', 1, 1); // buckle
  // Belt + side pouch
  px(ctx, 11, 18 + bob, pal.leatherDark, 10, 2);
  px(ctx, 12, 18 + bob, '#5c3c28', 2, 2);
  px(ctx, 15, 18 + bob, pal.goldMid, 2, 2);
  px(ctx, 18, 18 + bob, '#5c3c28', 2, 2);

  // Mantle / shoulder cowl
  px(ctx, 9, 12 + bob, pal.clothDeep, 14, 3);
  px(ctx, 10, 12 + bob, pal.clothDark, 12, 2);
  px(ctx, 11, 12 + bob, pal.clothMid, 5, 1);

  // Front right arm & curved twin dagger
  if (!attacking) {
    px(ctx, 20, 14 + bob, '#242c38', 3, 4);
    px(ctx, 20, 14 + bob, pal.clothDark, 2, 2);
    px(ctx, 21, 17 + bob, pal.leatherDark, 2, 2);
    // Raised curved steel blade
    px(ctx, 23, 9 + bob, '#f8fafc', 1, 7);
    px(ctx, 24, 10 + bob, '#cbd5e1', 1, 6);
    px(ctx, 24, 11 + bob, '#a3e635', 1, 2);
    px(ctx, 22, 16 + bob, pal.goldMid, 4, 1);
    px(ctx, 22, 17 + bob, pal.leatherDark, 2, 2);
  } else {
    px(ctx, 20, 15, '#242c38', 3, 3);
    px(ctx, 22, 15, pal.goldMid, 1, 3);
    // Forward piercing dagger thrust
    px(ctx, 23, 15, '#f8fafc', 7, 1);
    px(ctx, 23, 16, '#a3e635', 8, 1);
    px(ctx, 23, 17, '#64748b', 5, 1);
  }

  // Deep shadow hood & glowing eyes
  px(ctx, 11, 3 + bob, '#0f131a', 10, 9);
  px(ctx, 12, 3 + bob, pal.clothDeep, 8, 8);
  px(ctx, 12, 3 + bob, pal.clothDark, 7, 4);
  px(ctx, 13, 3 + bob, pal.clothMid, 4, 2);
  px(ctx, 14, 3 + bob, pal.clothBright, 2, 1);
  // Pointed hood peak back
  px(ctx, 9, 5 + bob, pal.clothDeep, 3, 4);
  px(ctx, 10, 5 + bob, pal.clothDark, 2, 2);
  // Face shadow cavity + mask + crisp glowing eyes
  px(ctx, 13, 7 + bob, '#09070d', 6, 4);
  px(ctx, 14, 8 + bob, '#34d399', 1, 1);
  px(ctx, 17, 8 + bob, '#34d399', 1, 1);
  px(ctx, 13, 10 + bob, pal.clothDark, 6, 2);
  px(ctx, 14, 10 + bob, pal.clothMid, 4, 1);

  return withOutline(c, '#08060c');
}

// ==================== PLAYER: BRUXO (32×32, 3/4 VOID WARLOCK) ====================

function paintWarlockFrame(
  pal: PlayerPalette,
  pose: 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'attack'
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bob = pose === 'idle1' ? 1 : 0;
  const step = pose === 'walk0' ? -1 : pose === 'walk1' ? 1 : 0;
  const sway = pose === 'walk0' ? -1 : pose === 'walk1' ? 1 : 0;
  const attacking = pose === 'attack';

  // Floating void staff behind / thrust forward on cast
  const sx = attacking ? 23 : 22;
  const sy = attacking ? 5 : 4 + bob;
  px(ctx, sx, sy + 6, '#3b2416', 2, 20);
  px(ctx, sx, sy + 6, '#694026', 1, 18);
  // Ornate crescent finial
  px(ctx, sx - 2, sy + 2, pal.goldMid, 6, 2);
  px(ctx, sx - 3, sy + 1, pal.goldBright, 2, 3);
  px(ctx, sx + 3, sy + 1, pal.goldMid, 2, 3);
  px(ctx, sx - 1, sy + 4, pal.goldDeep, 4, 2);
  // Glowing abyssal crystal orb
  px(ctx, sx - 1, sy + 1, '#9333ea', 4, 3);
  px(ctx, sx, sy + 1, '#e879f9', 2, 2);
  px(ctx, sx, sy + 1, '#fdf4ff', 1, 1);
  if (attacking) {
    px(ctx, sx + 4, sy + 1, '#e879f9', 2, 2);
    px(ctx, sx + 6, sy + 2, '#fdf4ff', 2, 1);
  }

  // Layered arcane robe hem & floating shadow wisps
  px(ctx, 10 + sway, 22 + bob, '#160a29', 12, 8);
  px(ctx, 11 + sway, 21 + bob, pal.clothDeep, 10, 8);
  px(ctx, 12 + sway, 21 + bob, pal.clothDark, 8, 6);
  px(ctx, 14 + sway, 22 + bob, pal.clothMid, 4, 5);
  // Animated stepping hem notch
  px(ctx, 13 + step, 29, '#09070d', 2, 2);
  px(ctx, 17 - step, 29, '#09070d', 2, 2);
  // Gold rune trim along robe center & bottom
  px(ctx, 15 + sway, 15 + bob, pal.goldMid, 2, 13);
  px(ctx, 15 + sway, 15 + bob, pal.goldBright, 1, 10);
  px(ctx, 11 + sway, 27 + bob, pal.goldDeep, 10, 1);
  px(ctx, 12 + sway, 26 + bob, pal.goldMid, 8, 1);

  // Inner robe torso & mantle
  px(ctx, 10, 13 + bob, '#160a29', 12, 10);
  px(ctx, 11, 13 + bob, pal.clothDeep, 10, 9);
  px(ctx, 12, 13 + bob, pal.clothDark, 8, 7);
  px(ctx, 13, 14 + bob, pal.clothMid, 6, 4);
  px(ctx, 15, 16 + bob, '#e879f9', 2, 2); // void rune gem

  // High gothic shoulder mantle / collar spikes
  px(ctx, 7, 11 + bob, pal.clothDeep, 6, 5);
  px(ctx, 8, 11 + bob, pal.clothDark, 5, 3);
  px(ctx, 8, 11 + bob, pal.goldMid, 4, 1);
  px(ctx, 19, 11 + bob, pal.clothDeep, 6, 5);
  px(ctx, 19, 11 + bob, pal.clothDark, 5, 3);
  px(ctx, 20, 11 + bob, pal.goldMid, 4, 1);

  // Left hand conjuring a tiny floating void orb
  const orbY = 14 + (bob === 0 ? -1 : 1);
  px(ctx, 5, orbY, '#581c87', 4, 4);
  px(ctx, 6, orbY + 1, '#e879f9', 2, 2);
  px(ctx, 6, orbY + 1, '#fdf4ff', 1, 1);
  px(ctx, 7, 18 + bob, pal.clothDark, 3, 4);

  // Pointed horned hood / dark crown
  px(ctx, 13, 0 + bob, pal.clothDeep, 6, 3);
  px(ctx, 14, 1 + bob, pal.clothMid, 4, 2);
  // Subtle void horns curving outward
  px(ctx, 9, 2 + bob, '#3b244f', 3, 3);
  px(ctx, 10, 1 + bob, '#c084fc', 1, 2);
  px(ctx, 20, 2 + bob, '#3b244f', 3, 3);
  px(ctx, 21, 1 + bob, '#c084fc', 1, 2);
  // Hood dome
  px(ctx, 11, 3 + bob, '#160a29', 10, 9);
  px(ctx, 12, 3 + bob, pal.clothDeep, 8, 8);
  px(ctx, 12, 3 + bob, pal.clothDark, 7, 4);
  px(ctx, 13, 3 + bob, pal.goldMid, 6, 1);
  // Deep void face + glowing violet eyes
  px(ctx, 13, 7 + bob, '#09070d', 6, 5);
  px(ctx, 14, 8 + bob, '#e879f9', 2, 1);
  px(ctx, 17, 8 + bob, '#e879f9', 1, 1);
  px(ctx, 14, 8 + bob, '#fdf4ff', 1, 1);

  return withOutline(c, '#08060c');
}

// ==================== RAIDER MOB: SAQUEADOR GOBLIN (28×32, 3/4 detailed) ====================

const RAIDER_PAL = {
  skinDeep: '#1d3017',
  skinDark: '#335227',
  skinMid: '#518038',
  skinLight: '#7ab34d',
  eyeGlow: '#fde047',
  eyeCore: '#fef9c3',
  bandDark: '#69121a',
  bandMid: '#a61c28',
  bandLight: '#dc2626',
  bandSpec: '#f87171',
  leatherDeep: '#241610',
  leatherDark: '#3d251b',
  leatherMid: '#633d2b',
  leatherLight: '#8c5a3e',
  steelDark: '#475569',
  steelMid: '#94a3b8',
  steelBright: '#e2e8f0',
  rust: '#9a3412',
};

function paintRaiderFrame(pose: 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'attack'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(28, 32);
  const bob = pose === 'idle1' ? 1 : 0;
  const step = pose === 'walk0' ? -1 : pose === 'walk1' ? 1 : 0;
  const attacking = pose === 'attack';

  // Trailing red bandana tails
  const tailShift = pose === 'walk0' ? -2 : pose === 'walk1' ? -1 : 0;
  px(ctx, 5 + tailShift, 10 + bob, RAIDER_PAL.bandDark, 4, 2);
  px(ctx, 4 + tailShift, 12 + bob, RAIDER_PAL.bandMid, 3, 2);
  px(ctx, 6 + tailShift, 11 + bob, RAIDER_PAL.bandLight, 2, 1);

  // Legs (bow-legged goblin stance)
  const llx = 9 + (step > 0 ? -1 : step < 0 ? 1 : 0);
  const rlx = 15 + (step > 0 ? 2 : step < 0 ? -1 : 0);
  const lly = 23 + (step > 0 ? 1 : 0);
  const rly = 23 + (step < 0 ? 1 : 0);

  px(ctx, llx, lly, RAIDER_PAL.skinDark, 3, 4);
  px(ctx, llx, lly, RAIDER_PAL.skinMid, 2, 3);
  px(ctx, llx - 1, lly + 4, RAIDER_PAL.leatherDeep, 4, 3);
  px(ctx, llx, lly + 4, RAIDER_PAL.leatherMid, 2, 2);

  px(ctx, rlx, rly, RAIDER_PAL.skinDark, 3, 4);
  px(ctx, rlx, rly, RAIDER_PAL.skinMid, 2, 3);
  px(ctx, rlx, rly + 4, RAIDER_PAL.leatherDeep, 4, 3);
  px(ctx, rlx + 1, rly + 4, RAIDER_PAL.leatherMid, 2, 2);

  // Loincloth & Leather Tunic
  px(ctx, 9, 20 + bob, RAIDER_PAL.leatherDeep, 10, 4);
  px(ctx, 11, 20 + bob, RAIDER_PAL.leatherDark, 6, 4);
  px(ctx, 12, 21 + bob, RAIDER_PAL.bandMid, 4, 2);
  px(ctx, 13, 21 + bob, RAIDER_PAL.bandLight, 2, 1);

  px(ctx, 9, 15 + bob, RAIDER_PAL.leatherDeep, 10, 6);
  px(ctx, 10, 15 + bob, RAIDER_PAL.leatherDark, 8, 5);
  px(ctx, 11, 15 + bob, RAIDER_PAL.leatherMid, 6, 4);
  px(ctx, 12, 16 + bob, RAIDER_PAL.leatherLight, 3, 2);
  // Strap & buckle
  px(ctx, 10, 16 + bob, RAIDER_PAL.leatherDeep, 2, 1);
  px(ctx, 12, 17 + bob, RAIDER_PAL.leatherDeep, 2, 1);
  px(ctx, 14, 18 + bob, RAIDER_PAL.steelMid, 2, 1);
  // Belt
  px(ctx, 9, 19 + bob, RAIDER_PAL.leatherDeep, 10, 2);
  px(ctx, 13, 19 + bob, RAIDER_PAL.steelMid, 2, 2);
  px(ctx, 13, 19 + bob, RAIDER_PAL.steelBright, 1, 1);

  // Left arm & wrist wrap
  px(ctx, 6, 16 + bob, RAIDER_PAL.skinDark, 3, 4);
  px(ctx, 6, 16 + bob, RAIDER_PAL.skinMid, 2, 2);
  px(ctx, 6, 19 + bob, RAIDER_PAL.leatherMid, 3, 2);
  px(ctx, 6, 21 + bob, RAIDER_PAL.skinDark, 2, 2);

  // Right arm & Jagged Dagger
  if (!attacking) {
    px(ctx, 19, 16 + bob, RAIDER_PAL.skinDark, 3, 4);
    px(ctx, 19, 16 + bob, RAIDER_PAL.skinMid, 2, 2);
    px(ctx, 19, 19 + bob, RAIDER_PAL.leatherDark, 3, 2);
    // Upright curved dagger
    px(ctx, 21, 11 + bob, RAIDER_PAL.steelBright, 1, 6);
    px(ctx, 22, 12 + bob, RAIDER_PAL.steelMid, 1, 5);
    px(ctx, 22, 14 + bob, RAIDER_PAL.rust, 1, 2);
    px(ctx, 20, 17 + bob, RAIDER_PAL.leatherMid, 4, 1);
    px(ctx, 21, 18 + bob, RAIDER_PAL.leatherDeep, 2, 2);
  } else {
    px(ctx, 18, 17, RAIDER_PAL.skinMid, 3, 3);
    px(ctx, 20, 16, RAIDER_PAL.leatherDark, 2, 3);
    // Lunging dagger slash forward
    px(ctx, 22, 16, RAIDER_PAL.steelBright, 5, 1);
    px(ctx, 22, 17, RAIDER_PAL.steelMid, 5, 1);
    px(ctx, 23, 18, RAIDER_PAL.steelDark, 3, 1);
    px(ctx, 25, 17, RAIDER_PAL.bandLight, 2, 1); // blood glint
  }

  // Head & Large Pointed Goblin Ears
  // Left ear
  px(ctx, 4, 9 + bob, RAIDER_PAL.skinDark, 4, 2);
  px(ctx, 5, 9 + bob, RAIDER_PAL.skinMid, 3, 1);
  px(ctx, 3, 8 + bob, RAIDER_PAL.skinLight, 2, 1);
  // Right ear
  px(ctx, 20, 9 + bob, RAIDER_PAL.skinDark, 4, 2);
  px(ctx, 20, 9 + bob, RAIDER_PAL.skinMid, 3, 1);
  px(ctx, 23, 8 + bob, RAIDER_PAL.skinDeep, 2, 1);
  // Face skull
  px(ctx, 8, 7 + bob, RAIDER_PAL.skinDeep, 12, 9);
  px(ctx, 9, 7 + bob, RAIDER_PAL.skinDark, 10, 8);
  px(ctx, 9, 8 + bob, RAIDER_PAL.skinMid, 9, 6);
  px(ctx, 10, 9 + bob, RAIDER_PAL.skinLight, 7, 3);
  // Crimson bandana cap
  px(ctx, 8, 5 + bob, RAIDER_PAL.bandDark, 12, 4);
  px(ctx, 9, 5 + bob, RAIDER_PAL.bandMid, 10, 3);
  px(ctx, 10, 5 + bob, RAIDER_PAL.bandLight, 8, 2);
  px(ctx, 11, 5 + bob, RAIDER_PAL.bandSpec, 4, 1);
  // Eyes & furrowed brow
  px(ctx, 10, 10 + bob, RAIDER_PAL.skinDeep, 3, 2);
  px(ctx, 15, 10 + bob, RAIDER_PAL.skinDeep, 3, 2);
  px(ctx, 11, 10 + bob, RAIDER_PAL.eyeGlow, 2, 1);
  px(ctx, 16, 10 + bob, RAIDER_PAL.eyeGlow, 2, 1);
  px(ctx, 11, 10 + bob, RAIDER_PAL.eyeCore, 1, 1);
  px(ctx, 16, 10 + bob, RAIDER_PAL.eyeCore, 1, 1);
  // Pointed nose & toothy sneer
  px(ctx, 13, 11 + bob, RAIDER_PAL.skinLight, 2, 2);
  px(ctx, 14, 12 + bob, RAIDER_PAL.skinDark, 1, 1);
  px(ctx, 11, 13 + bob, '#160d0b', 6, 1);
  px(ctx, 12, 13 + bob, '#fef3c7', 1, 1);
  px(ctx, 15, 13 + bob, '#fef3c7', 1, 1);
  // Crimson neck scarf
  px(ctx, 9, 14 + bob, RAIDER_PAL.bandDark, 10, 2);
  px(ctx, 10, 14 + bob, RAIDER_PAL.bandMid, 8, 1);
  px(ctx, 12, 14 + bob, RAIDER_PAL.bandLight, 3, 1);

  return withOutline(c, '#08060c');
}

// ==================== GUILD OFFICER NPC: OFICIAL ALDRIC (32×32) ====================

const NPC_PAL = {
  skinDeep: '#9e6c4e',
  skinDark: '#c9906b',
  skinMid: '#e6b892',
  skinLight: '#f7d7bc',
  beardDeep: '#2e1f18',
  beardMid: '#4f362b',
  beardLight: '#6e4e3f',
  eye: '#1e293b',
  hatDeep: '#1b2330',
  hatDark: '#2f3d52',
  hatMid: '#475973',
  hatLight: '#6e84a3',
  plumeDark: '#94a3b8',
  plumeMid: '#e2e8f0',
  plumeBright: '#ffffff',
  coatDeep: '#2c0d1b',
  coatDark: '#521831',
  coatMid: '#82274e',
  coatLight: '#ad3b6b',
  goldDeep: '#8c5d12',
  goldMid: '#d99e32',
  goldBright: '#fde047',
  scrollDark: '#b89f72',
  scrollMid: '#e8d5ab',
  scrollBright: '#fef3c7',
  wax: '#dc2626',
  bootDark: '#17141d',
  bootMid: '#2d2738',
};

function paintNpcFrame(pose: 'idle0' | 'idle1'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bob = pose === 'idle1' ? 1 : 0;

  // Boots
  px(ctx, 11, 26, NPC_PAL.bootDark, 4, 4);
  px(ctx, 12, 26, NPC_PAL.bootMid, 2, 3);
  px(ctx, 17, 26, NPC_PAL.bootDark, 4, 4);
  px(ctx, 18, 26, NPC_PAL.bootMid, 2, 3);

  // Officer Longcoat
  px(ctx, 10, 14 + bob, NPC_PAL.coatDeep, 12, 13);
  px(ctx, 11, 14 + bob, NPC_PAL.coatDark, 10, 12);
  px(ctx, 12, 14 + bob, NPC_PAL.coatMid, 8, 10);
  px(ctx, 13, 15 + bob, NPC_PAL.coatLight, 5, 5);
  // Dark center seam & gold double buttons
  px(ctx, 15, 14 + bob, NPC_PAL.coatDeep, 2, 13);
  px(ctx, 13, 16 + bob, NPC_PAL.goldBright, 1, 1);
  px(ctx, 18, 16 + bob, NPC_PAL.goldBright, 1, 1);
  px(ctx, 13, 18 + bob, NPC_PAL.goldMid, 1, 1);
  px(ctx, 18, 18 + bob, NPC_PAL.goldMid, 1, 1);
  px(ctx, 13, 22 + bob, NPC_PAL.goldMid, 1, 1);
  px(ctx, 18, 22 + bob, NPC_PAL.goldMid, 1, 1);
  // Gold belt & sash
  px(ctx, 10, 20 + bob, NPC_PAL.bootDark, 12, 2);
  px(ctx, 14, 20 + bob, NPC_PAL.goldMid, 4, 2);
  px(ctx, 15, 20 + bob, NPC_PAL.goldBright, 2, 1);
  // Gold bottom hem
  px(ctx, 11, 25 + bob, NPC_PAL.goldDeep, 4, 1);
  px(ctx, 17, 25 + bob, NPC_PAL.goldDeep, 4, 1);

  // Gold Epaulets / Shoulders
  px(ctx, 8, 13 + bob, NPC_PAL.goldMid, 4, 2);
  px(ctx, 9, 13 + bob, NPC_PAL.goldBright, 3, 1);
  px(ctx, 20, 13 + bob, NPC_PAL.goldMid, 4, 2);
  px(ctx, 20, 13 + bob, NPC_PAL.goldBright, 3, 1);

  // Arms
  px(ctx, 8, 15 + bob, NPC_PAL.coatDark, 3, 6);
  px(ctx, 8, 15 + bob, NPC_PAL.coatMid, 2, 4);
  px(ctx, 8, 20 + bob, NPC_PAL.skinMid, 2, 2);

  px(ctx, 21, 15 + bob, NPC_PAL.coatDark, 3, 6);
  px(ctx, 21, 15 + bob, NPC_PAL.coatMid, 2, 4);
  px(ctx, 21, 19 + bob, NPC_PAL.skinMid, 2, 2);

  // Contract Parchment Scroll in right hand
  px(ctx, 22, 16 + bob, NPC_PAL.scrollDark, 5, 7);
  px(ctx, 22, 16 + bob, NPC_PAL.scrollMid, 4, 6);
  px(ctx, 23, 16 + bob, NPC_PAL.scrollBright, 2, 5);
  px(ctx, 22, 19 + bob, NPC_PAL.wax, 5, 1);
  px(ctx, 24, 19 + bob, '#f87171', 1, 1);

  // Collar & Gold Ascot
  px(ctx, 13, 13 + bob, '#f8fafc', 6, 2);
  px(ctx, 15, 14 + bob, NPC_PAL.goldBright, 2, 2);

  // Head & Beard
  px(ctx, 11, 7 + bob, NPC_PAL.skinDeep, 10, 7);
  px(ctx, 12, 7 + bob, NPC_PAL.skinDark, 8, 6);
  px(ctx, 12, 7 + bob, NPC_PAL.skinMid, 7, 5);
  px(ctx, 13, 8 + bob, NPC_PAL.skinLight, 4, 2);
  // Eyes
  px(ctx, 13, 9 + bob, NPC_PAL.eye, 1, 2);
  px(ctx, 18, 9 + bob, NPC_PAL.eye, 1, 2);
  // Distinguished trimmed beard & mustache
  px(ctx, 11, 11 + bob, NPC_PAL.beardDeep, 10, 3);
  px(ctx, 12, 11 + bob, NPC_PAL.beardMid, 8, 2);
  px(ctx, 13, 11 + bob, NPC_PAL.beardLight, 5, 1);
  px(ctx, 14, 12 + bob, NPC_PAL.beardDeep, 4, 1);

  // Officer Tricorn/Peaked Cap + Feather Plume
  // White plume
  px(ctx, 18, 0 + bob, NPC_PAL.plumeMid, 3, 2);
  px(ctx, 19, 0 + bob, NPC_PAL.plumeBright, 2, 1);
  px(ctx, 19, 2 + bob, NPC_PAL.plumeDark, 3, 2);
  px(ctx, 21, 3 + bob, NPC_PAL.plumeMid, 2, 2);
  // Hat crown & brim
  px(ctx, 10, 3 + bob, NPC_PAL.hatDeep, 12, 4);
  px(ctx, 11, 3 + bob, NPC_PAL.hatDark, 10, 3);
  px(ctx, 12, 3 + bob, NPC_PAL.hatMid, 7, 2);
  px(ctx, 13, 3 + bob, NPC_PAL.hatLight, 3, 1);
  px(ctx, 8, 6 + bob, NPC_PAL.hatDeep, 16, 2);
  px(ctx, 9, 6 + bob, NPC_PAL.hatDark, 14, 1);
  // Gold Guild emblem band
  px(ctx, 11, 5 + bob, NPC_PAL.goldDeep, 10, 1);
  px(ctx, 14, 4 + bob, NPC_PAL.goldMid, 4, 2);
  px(ctx, 15, 4 + bob, NPC_PAL.goldBright, 2, 1);

  return withOutline(c, '#08060c');
}

function paintNpcPortrait(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(36, 36);
  // Background warm dark guild frame
  px(ctx, 0, 0, '#1a1412', 36, 36);
  px(ctx, 2, 2, '#281d18', 32, 32);

  // Shoulders & Burgundy coat
  px(ctx, 5, 25, NPC_PAL.coatDeep, 26, 11);
  px(ctx, 7, 25, NPC_PAL.coatDark, 22, 11);
  px(ctx, 9, 26, NPC_PAL.coatMid, 18, 10);
  px(ctx, 11, 27, NPC_PAL.coatLight, 10, 5);
  px(ctx, 17, 25, NPC_PAL.coatDeep, 2, 11);
  // Gold epaulets & chest trim
  px(ctx, 4, 25, NPC_PAL.goldMid, 7, 3);
  px(ctx, 5, 25, NPC_PAL.goldBright, 5, 1);
  px(ctx, 25, 25, NPC_PAL.goldMid, 7, 3);
  px(ctx, 26, 25, NPC_PAL.goldBright, 5, 1);
  px(ctx, 14, 28, NPC_PAL.goldBright, 2, 2);
  px(ctx, 20, 28, NPC_PAL.goldBright, 2, 2);
  px(ctx, 14, 32, NPC_PAL.goldMid, 2, 2);
  px(ctx, 20, 32, NPC_PAL.goldMid, 2, 2);

  // Collar
  px(ctx, 13, 23, '#f8fafc', 10, 3);
  px(ctx, 16, 24, NPC_PAL.goldBright, 4, 3);

  // Face
  px(ctx, 10, 11, NPC_PAL.skinDeep, 16, 14);
  px(ctx, 11, 11, NPC_PAL.skinDark, 14, 13);
  px(ctx, 12, 11, NPC_PAL.skinMid, 12, 11);
  px(ctx, 13, 12, NPC_PAL.skinLight, 8, 5);
  // Eyes & eyebrows
  px(ctx, 12, 14, NPC_PAL.beardMid, 4, 1);
  px(ctx, 20, 14, NPC_PAL.beardMid, 4, 1);
  px(ctx, 13, 15, '#ffffff', 3, 2);
  px(ctx, 20, 15, '#ffffff', 3, 2);
  px(ctx, 14, 15, NPC_PAL.eye, 2, 2);
  px(ctx, 21, 15, NPC_PAL.eye, 2, 2);
  // Nose
  px(ctx, 17, 15, NPC_PAL.skinLight, 2, 4);
  px(ctx, 18, 18, NPC_PAL.skinDark, 1, 1);
  // Mustache & trimmed beard
  px(ctx, 11, 19, NPC_PAL.beardDeep, 14, 6);
  px(ctx, 12, 19, NPC_PAL.beardMid, 12, 5);
  px(ctx, 13, 19, NPC_PAL.beardLight, 9, 2);
  px(ctx, 15, 21, '#7f1d1d', 6, 1); // mouth hint

  // Feather plume
  px(ctx, 22, 2, NPC_PAL.plumeMid, 7, 4);
  px(ctx, 24, 2, NPC_PAL.plumeBright, 4, 2);
  px(ctx, 25, 5, NPC_PAL.plumeDark, 6, 4);
  px(ctx, 27, 6, NPC_PAL.plumeMid, 3, 3);

  // Officer Hat
  px(ctx, 8, 5, NPC_PAL.hatDeep, 20, 7);
  px(ctx, 9, 5, NPC_PAL.hatDark, 18, 6);
  px(ctx, 10, 5, NPC_PAL.hatMid, 13, 4);
  px(ctx, 11, 5, NPC_PAL.hatLight, 7, 2);
  px(ctx, 5, 10, NPC_PAL.hatDeep, 26, 3);
  px(ctx, 6, 10, NPC_PAL.hatDark, 24, 2);
  px(ctx, 9, 9, NPC_PAL.goldDeep, 18, 2);
  px(ctx, 15, 7, NPC_PAL.goldMid, 6, 4);
  px(ctx, 16, 7, NPC_PAL.goldBright, 4, 2);

  return withOutline(c, '#08060c');
}

// ==================== 32×32 HIGH-DETAIL TILES (WARSPEAR STYLE) ====================

function makeStoneFloorTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const bases = ['#242636', '#212332', '#27293b', '#1f212e', '#252438'];
  const base = bases[variant % bases.length];
  px(ctx, 0, 0, base, 32, 32);

  // Outer mortar groove (2px crisp ruin slab feel)
  px(ctx, 0, 0, '#10111a', 32, 1);
  px(ctx, 0, 0, '#10111a', 1, 32);
  px(ctx, 0, 31, '#10111a', 32, 1);
  px(ctx, 31, 0, '#10111a', 1, 32);

  // Top-left bevel highlight & bottom-right shadow
  px(ctx, 1, 1, '#33364d', 30, 1);
  px(ctx, 1, 1, '#33364d', 1, 30);
  px(ctx, 2, 2, '#2d3044', 28, 1);
  px(ctx, 2, 2, '#2d3044', 1, 28);
  px(ctx, 2, 30, '#181a26', 29, 1);
  px(ctx, 30, 2, '#181a26', 1, 29);

  // Subtle carved grain speckles (deterministic)
  for (let i = 0; i < 24; i++) {
    const gx = 3 + Math.floor(hash2(i, variant, 1) * 26);
    const gy = 3 + Math.floor(hash2(i, variant, 2) * 26);
    px(ctx, gx, gy, i % 3 === 0 ? '#31354a' : '#1b1d2b', i % 4 === 0 ? 2 : 1, 1);
  }

  if (variant === 1) {
    // Detailed branching hairline crack
    const pts = [
      [11, 2], [12, 5], [13, 8], [15, 11], [14, 15], [16, 18], [19, 21], [21, 25], [22, 29],
    ];
    for (const [x, y] of pts) {
      px(ctx, x, y, '#10111a', 1, 3);
      px(ctx, x + 1, y, '#383b54', 1, 2);
    }
    px(ctx, 15, 11, '#10111a', 5, 1);
    px(ctx, 20, 12, '#10111a', 3, 1);
  } else if (variant === 2) {
    // Creeping damp emerald moss in corners
    px(ctx, 1, 1, '#1b3324', 9, 3);
    px(ctx, 1, 4, '#1b3324', 5, 4);
    px(ctx, 2, 1, '#284d35', 6, 2);
    px(ctx, 2, 3, '#284d35', 3, 3);
    px(ctx, 3, 1, '#3b6e4c', 3, 1);
    // Small secondary patch bottom right
    px(ctx, 24, 26, '#1b3324', 7, 5);
    px(ctx, 26, 27, '#284d35', 4, 3);
    px(ctx, 27, 27, '#3b6e4c', 2, 1);
  } else if (variant === 3) {
    // Split 2-slab masonry seam
    px(ctx, 0, 15, '#10111a', 32, 1);
    px(ctx, 1, 14, '#181a26', 30, 1);
    px(ctx, 1, 16, '#33364d', 30, 1);
    px(ctx, 16, 15, '#10111a', 1, 16);
    px(ctx, 17, 17, '#33364d', 1, 13);
    px(ctx, 15, 17, '#181a26', 1, 13);
  } else if (variant === 4) {
    // Carved Guild Sanctum gold/violet crest tile
    px(ctx, 6, 6, '#3b2d59', 20, 1);
    px(ctx, 6, 25, '#3b2d59', 20, 1);
    px(ctx, 6, 6, '#3b2d59', 1, 20);
    px(ctx, 25, 6, '#3b2d59', 1, 20);
    px(ctx, 8, 8, '#553f85', 16, 1);
    px(ctx, 8, 23, '#553f85', 16, 1);
    px(ctx, 12, 15, '#8f6b29', 8, 2);
    px(ctx, 15, 12, '#8f6b29', 2, 8);
    px(ctx, 14, 14, '#d9a438', 4, 4);
    px(ctx, 15, 15, '#c084fc', 2, 2);
  }
  return c;
}

function makeGrassTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const base = variant === 1 ? '#1c2b21' : variant === 2 ? '#1f3025' : variant === 3 ? '#1a271f' : '#1d2d23';
  px(ctx, 0, 0, base, 32, 32);

  // Subtle organic soil mottling patches
  for (let i = 0; i < 10; i++) {
    const pxX = Math.floor(hash2(i, variant, 10) * 26);
    const pxY = Math.floor(hash2(i, variant, 11) * 26);
    px(ctx, pxX, pxY, i % 2 === 0 ? '#16241b' : '#233629', 4 + (i % 3), 3);
  }

  // Detailed multi-tone grass blade tufts
  const tuftCount = 12;
  for (let i = 0; i < tuftCount; i++) {
    const bx = 2 + Math.floor(hash2(i, variant, 21) * 27);
    const by = 3 + Math.floor(hash2(i, variant, 22) * 25);
    px(ctx, bx, by + 1, '#121c15', 3, 2); // shadow base
    px(ctx, bx, by - 1, '#2a4d34', 1, 3);
    px(ctx, bx + 2, by, '#2a4d34', 1, 2);
    px(ctx, bx + 1, by - 2, '#3a6b46', 1, 3);
    if (i % 3 === 0) {
      px(ctx, bx + 1, by - 2, '#518c5d', 1, 1); // lit blade tip
    }
  }

  if (variant === 2) {
    // Tiny wild forest pebbles
    px(ctx, 20, 12, '#39404a', 3, 2);
    px(ctx, 20, 12, '#525b69', 2, 1);
    px(ctx, 7, 23, '#39404a', 2, 2);
    px(ctx, 7, 23, '#525b69', 1, 1);
  } else if (variant === 3) {
    // Tiny muted wildflower specks
    px(ctx, 11, 14, '#7d9e59', 2, 2);
    px(ctx, 11, 13, '#d9b95b', 1, 1);
    px(ctx, 23, 21, '#7d9e59', 2, 2);
    px(ctx, 24, 20, '#b5c4d6', 1, 1);
  }
  return c;
}

function makeDirtTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const base = variant === 1 ? '#2e231c' : variant === 2 ? '#342820' : variant === 3 ? '#2c211b' : '#31261e';
  px(ctx, 0, 0, base, 32, 32);

  // Darker trampled hollows & warmer earth ridges
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(hash2(i, variant, 31) * 26);
    const y = Math.floor(hash2(i, variant, 32) * 26);
    px(ctx, x, y, i % 2 === 0 ? '#241b15' : '#3d2f25', 4 + (i % 4), 2 + (i % 2));
  }

  // Scattered pebbles & grit
  for (let i = 0; i < 14; i++) {
    const x = 1 + Math.floor(hash2(i, variant, 41) * 28);
    const y = 1 + Math.floor(hash2(i, variant, 42) * 28);
    const w = i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
    px(ctx, x, y, i % 2 === 0 ? '#4d3c30' : '#1e1612', w, 1);
    if (w >= 2) px(ctx, x, y - 1, '#5e4b3d', w - 1, 1);
  }

  if (variant === 2) {
    // Patchy trampled dry grass tuft
    px(ctx, 7, 19, '#3d4724', 1, 3);
    px(ctx, 9, 20, '#3d4724', 1, 2);
    px(ctx, 8, 18, '#53612f', 1, 3);
    px(ctx, 21, 9, '#3d4724', 2, 2);
    px(ctx, 22, 8, '#53612f', 1, 2);
  } else if (variant === 3) {
    // Tiny cracked mud / boot scuff lines
    px(ctx, 13, 14, '#1c1510', 6, 1);
    px(ctx, 16, 15, '#1c1510', 3, 1);
    px(ctx, 13, 13, '#47362b', 5, 1);
  }
  return c;
}

function makeTrailTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  // Warm packed dirt bed beneath cobbles
  px(ctx, 0, 0, '#2c2420', 32, 32);
  for (let i = 0; i < 12; i++) {
    px(ctx, Math.floor(hash2(i, variant, 51) * 28), Math.floor(hash2(i, variant, 52) * 28), '#211a17', 3, 2);
  }

  const cobbles =
    variant === 0
      ? [
          [2, 2, 12, 8], [16, 1, 14, 9],
          [1, 12, 9, 9], [12, 12, 11, 8], [25, 12, 6, 9],
          [3, 23, 13, 7], [18, 22, 12, 8],
        ]
      : variant === 1
      ? [
          [1, 1, 9, 9], [12, 2, 12, 8], [26, 2, 5, 8],
          [2, 12, 13, 9], [17, 11, 13, 9],
          [2, 23, 10, 7], [14, 22, 16, 8],
        ]
      : [
          [2, 2, 14, 7], [18, 2, 12, 8],
          [3, 11, 10, 9], [15, 12, 15, 8],
          [1, 22, 12, 8], [15, 22, 14, 8],
        ];

  for (let i = 0; i < cobbles.length; i++) {
    const [sx, sy, sw, sh] = cobbles[i];
    const h = hash2(i, variant, 61);
    const body = h > 0.66 ? '#524b50' : h > 0.33 ? '#463f44' : '#3d373b';
    px(ctx, sx, sy, '#181417', sw, sh);
    px(ctx, sx + 1, sy + 1, body, sw - 2, sh - 2);
    // Top-left bevel light
    px(ctx, sx + 1, sy + 1, '#686066', sw - 3, 1);
    px(ctx, sx + 1, sy + 1, '#61595f', 1, sh - 3);
    // Bottom edge shade
    px(ctx, sx + 1, sy + sh - 2, '#2d282b', sw - 2, 1);
  }
  return c;
}

function makeBrickWallFace(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 0, 0, '#100f17', 32, 32);

  const rows: Array<[number, number, number, number]> = [
    [0, 1, 14, 6], [16, 1, 15, 6],
    [0, 9, 7, 6], [9, 9, 14, 6], [25, 9, 7, 6],
    [0, 17, 15, 6], [17, 17, 14, 6],
    [0, 25, 9, 6], [11, 25, 13, 6], [26, 25, 6, 6],
  ];

  for (let i = 0; i < rows.length; i++) {
    const [bx, by, bw, bh] = rows[i];
    const shade = (i + variant) % 3;
    const mid = shade === 0 ? '#39374d' : shade === 1 ? '#312f42' : '#2c2a3c';
    px(ctx, bx, by, mid, bw, bh);
    px(ctx, bx, by, '#524f6e', bw, 1);
    px(ctx, bx, by + 1, '#43415a', bw - 1, 1);
    px(ctx, bx, by + bh - 1, '#1e1d29', bw, 1);
    // Tiny stone chip
    if (hash2(i, variant, 77) > 0.6) {
      px(ctx, bx + 2, by + 2, '#252433', 2, 2);
    }
  }

  // Creeping moss vines dripping down masonry
  if (variant === 1) {
    px(ctx, 11, 0, '#1b3324', 5, 12);
    px(ctx, 12, 0, '#2a5238', 3, 10);
    px(ctx, 13, 1, '#3d704f', 2, 6);
    px(ctx, 12, 12, '#1b3324', 3, 4);
  } else if (variant === 2) {
    px(ctx, 22, 0, '#1b3324', 4, 8);
    px(ctx, 23, 1, '#2a5238', 2, 6);
    px(ctx, 4, 24, '#1b3324', 6, 7);
    px(ctx, 5, 25, '#2a5238', 4, 5);
  }
  return c;
}

function makeWallTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  px(ctx, 0, 0, '#0e0d15', 32, 32);
  px(ctx, 0, 3, '#2e2d40', 32, 24);
  px(ctx, 0, 3, '#44425c', 32, 3);
  px(ctx, 0, 22, '#575575', 32, 4);
  px(ctx, 0, 26, '#1a1924', 32, 2);
  // Battlement seam
  px(ctx, 15, 3, '#171621', 2, 24);
  px(ctx, 17, 3, '#535170', 1, 22);
  return c;
}

// ==================== 32×32+ HIGH-DETAIL PROPS ====================

function makePillarSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 46);
  // Capital top
  px(ctx, 4, 2, '#2d2b3d', 24, 9);
  px(ctx, 4, 2, '#7d7999', 24, 2);
  px(ctx, 5, 4, '#595570', 22, 3);
  px(ctx, 6, 7, '#38354a', 20, 4);
  // Fluted shaft
  px(ctx, 8, 11, '#282636', 16, 25);
  px(ctx, 9, 11, '#434057', 14, 25);
  // Flutes with directional light (left bright, right shaded)
  px(ctx, 9, 11, '#6f6b8a', 3, 25);
  px(ctx, 12, 11, '#2f2d40', 1, 25);
  px(ctx, 14, 11, '#585470', 3, 25);
  px(ctx, 17, 11, '#272536', 1, 25);
  px(ctx, 19, 11, '#47435c', 3, 25);
  // Moss & crack on shaft
  px(ctx, 13, 22, '#1d3826', 6, 5);
  px(ctx, 14, 23, '#2d583c', 4, 3);
  px(ctx, 15, 24, '#3e7852', 2, 1);
  px(ctx, 10, 15, '#191824', 3, 1);
  px(ctx, 12, 16, '#191824', 2, 2);
  // Base plinth
  px(ctx, 5, 36, '#38354a', 22, 8);
  px(ctx, 5, 36, '#757191', 22, 2);
  px(ctx, 6, 38, '#4f4c66', 20, 4);
  px(ctx, 4, 42, '#282636', 24, 3);
  px(ctx, 7, 39, '#244730', 5, 4);
  return withOutline(c, '#08060c');
}

function makeTreeSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(48, 52);
  const darkLeaf = '#13291b';
  const midLeaf = '#20422b';
  const lightLeaf = '#326341';
  const specLeaf = '#4b8a5b';

  const drawFoliageBlob = (cx: number, cy: number, rx: number, ry: number) => {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (d > 1) continue;
        // Directional top-left sunlit shading
        const shadeVal = -x / rx * 0.5 - y / ry * 0.65 + (hash2(cx + x, cy + y, 91) - 0.5) * 0.3;
        let col = darkLeaf;
        if (shadeVal > 0.55) col = specLeaf;
        else if (shadeVal > 0.15) col = lightLeaf;
        else if (shadeVal > -0.3) col = midLeaf;
        px(ctx, cx + x, cy + y, col, 1, 1);
      }
    }
  };

  // Bark trunk + roots
  px(ctx, 20, 32, '#2b1b12', 8, 16);
  px(ctx, 21, 32, '#4a3121', 6, 15);
  px(ctx, 21, 32, '#694730', 2, 13);
  px(ctx, 24, 35, '#3b2619', 1, 10);
  // Exposed roots
  px(ctx, 17, 46, '#2b1b12', 4, 3);
  px(ctx, 18, 46, '#4a3121', 2, 2);
  px(ctx, 27, 46, '#2b1b12', 4, 3);
  px(ctx, 27, 46, '#4a3121', 2, 2);
  px(ctx, 20, 48, '#2b1b12', 8, 2);

  // Layered dark-fantasy oak/pine crown
  drawFoliageBlob(15, 29, 10, 8);
  drawFoliageBlob(33, 29, 10, 8);
  drawFoliageBlob(24, 31, 12, 8);
  drawFoliageBlob(17, 21, 11, 9);
  drawFoliageBlob(31, 21, 11, 9);
  drawFoliageBlob(24, 21, 13, 10);
  drawFoliageBlob(24, 12, 11, 9);
  drawFoliageBlob(19, 15, 7, 6);

  return withOutline(c, '#08060c');
}

function makeCrateSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  // Top face (angled 3/4 view)
  px(ctx, 3, 5, '#59371e', 26, 8);
  px(ctx, 4, 6, '#875933', 24, 6);
  px(ctx, 4, 6, '#ab7444', 24, 2);
  px(ctx, 4, 9, '#452915', 24, 1);

  // Front face
  px(ctx, 3, 13, '#4a2c17', 26, 16);
  px(ctx, 4, 14, '#734725', 24, 14);
  // Horizontal plank seams
  px(ctx, 4, 18, '#382010', 24, 1);
  px(ctx, 4, 19, '#8c5a32', 24, 1);
  px(ctx, 4, 23, '#382010', 24, 1);
  px(ctx, 4, 24, '#8c5a32', 24, 1);

  // Diagonal wooden brace
  for (let i = 0; i < 14; i++) {
    px(ctx, 6 + Math.round(i * 1.3), 14 + i, '#382010', 4, 1);
    px(ctx, 7 + Math.round(i * 1.3), 14 + i, '#9c6639', 2, 1);
  }

  // Framing planks & iron corner brackets
  px(ctx, 3, 13, '#8c5a32', 2, 16);
  px(ctx, 27, 13, '#54331a', 2, 16);
  px(ctx, 3, 13, '#9c6639', 26, 2);
  px(ctx, 3, 27, '#382010', 26, 2);

  // Dark iron rivets & brackets
  const corners = [
    [3, 13], [26, 13], [3, 26], [26, 26],
  ];
  for (const [cx, cy] of corners) {
    px(ctx, cx, cy, '#1f2937', 3, 3);
    px(ctx, cx, cy, '#64748b', 2, 1);
    px(ctx, cx + 1, cy + 1, '#94a3b8', 1, 1);
  }

  return withOutline(c, '#08060c');
}

function makeRockSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  const cx = 16;
  const cy = 19;
  for (let y = 7; y < 29; y++) {
    for (let x = 2; x < 30; x++) {
      const nx = (x - cx) / 12.5;
      const ny = (y - cy) / 9.2;
      const wobble = Math.sin(x * 0.45) * 0.1 + Math.cos(y * 0.5) * 0.08;
      if (nx * nx + ny * ny + wobble > 1.0) continue;
      // Faceted stone lighting
      const light = -nx * 0.65 - ny * 0.7;
      let col = '#252833';
      if (light > 0.55) col = '#8c92a6';
      else if (light > 0.18) col = '#626878';
      else if (light > -0.25) col = '#414552';
      px(ctx, x, y, col, 1, 1);
    }
  }
  // Sharp stone ridge crack
  px(ctx, 13, 14, '#1b1d26', 6, 1);
  px(ctx, 17, 15, '#1b1d26', 2, 3);
  px(ctx, 18, 18, '#1b1d26', 2, 4);
  px(ctx, 14, 15, '#7a8091', 3, 1);
  // Creeping moss cap
  px(ctx, 7, 12, '#1f3d29', 7, 4);
  px(ctx, 8, 11, '#315e40', 5, 3);
  px(ctx, 9, 11, '#4b8a5e', 3, 1);
  px(ctx, 11, 16, '#1f3d29', 3, 2);

  return withOutline(c, '#08060c');
}

function makeBannerSprite(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 40);
  // Iron crossbar & finial
  px(ctx, 11, 1, '#d99e32', 2, 3);
  px(ctx, 10, 2, '#fde047', 4, 2);
  px(ctx, 4, 4, '#475569', 16, 2);
  px(ctx, 4, 4, '#94a3b8', 16, 1);
  px(ctx, 3, 3, '#d99e32', 2, 4);
  px(ctx, 19, 3, '#d99e32', 2, 4);

  // Burgundy cloth standard
  px(ctx, 5, 6, '#360f20', 14, 22);
  px(ctx, 6, 6, '#6e1e40', 12, 20);
  px(ctx, 7, 6, '#992b59', 10, 14);
  px(ctx, 8, 7, '#bd3b71', 4, 8);
  // Forked pennant bottom
  px(ctx, 5, 26, '#360f20', 5, 6);
  px(ctx, 14, 26, '#360f20', 5, 6);
  px(ctx, 6, 26, '#6e1e40', 3, 5);
  px(ctx, 15, 26, '#6e1e40', 3, 5);
  // Gold borders & fringe
  px(ctx, 5, 6, '#d99e32', 1, 24);
  px(ctx, 18, 6, '#b07b20', 1, 24);
  px(ctx, 5, 31, '#fde047', 4, 1);
  px(ctx, 15, 31, '#fde047', 4, 1);
  // Gold guild sword/diamond crest
  px(ctx, 11, 9, '#fde047', 2, 12);
  px(ctx, 8, 13, '#d99e32', 8, 2);
  px(ctx, 10, 12, '#fde047', 4, 4);
  px(ctx, 11, 13, '#ffffff', 1, 1);

  return withOutline(c, '#08060c');
}

function makeTorchFrame(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 24);
  // Wall bracket & handle
  px(ctx, 6, 12, '#334155', 4, 9);
  px(ctx, 7, 12, '#64748b', 2, 8);
  px(ctx, 5, 11, '#94a3b8', 6, 2);
  px(ctx, 6, 20, '#1e293b', 4, 2);
  px(ctx, 5, 14, '#475569', 6, 1);

  // Flickering flame layers
  const shift = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const h = frame === 1 ? 10 : frame === 2 ? 8 : 9;
  px(ctx, 5, 11 - h + 2, '#b91c1c', 6, h - 1);
  px(ctx, 6 + shift, 11 - h, '#ef4444', 4, 3);
  px(ctx, 6, 11 - h + 3, '#f97316', 4, h - 2);
  px(ctx, 7, 7, '#fde047', 2, 4);
  px(ctx, 7 + (frame % 2), 6, '#fef9c3', 1, 2);
  if (frame === 1) px(ctx, 10, 1, '#fde047', 1, 1);
  else if (frame === 2) px(ctx, 4, 2, '#fb923c', 1, 1);
  return c;
}

function makeCampfireFrame(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 32);
  // Ash pit
  px(ctx, 6, 18, '#1a1412', 20, 10);
  px(ctx, 8, 17, '#291f1b', 16, 12);
  // Shaded stone ring
  const stones = [
    [5, 17, 5, 4], [12, 15, 7, 4], [21, 17, 6, 4],
    [4, 22, 5, 4], [23, 22, 5, 4],
    [8, 25, 6, 4], [17, 25, 7, 4],
  ];
  for (const [sx, sy, sw, sh] of stones) {
    px(ctx, sx, sy, '#08060c', sw, sh);
    px(ctx, sx + 1, sy + 1, '#475569', sw - 2, sh - 2);
    px(ctx, sx + 1, sy + 1, '#94a3b8', sw - 3, 1);
  }
  // Crossed logs
  px(ctx, 9, 20, '#3b2416', 14, 3);
  px(ctx, 10, 20, '#694026', 12, 2);
  px(ctx, 11, 22, '#2b190f', 10, 3);
  px(ctx, 12, 22, '#54331d', 8, 1);
  // Glowing ember bed
  px(ctx, 12, 21, frame === 1 ? '#f97316' : '#dc2626', 8, 2);
  px(ctx, 14, 21, '#fde047', 4, 1);

  // Tall animated multi-tone flame
  const s = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const fh = frame === 1 ? 15 : frame === 2 ? 12 : 13;
  px(ctx, 10, 21 - fh + 4, '#991b1b', 12, fh - 3);
  px(ctx, 11 + s, 21 - fh + 1, '#dc2626', 10, fh - 2);
  px(ctx, 13 + s, 21 - fh - 1, '#f97316', 6, 4);
  px(ctx, 12, 21 - fh + 5, '#f97316', 8, fh - 5);
  px(ctx, 14, 21 - fh + 7, '#fde047', 4, Math.max(4, fh - 8));
  px(ctx, 15, 16, '#fef9c3', 2, 4);

  // Floating embers
  px(ctx, frame === 1 ? 19 : 11, frame === 2 ? 3 : 5, '#fde047', 2, 2);
  px(ctx, frame === 0 ? 22 : 13, frame === 1 ? 2 : 7, '#fb923c', 1, 1);
  return c;
}

// ==================== 16×16 SKILL ICONS (CRISP OUTLINED PIXEL ART) ====================

const SKILL_ICON_MATRICES: Record<SkillId, { rows: string[]; pal: Record<string, string> }> = {
  twilight_strike: {
    rows: [
      '................',
      '..........www...',
      '.........wwWWw..',
      '........wwWWp...',
      '.......ppWWp....',
      '......ppWWpp....',
      '.....ppWWpp.....',
      '....ppWWpp......',
      '...ppWWpp..p....',
      '..ggWWpp..pp....',
      '...gGGp..pp.....',
      '..ggGGg.pp......',
      '.dd..gg.........',
      '.dd...g.........',
      '................',
      '................',
    ],
    pal: { w: '#e2e8f0', W: '#ffffff', p: '#a855f7', g: '#d99e32', G: '#fde047', d: '#475569' },
  },
  abyss_taunt: {
    rows: [
      '................',
      '.....gggggg.....',
      '...ggGGGGGGgg...',
      '..gGGrrrrrrGGg..',
      '..gGrRRrrRRrGg..',
      '..gGrReeeeRrGg..',
      '..gGrRrrrrRrGg..',
      '..gGrrRRRRrrGg..',
      '...gGrrrrrrGg...',
      '...gGrrRRrrGg...',
      '....gGrRRrGg....',
      '....gGrrrrGg....',
      '.....gGrrGg.....',
      '......gGGg......',
      '.......gg.......',
      '................',
    ],
    pal: { g: '#b45309', G: '#fbbf24', r: '#991b1b', R: '#ef4444', e: '#fef08a' },
  },
  lead_chains: {
    rows: [
      '................',
      '..........gggg..',
      '.........gGGGGg.',
      '........gG....Gg',
      '........gG.gg.Gg',
      '......yyyGGyyGGg',
      '.....yYYygGggGg.',
      '....yY..yYgggg..',
      '...yY..yY.......',
      '..gGyygG........',
      '.gG..yGg........',
      '.gG..gGg........',
      '..gGGg..........',
      '...gg...........',
      '................',
      '................',
    ],
    pal: { g: '#854d0e', G: '#eab308', y: '#a16207', Y: '#fef08a' },
  },
  aegis_stance: {
    rows: [
      '................',
      '....cccccccc....',
      '..ccCCCCCCCCcc..',
      '.cCCbbbbbbbbCCc.',
      '.cCbBBwwwwBBbCc.',
      '.cCbBwwWWwwBbCc.',
      '.cCbBBwwwwBBbCc.',
      '.cCbbbwwwwbbbCc.',
      '..cCbbWWWWbbCc..',
      '..cCbbbwwbbbCc..',
      '...cCbbwwbbCc...',
      '....cCbbbbCc....',
      '.....cCbbCc.....',
      '......cCCc......',
      '.......cc.......',
      '................',
    ],
    pal: { c: '#0284c7', C: '#7dd3fc', b: '#1e3a8a', B: '#38bdf8', w: '#bae6fd', W: '#f0f9ff' },
  },
  seismic_rupture: {
    rows: [
      '................',
      '.......yy.......',
      '....pp.yy.pp....',
      '..ppPPp..pPPpp..',
      '.pPP..pWWp..PPp.',
      '.pP..pWWWWp..Pp.',
      '..p.pWWggWWp.p..',
      'yy..WWggggWW..yy',
      'yy..WWggggWW..yy',
      '..p.pWWggWWp.p..',
      '.pP..pWWWWp..Pp.',
      '.pPP..pWWp..PPp.',
      '..ppPPp..pPPpp..',
      '....pp.yy.pp....',
      '.......yy.......',
      '................',
    ],
    pal: { p: '#7e22ce', P: '#c084fc', W: '#f3e8ff', g: '#f59e0b', y: '#fde047' },
  },
  vow_sacrifice: {
    rows: [
      '................',
      '................',
      '......pppp......',
      '....ppPPPPpp....',
      '...pP......Pp...',
      '..eE..pppp..bB..',
      '.eEEePPPPPpbBBb.',
      '.eEEePWWWWpbBBb.',
      '.eEEePPPPPpbBBb.',
      '..eE..pppp..bB..',
      '...pP......Pp...',
      '....ppPPPPpp....',
      '......pppp......',
      '................',
      '................',
      '................',
    ],
    pal: {
      e: '#059669',
      E: '#6ee7b7',
      b: '#0284c7',
      B: '#7dd3fc',
      p: '#be185d',
      P: '#f472b6',
      W: '#fce7f3',
    },
  },
  dark_thorns: {
    rows: [
      '................',
      '.......WW.......',
      '.......PP.......',
      '..P...pPPp...P..',
      '...Pp.pppp.pP...',
      '...pPPddddPPp...',
      '..pppdRddRdpPp..',
      'WWPPpdRRRRdpPPWW',
      'PPpppdRRRRdpppPP',
      '..pppdRddRdpPp..',
      '...pPPddddPPp...',
      '...Pp.pppp.pP...',
      '..P...pPPp...P..',
      '.......PP.......',
      '.......WW.......',
      '................',
    ],
    pal: { W: '#f3e8ff', P: '#c084fc', p: '#7e22ce', d: '#1e1b2e', R: '#a855f7' },
  },
  // ---- Ladino ----
  stealth_strike: {
    rows: [
      '................',
      '...........ee...',
      '..........eEee..',
      '.........eEEw...',
      '........eWWw....',
      '.......eWWw.....',
      '......eWWw......',
      '.....eWWw.......',
      '....ggWw........',
      '...gGGg.........',
      '..ddgg..........',
      '.dDd............',
      '.dd.............',
      '................',
      '................',
      '................',
    ],
    pal: { e: '#059669', E: '#34d399', w: '#94a3b8', W: '#f8fafc', g: '#b45309', G: '#fde047', d: '#1e293b', D: '#475569' },
  },
  smoke_bomb: {
    rows: [
      '................',
      '......ssSSss....',
      '....sSSWWWWSSs..',
      '...sSWWssssWWSs.',
      '..sSSs..bb..sSSs',
      '..sSss.bBBb.ssSs',
      '...ss.bBggBb.ss.',
      '.....bBggggBb...',
      '....bBgGGGGgb...',
      '....bBgggggBb...',
      '....bBBgggBBb...',
      '.....bBBBBBb....',
      '......bbbbb.....',
      '................',
      '................',
      '................',
    ],
    pal: { s: '#475569', S: '#94a3b8', W: '#e2e8f0', b: '#1e293b', B: '#334155', g: '#64748b', G: '#cbd5e1' },
  },
  poison_blades: {
    rows: [
      '................',
      '..........gg....',
      '.........gGGg...',
      '........gGwwg...',
      '.......gGWwwg...',
      '......gGWwwg....',
      '.....gGWwwg..G..',
      '....ddGWwg..gG..',
      '...dDDwwg...gg..',
      '..dd.dd.........',
      '.....g...G......',
      '....gG..gG......',
      '....gg..gg......',
      '................',
      '................',
      '................',
    ],
    pal: { g: '#4d7c0f', G: '#a3e635', w: '#cbd5e1', W: '#f7fee7', d: '#334155', D: '#64748b' },
  },
  invisibility: {
    rows: [
      '................',
      '.....tttttt.....',
      '...ttTTTTTTtt...',
      '..tTT......TTt..',
      '.tT..ttTTtt..Tt.',
      '.tT.tT....Tt.Tt.',
      '.tT.tT.WW.Tt.Tt.',
      '.tT.tT.WW.Tt.Tt.',
      '.tT.tT....Tt.Tt.',
      '.tT..ttTTtt..Tt.',
      '..tTT......TTt..',
      '...ttTTTTTTtt...',
      '.....tttttt.....',
      '................',
      '................',
      '................',
    ],
    pal: { t: '#0f766e', T: '#2dd4bf', W: '#ccfbf1' },
  },
  shadow_step: {
    rows: [
      '................',
      '..........ppPP..',
      '........ppPPWW..',
      '......ppPP..WW..',
      '....ppPP...PP...',
      '..ppPP...ppPP...',
      '.pPP...ppPP.....',
      '.pP..ppPP.......',
      '...ppPP..ppPP...',
      '.ppPP..ppPPWW...',
      '.pP..ppPP..PP...',
      '....pPP..ppPP...',
      '...pp..ppPP.....',
      '.......pp.......',
      '................',
      '................',
    ],
    pal: { p: '#4c1d95', P: '#a78bfa', W: '#f5f3ff' },
  },
  arterial_cut: {
    rows: [
      '................',
      '.............rr.',
      '...........rrRR.',
      '.........rrRRW..',
      '.......rrRRWW...',
      '.....rrRRWW.....',
      '...rrRRWW...r...',
      '..rRRWW....rR...',
      '..rWW.....rRR...',
      '...rr....rR.....',
      '..rR....r.......',
      '.rRR............',
      '..r.............',
      '................',
      '................',
      '................',
    ],
    pal: { r: '#9f1239', R: '#fb7185', W: '#ffe4e6' },
  },
  silent_execution: {
    rows: [
      '................',
      '......rrrr......',
      '....rrRRRRrr....',
      '...rRWW..WWRr...',
      '..rRW......WRr..',
      '..rR..rRRr..Rr..',
      '..rR.rRWWWr.Rr..',
      '..rR.rRWWRr.Rr..',
      '..rR..rRRr..Rr..',
      '...rR..rr..Rr...',
      '....rR.RR.Rr....',
      '.....rrRRrr.....',
      '.......RR.......',
      '.......WW.......',
      '................',
      '................',
    ],
    pal: { r: '#881337', R: '#f43f5e', W: '#fff1f2' },
  },
  // ---- Bruxo ----
  shadow_orb: {
    rows: [
      '................',
      '.....pppppp.....',
      '...ppPPPPPPpp...',
      '..pPPwwwwwwPPp..',
      '.pPPwWWWWWWwPPp.',
      '.pPwWWddddWWwPp.',
      '.pPwWdDDDDdWwPp.',
      '.pPwWdDWWddWwPp.',
      '.pPwWdDDDDdWwPp.',
      '.pPwWWddddWWwPp.',
      '.pPPwWWWWWWwPPp.',
      '..pPPwwwwwwPPp..',
      '...ppPPPPPPpp...',
      '.....pppppp.....',
      '................',
      '................',
    ],
    pal: { p: '#4c1d95', P: '#9333ea', w: '#c084fc', W: '#f3e8ff', d: '#1e1033', D: '#581c87' },
  },
  essence_drain: {
    rows: [
      '................',
      '...rr....pp.....',
      '..rRRr..pPPp....',
      '.rRWWrrpPWWPp...',
      '.rRWWRRPWWWWp...',
      '..rRWWpPPWWp....',
      '...rRppPPPPp....',
      '....ppPPpPp.....',
      '...ppPPp.p......',
      '..pPPp...rr.....',
      '.pPPp...rRRr....',
      '.pp.....rRRr....',
      '.........rr.....',
      '................',
      '................',
      '................',
    ],
    pal: { r: '#be185d', R: '#f472b6', p: '#6b21a8', P: '#c084fc', W: '#fce7f3' },
  },
  singularity: {
    rows: [
      '................',
      '....bbBBBBbb....',
      '..bbBppppppBbb..',
      '.bBpPWWWWWWPpBb.',
      '.bBpWddddddWpBb.',
      '.bBpWdDDDDdWpBb.',
      '.bBpWdDbbDdWpBb.',
      '.bBpWdDbbDdWpBb.',
      '.bBpWdDDDDdWpBb.',
      '.bBpWddddddWpBb.',
      '.bBpPWWWWWWPpBb.',
      '..bbBppppppBbb..',
      '....bbBBBBbb....',
      '................',
      '................',
      '................',
    ],
    pal: { b: '#312e81', B: '#818cf8', p: '#6d28d9', P: '#a78bfa', W: '#eef2ff', d: '#09070d', D: '#4c1d95' },
  },
  abyssal_blast: {
    rows: [
      '................',
      '.......WW.......',
      '..p....PP....p..',
      '...PP.pPPp.PP...',
      '....pPPWWPPp....',
      '...pPWWggWWPp...',
      '..pPWWgWWgWWPp..',
      'WWPPWggWWggWPPWW',
      'PPppWggWWggWppPP',
      '..pPWWgWWgWWPp..',
      '...pPWWggWWPp...',
      '....pPPWWPPp....',
      '...PP.pPPp.PP...',
      '..p....PP....p..',
      '.......WW.......',
      '................',
    ],
    pal: { p: '#86198f', P: '#e879f9', g: '#c084fc', W: '#fdf4ff' },
  },
  ruin_link: {
    rows: [
      '................',
      '..rrr......rrr..',
      '.rRRRr....rRRRr.',
      '.rRWWRppppRWWRr.',
      '.rRWWRPPPPpWWRr.',
      '..rRRrWWWWrRRr..',
      '...rr.PPPP.rr...',
      '......pppp......',
      '......pPPp......',
      '.....pP..Pp.....',
      '....rrr..rrr....',
      '...rRRRrRWRRr...',
      '...rRWW..WWRr...',
      '....rrr..rrr....',
      '................',
      '................',
    ],
    pal: { r: '#9f1239', R: '#fb7185', p: '#7e22ce', P: '#e879f9', W: '#fff1f2' },
  },
  gravity_collapse: {
    rows: [
      '................',
      '..p..........p..',
      '...Pp..WW..pP...',
      '....pP.pp.Pp....',
      '.....pPPPPp.....',
      '..WppPddddPppW..',
      '...ppPdWWdPpp...',
      '...ppPdWWdPpp...',
      '..WppPddddPppW..',
      '.....pPPPPp.....',
      '....pP.pp.Pp....',
      '...Pp..WW..pP...',
      '..p..........p..',
      '................',
      '................',
      '................',
    ],
    pal: { p: '#581c87', P: '#a855f7', d: '#09070d', W: '#f3e8ff' },
  },
  unholy_pact: {
    rows: [
      '................',
      '....rr....rr....',
      '..rrRRr..rRRrr..',
      '.rRRWWRrrRWWWRr.',
      '.rRWpPPWWPPpWRr.',
      '.rRpPPPPPPPPpRr.',
      '..rrPPWWWWPPrr..',
      '...rPPpWWpPPr...',
      '....rPpPPpPr....',
      '.....rpPPpr.....',
      '......rPPr......',
      '.......rr.......',
      '................',
      '................',
      '................',
      '................',
    ],
    pal: { r: '#9d174d', R: '#ec4899', p: '#6b21a8', P: '#d8b4fe', W: '#fdf2f8' },
  },
  void_curse: {
    rows: [
      '................',
      '....pppppppp....',
      '..ppPPPPPPPPpp..',
      '.pPPddddddddPPp.',
      '.pPdPPdWWdPPdPp.',
      '.pPdPPdWWdPPdPp.',
      '.pPddddddddddPp.',
      '.pPdddWWWWdddPp.',
      '..pPddddddddPp..',
      '...pPddPPddPp...',
      '....ppPPPPpp....',
      '.....pPPPPp.....',
      '......pppp......',
      '................',
      '................',
      '................',
    ],
    pal: { p: '#4c1d95', P: '#a855f7', d: '#12081f', W: '#e879f9' },
  },
};

interface PlayerFrameSet {
  idle0: HTMLCanvasElement;
  idle1: HTMLCanvasElement;
  walk0: HTMLCanvasElement;
  walk1: HTMLCanvasElement;
  attack: HTMLCanvasElement;
}

export interface PixelSpriteAtlas {
  player: Record<ClassId, Record<BuildId, PlayerFrameSet>>;
  raider: PlayerFrameSet;
  npc: {
    idle0: HTMLCanvasElement;
    idle1: HTMLCanvasElement;
  };
  tiles: {
    floors: HTMLCanvasElement[];
    grass: HTMLCanvasElement[];
    dirt: HTMLCanvasElement[];
    trail: HTMLCanvasElement[];
    wallFaces: HTMLCanvasElement[];
    wallTop: HTMLCanvasElement;
    pillar: HTMLCanvasElement;
    tree: HTMLCanvasElement;
    crate: HTMLCanvasElement;
    rock: HTMLCanvasElement;
    banner: HTMLCanvasElement;
    torch: HTMLCanvasElement[];
    campfire: HTMLCanvasElement[];
  };
}

let cachedAtlas: PixelSpriteAtlas | null = null;
let cachedSkillIconUrls: Record<SkillId, string> | null = null;
let cachedNpcPortraitUrl: string | null = null;

export function getSpriteAtlas(): PixelSpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  const makeClassSet = (
    painter: (pal: PlayerPalette, pose: 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'attack') => HTMLCanvasElement
  ): Record<BuildId, PlayerFrameSet> => ({
    bastiao: {
      idle0: painter(PLAYER_PALETTES.bastiao, 'idle0'),
      idle1: painter(PLAYER_PALETTES.bastiao, 'idle1'),
      walk0: painter(PLAYER_PALETTES.bastiao, 'walk0'),
      walk1: painter(PLAYER_PALETTES.bastiao, 'walk1'),
      attack: painter(PLAYER_PALETTES.bastiao, 'attack'),
    },
    erudito: {
      idle0: painter(PLAYER_PALETTES.erudito, 'idle0'),
      idle1: painter(PLAYER_PALETTES.erudito, 'idle1'),
      walk0: painter(PLAYER_PALETTES.erudito, 'walk0'),
      walk1: painter(PLAYER_PALETTES.erudito, 'walk1'),
      attack: painter(PLAYER_PALETTES.erudito, 'attack'),
    },
    errante: {
      idle0: painter(PLAYER_PALETTES.errante, 'idle0'),
      idle1: painter(PLAYER_PALETTES.errante, 'idle1'),
      walk0: painter(PLAYER_PALETTES.errante, 'walk0'),
      walk1: painter(PLAYER_PALETTES.errante, 'walk1'),
      attack: painter(PLAYER_PALETTES.errante, 'attack'),
    },
  });

  cachedAtlas = {
    player: {
      guardian: makeClassSet(paintKnightFrame),
      rogue: makeClassSet(paintRogueFrame),
      warlock: makeClassSet(paintWarlockFrame),
    },
    raider: {
      idle0: paintRaiderFrame('idle0'),
      idle1: paintRaiderFrame('idle1'),
      walk0: paintRaiderFrame('walk0'),
      walk1: paintRaiderFrame('walk1'),
      attack: paintRaiderFrame('attack'),
    },
    npc: {
      idle0: paintNpcFrame('idle0'),
      idle1: paintNpcFrame('idle1'),
    },
    tiles: {
      floors: [0, 1, 2, 3, 4].map((v) => makeStoneFloorTile(v)),
      grass: [0, 1, 2, 3].map((v) => makeGrassTile(v)),
      dirt: [0, 1, 2, 3].map((v) => makeDirtTile(v)),
      trail: [0, 1, 2].map((v) => makeTrailTile(v)),
      wallFaces: [0, 1, 2].map((v) => makeBrickWallFace(v)),
      wallTop: makeWallTop(),
      pillar: makePillarSprite(),
      tree: makeTreeSprite(),
      crate: makeCrateSprite(),
      rock: makeRockSprite(),
      banner: makeBannerSprite(),
      torch: [0, 1, 2].map((f) => makeTorchFrame(f)),
      campfire: [0, 1, 2].map((f) => makeCampfireFrame(f)),
    },
  };

  return cachedAtlas;
}

export function getSkillIconUrls(): Record<SkillId, string> {
  if (cachedSkillIconUrls) return cachedSkillIconUrls;
  const out = {} as Record<SkillId, string>;
  (Object.keys(SKILL_ICON_MATRICES) as SkillId[]).forEach((id) => {
    const spec = SKILL_ICON_MATRICES[id];
    out[id] = withOutline(bakeMatrix(spec.rows, spec.pal), '#08060c').toDataURL('image/png');
  });
  cachedSkillIconUrls = out;
  return out;
}

export function getNpcPortraitUrl(): string {
  if (cachedNpcPortraitUrl) return cachedNpcPortraitUrl;
  cachedNpcPortraitUrl = paintNpcPortrait().toDataURL('image/png');
  return cachedNpcPortraitUrl;
}

const cachedPlayerPreviewUrls: Record<string, string> = {};

export function getPlayerPreviewUrl(classId: ClassId = 'guardian', buildId: BuildId = 'bastiao'): string {
  const key = `${classId}:${buildId}`;
  if (!cachedPlayerPreviewUrls[key]) {
    const atlas = getSpriteAtlas();
    cachedPlayerPreviewUrls[key] = atlas.player[classId][buildId].idle0.toDataURL('image/png');
  }
  return cachedPlayerPreviewUrls[key];
}

