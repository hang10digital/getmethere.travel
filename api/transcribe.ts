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
 */
import { signedInUser } from './_ai';
import { allowUse } from './_usage';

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

  const allowed = await allowUse(user, 'voice', 'voice');
  const use = { via: allowed.via, freeLeft: allowed.freeLeft, creditsLeft: allowed.creditsLeft };
  if (!allowed.ok) return json({ error: 'allowance-used', use }, 402);

  const form = new FormData();
  form.append('file', new Blob([audio], { type }), `clip.${ext}`);
  form.append('model', p.model);
  form.append('prompt', PROMPT);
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
    return json({ text: (body.text ?? '').trim(), use });
  } catch (e) {
    console.error('transcribe error', (e as Error).message);
    return json({ error: 'failed' }, 502);
  }
}
