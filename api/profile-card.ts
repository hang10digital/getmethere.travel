/**
 * GET /api/profile-card?u=<handle or id>[&format=story]
 *
 * The picture a shared profile link shows on Instagram, iMessage, WhatsApp, X, Facebook… (1200×630), or
 * with format=story a tall 1080×1920 image to post as an Instagram story. Built from the traveller's photo,
 * trip covers and numbers. Only profiles set to Public get their own card; anyone else (or an unknown
 * handle) gets the site's card, so nothing private leaks into a preview. Cached on Vercel's CDN for an hour.
 */
import { ImageResponse } from '@vercel/og';
import { createElement as h, type ReactNode } from 'react';

import { avatarImage, font, gradientFor, publicProfile, type PublicProfile } from './_profile';

const ACCENT = '#0E9F8B';
const INK = '#0f1a1d';

type Box = Record<string, string | number>;
const div = (style: Box, ...children: ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...children);
const img = (src: string, style: Box) => h('img', { src, style: { objectFit: 'cover', ...style } });

function fonts() {
  const list: { name: string; data: ArrayBuffer; weight: 400 | 800; style: 'normal' }[] = [];
  const regular = font('inter-latin-400-normal.woff');
  const bold = font('inter-latin-800-normal.woff');
  if (regular) list.push({ name: 'Inter', data: regular, weight: 400, style: 'normal' });
  if (bold) list.push({ name: 'Inter', data: bold, weight: 800, style: 'normal' });
  return list;
}

/** Up to three trip photos: one big, two small beside or under it. */
function mosaic(p: PublicProfile, width: number, height: number, vertical: boolean) {
  const covers = [...p.trips].filter((t) => t.cover_url?.startsWith('https://')).sort((a, b) => b.like_count - a.like_count);
  const [g1, g2] = gradientFor(p.id);
  if (!covers.length) return div({ width, height, backgroundImage: `linear-gradient(135deg, ${g1}, ${g2})` });
  const gap = 8;
  if (covers.length < 3) return img(covers[0].cover_url!, { width, height });
  const big = vertical ? { width, height: Math.round(height * 0.62) } : { width, height: Math.round(height * 0.6) };
  const smallH = height - big.height - gap;
  const smallW = (width - gap) / 2;
  return div(
    { flexDirection: 'column', width, height, gap },
    img(covers[0].cover_url!, big),
    div({ flexDirection: 'row', gap }, img(covers[1].cover_url!, { width: smallW, height: smallH }), img(covers[2].cover_url!, { width: smallW, height: smallH })),
  );
}

function stat(n: number, label: string, size: number) {
  return div(
    { flexDirection: 'column' },
    div({ fontSize: size, fontWeight: 800, color: '#ffffff', lineHeight: 1 }, String(n)),
    div({ fontSize: Math.round(size * 0.36), color: '#9fb3ae', marginTop: 10, textTransform: 'uppercase', letterSpacing: 2 }, label),
  );
}

function avatar(p: PublicProfile, size: number) {
  const src = avatarImage(p.avatar_url, p.id);
  const [g1, g2] = gradientFor(p.id);
  const ring = { width: size, height: size, borderRadius: size, border: `6px solid ${INK}` };
  if (src) return img(src, ring);
  const initials = p.name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return div(
    { ...ring, alignItems: 'center', justifyContent: 'center', backgroundImage: `linear-gradient(135deg, ${g1}, ${g2})`, color: '#fff', fontSize: size * 0.38, fontWeight: 800 },
    initials,
  );
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const tagline = (p: PublicProfile) => [p.username ? `@${p.username}` : '', p.home_city ? `${p.home_city}` : ''].filter(Boolean).join('  ·  ');

function card(p: PublicProfile) {
  const countries = p.countries_visited?.length ?? 0;
  return div(
    { width: 1200, height: 630, backgroundColor: INK, fontFamily: 'Inter' },
    div(
      { flexDirection: 'column', width: 700, padding: '56px 56px 48px', justifyContent: 'space-between' },
      div({ fontSize: 26, fontWeight: 800, color: '#ffffff' }, 'getmethere', div({ color: ACCENT }, '.travel')),
      div(
        { flexDirection: 'column' },
        avatar(p, 128),
        div({ fontSize: 60, fontWeight: 800, color: '#ffffff', marginTop: 20, lineHeight: 1.1 }, p.name),
        div({ fontSize: 26, color: '#b9c8c4', marginTop: 10 }, tagline(p) || 'Traveller'),
      ),
      div(
        { flexDirection: 'row', gap: 56 },
        stat(countries, plural(countries, 'Country', 'Countries'), 60),
        stat(p.trips.length, plural(p.trips.length, 'Trip', 'Trips'), 60),
        stat(p.followers, plural(p.followers, 'Follower', 'Followers'), 60),
      ),
    ),
    mosaic(p, 500, 630, false),
  );
}

function story(p: PublicProfile, host: string) {
  const countries = p.countries_visited?.length ?? 0;
  const bio = (p.bio ?? '').slice(0, 140);
  return div(
    { width: 1080, height: 1920, backgroundColor: INK, flexDirection: 'column', fontFamily: 'Inter' },
    mosaic(p, 1080, 960, true),
    div(
      { flexDirection: 'column', alignItems: 'center', marginTop: -130, padding: '0 80px', flexGrow: 1 },
      avatar(p, 260),
      div({ fontSize: 84, fontWeight: 800, color: '#ffffff', marginTop: 28, textAlign: 'center', lineHeight: 1.1 }, p.name),
      div({ fontSize: 36, color: '#b9c8c4', marginTop: 14 }, tagline(p) || 'Traveller'),
      bio ? div({ fontSize: 34, color: '#e4ecea', marginTop: 28, textAlign: 'center', lineHeight: 1.4, maxWidth: 900 }, bio) : null,
      div(
        { flexDirection: 'row', gap: 90, marginTop: 56 },
        stat(countries, plural(countries, 'Country', 'Countries'), 88),
        stat(p.trips.length, plural(p.trips.length, 'Trip', 'Trips'), 88),
        stat(p.followers, plural(p.followers, 'Follower', 'Followers'), 88),
      ),
    ),
    div(
      { justifyContent: 'center', paddingBottom: 110 },
      div(
        { backgroundColor: ACCENT, color: '#ffffff', fontSize: 38, fontWeight: 800, padding: '22px 44px', borderRadius: 999 },
        p.username ? `${host}/u/${p.username}` : host,
      ),
    ),
  );
}

/** The site's own card, for anything that isn't a Public profile. */
function siteCard(tall: boolean) {
  const [w, hgt] = tall ? [1080, 1920] : [1200, 630];
  return div(
    { width: w, height: hgt, flexDirection: 'column', justifyContent: 'center', padding: 80, backgroundImage: `linear-gradient(135deg, ${ACCENT}, #0B5D73)`, fontFamily: 'Inter' },
    div({ fontSize: tall ? 96 : 84, fontWeight: 800, color: '#ffffff' }, 'getmethere.travel'),
    div({ fontSize: tall ? 48 : 40, color: '#e6f5f2', marginTop: 24, maxWidth: 900, lineHeight: 1.3 }, 'Plan trips together. Share where you’ve been.'),
  );
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const tall = params.get('format') === 'story';
  const host = new URL(request.url).host.replace(/^www\./, '');
  const p = await publicProfile(params.get('u') ?? '').catch(() => null);
  const size = tall ? { width: 1080, height: 1920 } : { width: 1200, height: 630 };
  const fontList = fonts();
  const res = new ImageResponse(p ? (tall ? story(p, host) : card(p)) : siteCard(tall), {
    ...size,
    ...(fontList.length ? { fonts: fontList } : {}),
    headers: {
      'cache-control': `public, s-maxage=${p ? 3600 : 600}, stale-while-revalidate=86400`,
      ...(tall && p ? { 'content-disposition': `inline; filename="${p.username ?? 'getmethere'}-story.png"` } : {}),
    },
  });
  return res;
}
