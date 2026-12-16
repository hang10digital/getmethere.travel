import { Platform } from 'react-native';

import { Accent } from '@/constants/theme';

/**
 * Looks for the social cards and the route video. Same layout and words in each; colours, type and photo
 * corners change. Every style keeps the getmethere.travel tag. Fonts are ones every phone and computer
 * already has, since the cards are drawn on the device.
 */

export type CardStyleId = 'classic' | 'bold' | 'soft' | 'film';

export type CardStyle = {
  id: CardStyleId;
  label: string;
  /** One line under the picker. */
  hint: string;
  /** Page colour, and the colour photos fade into so words read on them. */
  bg: string;
  /** Main words. */
  ink: string;
  /** Dates, small lines. */
  sub: string;
  accent: string;
  /** Words on the accent colour (letters in circles, the link pill). */
  onAccent: string;
  /** Empty photo boxes, name labels on the map. */
  panel: string;
  font: string;
  /** Title weight, and whether titles are in capitals. */
  titleWeight: number;
  upper: boolean;
  /** Corner rounding, 0 square to 1 the classic look. */
  round: number;
  /** A paper border around photos (Film). */
  frame?: string;
  /** How far photos fade into the page behind the words (0 to 1). */
  fade: number;
  /** Map colours for the route: tile tint (multiplied), wash over it, and the outline fallback. */
  map: { tint: string; wash: string; sea: string; land: string; mine: string; border: string };
};

const SANS = `-apple-system, 'Segoe UI', Inter, Helvetica, Arial, sans-serif`;
const SERIF = `Georgia, 'Times New Roman', 'Iowan Old Style', serif`;
const MONO = `'Courier New', Courier, 'SF Mono', Menlo, monospace`;

export const CARD_STYLES: Record<CardStyleId, CardStyle> = {
  classic: {
    id: 'classic',
    label: 'Classic',
    hint: 'Dark and clean, in our teal.',
    bg: '#0f1a1d',
    ink: '#ffffff',
    sub: '#b9c8c4',
    accent: Accent,
    onAccent: '#ffffff',
    panel: '#22363b',
    font: SANS,
    titleWeight: 800,
    upper: false,
    round: 1,
    fade: 0.92,
    map: { tint: '#3f6a70', wash: 'rgba(15,26,29,0.35)', sea: '#132629', land: '#223b3d', mine: '#2f5a55', border: '#0f1a1d' },
  },
  bold: {
    id: 'bold',
    label: 'Bold',
    hint: 'Black, yellow and loud. Big capitals.',
    bg: '#0a0a0a',
    ink: '#ffffff',
    sub: '#c9c9c9',
    accent: '#FFD60A',
    onAccent: '#0a0a0a',
    panel: '#1f1f1f',
    font: `'Arial Black', 'Helvetica Neue', Impact, ${SANS}`,
    titleWeight: 900,
    upper: true,
    round: 0,
    fade: 0.95,
    map: { tint: '#5a5a5a', wash: 'rgba(10,10,10,0.45)', sea: '#111111', land: '#262626', mine: '#3d3a1c', border: '#0a0a0a' },
  },
  soft: {
    id: 'soft',
    label: 'Soft',
    hint: 'Warm cream, blush and a serif. Gentle.',
    bg: '#FBF4EC',
    ink: '#3B2F2A',
    sub: '#8C786B',
    accent: '#D9735B',
    onAccent: '#ffffff',
    panel: '#EFE2D6',
    font: SERIF,
    titleWeight: 700,
    upper: false,
    round: 1.6,
    fade: 0.96,
    map: { tint: '#f4e3d3', wash: 'rgba(251,244,236,0.35)', sea: '#F3E7DA', land: '#E6D3C2', mine: '#E9B9A6', border: '#FBF4EC' },
  },
  film: {
    id: 'film',
    label: 'Film',
    hint: 'Paper, typewriter and photo borders. Retro.',
    bg: '#F1ECE2',
    ink: '#1E1C1A',
    sub: '#6E675E',
    accent: '#B8432F',
    onAccent: '#ffffff',
    panel: '#E2DBCD',
    font: MONO,
    titleWeight: 700,
    upper: false,
    round: 0,
    frame: '#FFFDF8',
    fade: 0.97,
    map: { tint: '#e9dfcd', wash: 'rgba(241,236,226,0.3)', sea: '#E9E2D4', land: '#D6CBB8', mine: '#D9A99A', border: '#F1ECE2' },
  },
};

export const CARD_STYLE_LIST = Object.values(CARD_STYLES);

/** "#0f1a1d" + 0.5 → "rgba(15,26,29,0.5)". */
export function rgba(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Light page (Soft, Film): pins and lines get dark outlines instead of white. */
export const isLight = (s: CardStyle) => {
  const n = parseInt(s.bg.replace('#', ''), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
};

const KEY = 'getmethere-card-style';
/** The style someone picked last time, on this device. */
export function savedCardStyle(): CardStyleId {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return 'classic';
  try {
    const v = localStorage.getItem(KEY) as CardStyleId | null;
    return v && v in CARD_STYLES ? v : 'classic';
  } catch {
    return 'classic';
  }
}
export function saveCardStyle(id: CardStyleId) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // ignore
  }
}

/**
 * Words over a full photo (cover, "We're going", countdown, the numbers slide, the video's opening). On a light
 * style a cream wash over a dark photo goes muddy and the words get lost, so these keep the style's type and
 * accent but fade the photo into the style's dark ink with white words.
 */
export function photoStyle(s: CardStyle): CardStyle {
  if (!isLight(s)) return s;
  return { ...s, bg: s.ink, ink: '#ffffff', sub: 'rgba(255,255,255,0.82)', panel: rgba(s.ink, 0.8) };
}
