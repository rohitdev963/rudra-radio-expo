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

export const MONOGRAM_PALETTES: readonly [string, string][] = [
  ['#2E2220', '#161110'], // espresso
  ['#1E2530', '#10141B'], // midnight slate
  ['#2D1C22', '#170E12'], // oxblood
  ['#1D2925', '#0F1614'], // forest graphite
  ['#242032', '#12101A'], // studio indigo
  ['#2F2619', '#17120C'], // bronze charcoal
  ['#2A1E2B', '#140F16'], // muted plum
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
