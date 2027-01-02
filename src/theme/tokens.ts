import { Easing } from 'react-native';

/**
 * Neutral Hi-Fi charcoal palette (Apple Music / Tidal / Braun inspired).
 * One restrained primary accent (#F5F5F7 warm white) + coral live/heart cue (#FF5A3C).
 */
export const COLORS = {
  obsidian: '#0B0B0D',
  obsidianDeep: '#070709',
  obsidianElevated: '#151518',
  sheetSurface: '#18181C',
  rowPressed: '#1C1C21',
  inputBg: '#18181B',
  miniPlayerBg: '#1B1B1F',

  hairline: 'rgba(255, 255, 255, 0.08)',
  hairlineSoft: 'rgba(255, 255, 255, 0.06)',
  hairlineStrong: 'rgba(255, 255, 255, 0.14)',

  primary: '#F5F5F7',
  primaryDim: 'rgba(245, 245, 247, 0.14)',
  liveCoral: '#FF5A3C',
  liveCoralSoft: 'rgba(255, 90, 60, 0.16)',

  ink: '#F5F5F7',
  inkMuted: '#9A9AA3',
  inkDim: '#6E6E77',
  danger: '#FF6B6B',
  dangerSoft: 'rgba(255, 107, 107, 0.14)',
  backdropScrim: 'rgba(0, 0, 0, 0.68)',

  // Legacy aliases kept solely for clean minimal diffs if referenced elsewhere.
  glassSurface: '#151518',
  glassCard: 'transparent',
  glassCardActive: 'rgba(255, 255, 255, 0.05)',
  glassHairline: 'rgba(255, 255, 255, 0.08)',
  glassHairlineSoft: 'rgba(255, 255, 255, 0.06)',
  glassHairlineBright: 'rgba(245, 245, 247, 0.24)',
  cyanMint: '#F5F5F7',
  cyanMintSoft: 'rgba(245, 245, 247, 0.12)',
  amberLive: '#FF5A3C',
  amberSoft: 'rgba(255, 90, 60, 0.16)',
  skyAccent: '#F5F5F7',
  skySoft: 'rgba(245, 245, 247, 0.10)',
} as const;

export const PLAYER_THEMES = [
  {
    id: 'charcoal',
    label: 'Charcoal',
    accent: '#F5F5F7',
    glowA: 'rgba(245, 245, 247, 0.08)',
    glowB: 'rgba(130, 130, 150, 0.07)',
    nightBg: '#0B0B0D',
    dayBg: '#1D334C',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    accent: '#48F0C8',
    glowA: 'rgba(72, 240, 200, 0.22)',
    glowB: 'rgba(104, 132, 255, 0.18)',
    nightBg: '#090D12',
    dayBg: '#1A3852',
  },
  {
    id: 'sunset',
    label: 'Sunset Vinyl',
    accent: '#FF8A5B',
    glowA: 'rgba(255, 118, 72, 0.24)',
    glowB: 'rgba(196, 62, 138, 0.19)',
    nightBg: '#100A0E',
    dayBg: '#2B3552',
  },
  {
    id: 'starfield',
    label: 'Starfield',
    accent: '#8AB4FF',
    glowA: 'rgba(116, 160, 255, 0.20)',
    glowB: 'rgba(255, 160, 82, 0.12)',
    nightBg: '#07090F',
    dayBg: '#1B3454',
  },
  {
    id: 'synth',
    label: 'Synth Grid',
    accent: '#E274FF',
    glowA: 'rgba(207, 48, 170, 0.22)',
    glowB: 'rgba(64, 47, 181, 0.24)',
    nightBg: '#0C0814',
    dayBg: '#273158',
  },
  {
    id: 'matrix',
    label: 'Matrix',
    accent: '#00E85A',
    glowA: 'rgba(0, 232, 90, 0.16)',
    glowB: 'rgba(0, 128, 52, 0.18)',
    nightBg: '#060A07',
    dayBg: '#0E2417',
  },
] as const;

export function getThemeConfig(id?: string) {
  return PLAYER_THEMES.find((t) => t.id === id) ?? PLAYER_THEMES[0];
}

function parseColorRgba(input: string): [number, number, number, number] {
  const s = input.trim();
  if (s.startsWith('#')) {
    const h = s.slice(1);
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16) || 0;
    const g = parseInt(full.slice(2, 4), 16) || 0;
    const b = parseInt(full.slice(4, 6), 16) || 0;
    return [r, g, b, 1];
  }
  const m = s.match(/rgba?\(([^)]+)\)/i);
  if (!m) return [245, 245, 247, 1];
  const parts = m[1].split(',').map((p) => parseFloat(p.trim()));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts[3] ?? 1];
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v: number): number {
  const c = Math.max(0, Math.min(1, v));
  const out = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(out * 255);
}

/**
 * Lightweight linear-light color blend (inspired by spectral.js perceptual mixing)
 * so ambient gradient midpoints stay luminous instead of turning muddy gray.
 */
export function mixPerceptualRgba(colorA: string, colorB: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const [r1, g1, b1, a1] = parseColorRgba(colorA);
  const [r2, g2, b2, a2] = parseColorRgba(colorB);
  const r = linearToSrgb(srgbToLinear(r1) * (1 - k) + srgbToLinear(r2) * k);
  const g = linearToSrgb(srgbToLinear(g1) * (1 - k) + srgbToLinear(g2) * k);
  const b = linearToSrgb(srgbToLinear(b1) * (1 - k) + srgbToLinear(b2) * k);
  const a = Math.max(0, Math.min(1, a1 * (1 - k) + a2 * k));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

export const MONOGRAM_PALETTES: readonly [string, string][] = [
  ['#2E2220', '#161110'], // espresso
  ['#1E2530', '#10141B'], // midnight slate
  ['#2D1C22', '#170E12'], // oxblood
  ['#1D2925', '#0F1614'], // forest graphite
  ['#242032', '#12101A'], // studio indigo
  ['#2F2619', '#17120C'], // bronze charcoal
  ['#2A1E2B', '#140F16'], // muted plum
  ['#202B2F', '#101619'], // ocean teal
  ['#2D2520', '#17120E'], // warm rust
  ['#26272B', '#131417'], // brushed steel
];

export function paletteForSeed(seed: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % MONOGRAM_PALETTES.length;
  return MONOGRAM_PALETTES[idx];
}

export const FONTS = {
  heading: 'PlusJakartaSans-SemiBold',
  body: 'Outfit-Regular',
  mono: 'JetBrainsMono-Regular',
} as const;

export const MOTION = {
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  easeDrawer: Easing.bezier(0.32, 0.72, 0, 1),
  pressMs: 85,
  toggleMs: 140,
  sheetMs: 280,
  drawerMs: 250,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;
