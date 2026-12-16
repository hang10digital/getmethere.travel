/**
 * GET /api/pick-card?id=<poll id>
 *
 * The link-preview picture for a "Help us pick" poll (1200×630): the question and each option's photo side
 * by side with A / B letters. Drawn on the fly with @vercel/og, cached on Vercel's CDN for ten minutes, never
 * stored. An unknown poll gets a plain getmethere.travel card.
 */
import { ImageResponse } from '@vercel/og';
import { createElement as h, type ReactNode } from 'react';

import { publicPoll } from './_poll';
import { font } from './_profile';

const ACCENT = '#0E9F8B';
const INK = '#0f1a1d';

type Box = Record<string, string | number>;
const div = (style: Box, ...children: ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...children);

function fonts() {
  const list: { name: string; data: ArrayBuffer; weight: 400 | 800; style: 'normal' }[] = [];
  const regular = font('inter-latin-400-normal.woff');
  const bold = font('inter-latin-800-normal.woff');
  if (regular) list.push({ name: 'Inter', data: regular, weight: 400, style: 'normal' });
  if (bold) list.push({ name: 'Inter', data: bold, weight: 800, style: 'normal' });
  return list;
}

const brand = () => div({ fontSize: 26, fontWeight: 800, color: '#ffffff' }, 'getmethere', div({ color: ACCENT }, '.travel'));

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const p = await publicPoll(id).catch(() => null);
  const opts = (p?.options ?? []).slice(0, 4);
  const W = 1200;
  const H = 630;
  const tileW = opts.length ? (W - 48 * 2 - 16 * (opts.length - 1)) / opts.length : 0;
  const body = p
    ? div(
        { width: W, height: H, backgroundColor: INK, flexDirection: 'column', padding: '40px 48px', fontFamily: 'Inter' },
        div({ justifyContent: 'space-between', alignItems: 'center' }, brand(), div({ fontSize: 22, fontWeight: 800, color: ACCENT, letterSpacing: 3 }, 'HELP US PICK')),
        div({ fontSize: 48, fontWeight: 800, color: '#ffffff', marginTop: 18, lineHeight: 1.1 }, p.question.length > 60 ? `${p.question.slice(0, 59)}…` : p.question),
        div(
          { flexDirection: 'row', gap: 16, marginTop: 26, flex: 1 },
          ...opts.map((o, k) =>
            div(
              { width: tileW, position: 'relative', borderRadius: 22, overflow: 'hidden', backgroundColor: '#22363b' },
              o.photo?.startsWith('https://') ? h('img', { src: o.photo, width: tileW, height: 380, style: { objectFit: 'cover', position: 'absolute', top: 0, left: 0, width: tileW, height: '100%' } }) : null,
              div({ position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, backgroundImage: `linear-gradient(to bottom, rgba(15,26,29,0), rgba(15,26,29,0.92))` }),
              div(
                { position: 'absolute', top: 16, left: 16, width: 54, height: 54, borderRadius: 27, backgroundColor: ACCENT, color: '#fff', fontSize: 30, fontWeight: 800, alignItems: 'center', justifyContent: 'center' },
                String.fromCharCode(65 + k),
              ),
              div({ position: 'absolute', left: 22, right: 22, bottom: 20, fontSize: opts.length > 2 ? 26 : 34, fontWeight: 800, color: '#fff', lineHeight: 1.15 }, o.title.length > 48 ? `${o.title.slice(0, 47)}…` : o.title),
            ),
          ),
        ),
      )
    : div(
        { width: W, height: H, backgroundColor: INK, alignItems: 'center', justifyContent: 'center', flexDirection: 'column', fontFamily: 'Inter' },
        div({ fontSize: 64, fontWeight: 800, color: '#ffffff' }, 'getmethere', div({ color: ACCENT }, '.travel')),
        div({ fontSize: 30, color: '#b9c8c4', marginTop: 16 }, 'Plan trips with friends, free'),
      );
  const fontList = fonts();
  return new ImageResponse(body, {
    width: W,
    height: H,
    ...(fontList.length ? { fonts: fontList } : {}),
    headers: { 'cache-control': `public, s-maxage=${p ? 600 : 120}, stale-while-revalidate=3600` },
  });
}
