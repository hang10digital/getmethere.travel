/// <reference types="node" />
/**
 * GET  /api/transcribe          → { ready }  whether a speech model is set up (the mic picks its mode from this)
 * POST /api/transcribe          body: the recorded clip (audio/webm, audio/mp4, audio/ogg…), signed in
 *                               → { text, use }
 *
 * Voice questions in every AI box (the shared mic, src/components/mic-button.tsx). Like Claude's and ChatGPT's
 * apps, the browser records the whole clip and a speech model writes it out in one go, which is far more
 * accurate than the browser's own live dictation (weak on iPhone Safari, missing in Firefox).
 *
 * Paid per minute of audio, so each clip counts against the plan's free voice clips this month, then costs
 * Travel credits (allowUse, MONTHLY_ALLOWANCE.voice / USE_CREDITS.voice in src/lib/plans.ts). With neither
 * left it answers 402 'allowance-used' and the mic switches to the browser's free dictation. Clips are capped
 * at 2 minutes / 4 MB and are never stored.
 *
 * Vercel env, either one:
 *   OPENAI_API_KEY  → OpenAI gpt-4o-mini-transcribe (about $0.003 a minute). TRANSCRIBE_MODEL can override.
 *   GROQ_API_KEY    → Groq whisper-large-v3-turbo (about $0.0006 a minute).
 * With neither, GET says ready: false and the mic keeps using browser dictation. No SQL (usage_allow from
 * usage-allowance.sql).
 *
 * Live words while you talk: the mic also sends short pieces of the clip as it records, so the words show up in the box, then sends the whole clip when you stop, which replaces them. Only one
 * clip is counted: the first call of a recording is charged and answers with a `pass` (signed, for this
 * user, a few minutes); later pieces and the final clip send it back in x-voice-pass and aren't charged
 * again, up to one recording's worth (60 calls / 12 MB per pass, voice-pass-caps.sql), after which the next call is
 * charged as a new recording. x-context (URI-encoded) carries the words so far, so each piece is written out in line with them.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

import { rpc, serviceMe, signedInUser } from './_ai';
import { allowUse, deniedError } from './_usage';

const MAX_BYTES = 4 * 1024 * 1024;

type Provider = { url: string; key: string; model: string };

function provider(): Provider | null {
  if (process.env.OPENAI_API_KEY)
    return { url: 'https://api.openai.com/v1/audio/transcriptions', key: process.env.OPENAI_API_KEY, model: process.env.TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe' };
  if (process.env.GROQ_API_KEY)
    return { url: 'https://api.groq.com/openai/v1/audio/transcriptions', key: process.env.GROQ_API_KEY, model: process.env.TRANSCRIBE_MODEL || 'whisper-large-v3-turbo' };
  return null;
}

/** Hints so travel words come out right ("LAX", "Hyatt", "Lisbon", not "lacks", "hi at", "list bun"). */
const PROMPT =
  'A traveller asking a travel planning app a question or describing a trip. Expect city, country, neighbourhood, hotel, airline and airport names and codes (LAX, JFK, SFO), e.g. Lisbon, Kyoto, Santorini, Hyatt, Marriott, Delta, United, Alaska Airlines. Write it as they said it, with normal punctuation.';

/** How long one recording's pass lasts: the longest clip plus time to write it out. */
const PASS_MS = 4 * 60_000;

const passKey = () => process.env.VOICE_PASS_SECRET || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || '';
const sign = (data: string) => createHmac('sha256', passKey()).update(`voice-pass:${data}`).digest('base64url');

/** A pass for one recording: the user and when it runs out, signed so it can't be made up or moved. */
function makePass(userId: string): string {
  const exp = Date.now() + PASS_MS;
  return `${exp}.${sign(`${userId}.${exp}`)}`;
}

function passOk(pass: string, userId: string): boolean {
  const [exp, mac] = pass.split('.');
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now() || Number(exp) > Date.now() + PASS_MS) return false;
  const want = Buffer.from(sign(`${userId}.${exp}`));
  const got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got);
}

/**
 * Counts a call against its pass and says whether the pass still has room (60 calls, 12 MB: a 2-minute
 * recording is about 40 live pieces and the final clip). Before voice-pass-caps.sql has run, always yes.
 */
async function passRoom(userId: string, pass: string, bytes: number): Promise<boolean> {
  const sv = serviceMe();
  if (!sv) return true;
  const ok = await rpc<boolean>(sv, 'voice_pass_use', { p_user: userId, p_pass: pass, p_bytes: bytes });
  return ok !== false;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const EXT: [RegExp, string][] = [
  [/webm/, 'webm'],
  [/mp4|m4a|aac/, 'm4a'],
  [/ogg|opus/, 'ogg'],
  [/mpeg|mp3/, 'mp3'],
  [/wav/, 'wav'],
];

export async function GET(): Promise<Response> {
  return json({ ready: !!provider() });
}

export async function POST(request: Request): Promise<Response> {
  const p = provider();
  if (!p) return json({ error: 'not-configured' }, 503);
  const user = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user) return json({ error: 'sign-in' }, 401);

  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const ext = EXT.find(([re]) => re.test(type))?.[1];
  if (!type.startsWith('audio/') || !ext) return json({ error: 'bad-audio' }, 415);
  const audio = await request.arrayBuffer();
  if (audio.byteLength < 1000) return json({ text: '' });
  if (audio.byteLength > MAX_BYTES) return json({ error: 'too-long' }, 413);

  // One charge per recording: the first call pays and gets a pass, the rest of that recording rides on it.
  const held = request.headers.get('x-voice-pass') ?? '';
  let pass = held;
  let use: { via: string; freeLeft?: number; creditsLeft?: number } | undefined;
  // A pass covers one recording's worth of calls and audio (voice-pass-caps.sql); past that it's a new charge.
  if (!held || !passOk(held, user.id) || !(await passRoom(user.id, held, audio.byteLength))) {
    const allowed = await allowUse(user, 'voice', 'voice');
    use = { via: allowed.via, freeLeft: allowed.freeLeft, creditsLeft: allowed.creditsLeft };
    if (!allowed.ok) return json({ error: deniedError(allowed), use }, 402);
    pass = makePass(user.id);
    await passRoom(user.id, pass, audio.byteLength);
  }

  // The words said so far (live pieces), so names and sentences carry on across pieces.
  let context = '';
  try {
    context = decodeURIComponent(request.headers.get('x-context') ?? '').replace(/[\r\n]+/g, ' ').slice(-300);
  } catch {
    context = '';
  }
  const form = new FormData();
  form.append('file', new Blob([audio], { type }), `clip.${ext}`);
  form.append('model', p.model);
  form.append('prompt', context ? `${PROMPT} Said so far: ${context}` : PROMPT);
  form.append('response_format', 'json');
  const lang = (request.headers.get('x-language') ?? '').slice(0, 2).toLowerCase();
  if (/^[a-z]{2}$/.test(lang)) form.append('language', lang);
  try {
    const res = await fetch(p.url, { method: 'POST', headers: { authorization: `Bearer ${p.key}` }, body: form, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) {
      console.error('transcribe failed', res.status, (await res.text().catch(() => '')).slice(0, 300));
      return json({ error: 'failed' }, 502);
    }
    const body = (await res.json()) as { text?: string };
    return json({ text: (body.text ?? '').trim(), use, pass });
  } catch (e) {
    console.error('transcribe error', (e as Error).message);
    return json({ error: 'failed' }, 502);
  }
}
