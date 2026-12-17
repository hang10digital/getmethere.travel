import { Platform } from 'react-native';

import { Accent } from '@/constants/theme';

/**
 * Looks for the social cards, the route video and the photo reel. Each look (but Classic) has its own layouts
 * in lib/card-looks.ts and lib/looks/; these are its colours and type. Every look keeps the getmethere.travel
 * tag. Fonts are ones every phone and computer already has, since the cards are drawn on the device.
 */

export type CardStyleId = 'classic' | 'bold' | 'soft' | 'film' | 'pass' | 'postcard' | 'stamps' | 'poster' | 'minimal' | 'magazine' | 'flap';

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
  /** Draw the route on plain outlines, never the street map (Minimal). */
  plainMap?: boolean;
  /** A second font for small details (codes, notes, captions), where a look mixes two. */
  font2?: string;
};

const SANS = `-apple-system, 'Segoe UI', Inter, Helvetica, Arial, sans-serif`;
const SERIF = `Georgia, 'Times New Roman', 'Iowan Old Style', serif`;
const MONO = `'Courier New', Courier, 'SF Mono', Menlo, monospace`;
const HAND = `'Bradley Hand', 'Segoe Print', 'Marker Felt', 'Chalkboard SE', 'Comic Neue', cursive`;
const DIDONE = `Didot, 'Bodoni 72', 'Bodoni MT', 'Playfair Display', Georgia, serif`;
const GEO = `Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', 'DejaVu Sans', sans-serif`;
const NARROW = `'Arial Narrow', 'Helvetica Neue', 'Liberation Sans Narrow', Arial, sans-serif`;
const BOARD = `'Helvetica Neue', Helvetica, Arial, sans-serif`;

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
  pass: {
    id: 'pass',
    label: 'Boarding pass',
    hint: 'The trip as a ticket: route codes, gate, barcode and a tear-off stub.',
    bg: '#DCE5EE',
    ink: '#0B1F3A',
    sub: '#5B6B80',
    accent: '#D7263D',
    onAccent: '#ffffff',
    panel: '#C5D2DF',
    font: SANS,
    font2: MONO,
    titleWeight: 800,
    upper: true,
    round: 0.6,
    frame: '#FFFFFF',
    fade: 0.95,
    map: { tint: '#c9d6e3', wash: 'rgba(220,229,238,0.35)', sea: '#D3DEE9', land: '#BFCDDB', mine: '#E7B4BB', border: '#DCE5EE' },
  },
  postcard: {
    id: 'postcard',
    label: 'Postcard',
    hint: 'A postcard home: stamp, postmark with your dates and a handwritten note.',
    bg: '#EFE6D6',
    ink: '#2B2A28',
    sub: '#6F675C',
    accent: '#1F5FA8',
    onAccent: '#ffffff',
    panel: '#E2D6C1',
    font: SERIF,
    font2: HAND,
    titleWeight: 700,
    upper: false,
    round: 0.3,
    frame: '#FBF7EF',
    fade: 0.96,
    map: { tint: '#eadfcb', wash: 'rgba(239,230,214,0.3)', sea: '#E7DDCB', land: '#D6C8B0', mine: '#B9CDE3', border: '#EFE6D6' },
  },
  stamps: {
    id: 'stamps',
    label: 'Passport',
    hint: 'Every city an inked stamp on a passport page.',
    bg: '#E9E4D2',
    ink: '#2A3345',
    sub: '#6C6F73',
    accent: '#7A1F3D',
    onAccent: '#F4E9C9',
    panel: '#DAD3BC',
    font: NARROW,
    font2: MONO,
    titleWeight: 800,
    upper: true,
    round: 0.4,
    frame: '#F6F2E4',
    fade: 0.96,
    map: { tint: '#e6dfca', wash: 'rgba(233,228,210,0.3)', sea: '#E2DCC6', land: '#D1C8AD', mine: '#D7AEB9', border: '#E9E4D2' },
  },
  poster: {
    id: 'poster',
    label: 'Retro poster',
    hint: 'A 1950s travel poster: flat colour blocks and big city type.',
    bg: '#F2E2C2',
    ink: '#1D3557',
    sub: '#5C5A52',
    accent: '#E07A3F',
    onAccent: '#F2E2C2',
    panel: '#E7CF9F',
    font: GEO,
    titleWeight: 800,
    upper: true,
    round: 0,
    fade: 0.95,
    map: { tint: '#efdcb4', wash: 'rgba(242,226,194,0.3)', sea: '#9CC5C3', land: '#EBD29E', mine: '#E9A27A', border: '#F2E2C2' },
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal map',
    hint: 'Just your route on a plain page, with tiny labels. Clean and modern.',
    bg: '#F7F7F4',
    ink: '#141414',
    sub: '#8A8A85',
    accent: '#FF4F00',
    onAccent: '#ffffff',
    panel: '#EAEAE5',
    font: SANS,
    titleWeight: 600,
    upper: false,
    round: 0.5,
    fade: 0.97,
    map: { tint: '#f0f0ec', wash: 'rgba(247,247,244,0.5)', sea: '#F7F7F4', land: '#EDEDE8', mine: '#E4E4DE', border: '#F7F7F4' },
    plainMap: true,
  },
  magazine: {
    id: 'magazine',
    label: 'Magazine',
    hint: 'A magazine cover: masthead, your trip as the cover story, a line for each stop.',
    bg: '#111111',
    ink: '#ffffff',
    sub: '#d8d8d8',
    accent: '#E10600',
    onAccent: '#ffffff',
    panel: '#2a2a2a',
    font: DIDONE,
    font2: SANS,
    titleWeight: 700,
    upper: false,
    round: 0,
    fade: 0.9,
    map: { tint: '#5c5c5c', wash: 'rgba(17,17,17,0.4)', sea: '#161616', land: '#2a2a2a', mine: '#4a1d1b', border: '#111111' },
  },
  flap: {
    id: 'flap',
    label: 'Departures',
    hint: 'Cities and times on a split-flap departures board.',
    bg: '#0E0F11',
    ink: '#F4F2EA',
    sub: '#9B9A94',
    accent: '#FFC629',
    onAccent: '#0E0F11',
    panel: '#1E2024',
    font: BOARD,
    font2: BOARD,
    titleWeight: 800,
    upper: true,
    round: 0.3,
    fade: 0.94,
    map: { tint: '#4b4d52', wash: 'rgba(14,15,17,0.5)', sea: '#121316', land: '#24262b', mine: '#4d4120', border: '#0E0F11' },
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
