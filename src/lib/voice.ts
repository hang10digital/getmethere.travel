import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { supabase } from './supabase';

/**
 * Voice questions the way Claude's and ChatGPT's apps do it: tap the mic, talk for as long as you like
 * (pauses are fine), tap again, and a speech model writes the whole clip out in a second or so
 * (api/transcribe.ts). Much more accurate than the browser's live dictation (src/lib/dictation.ts), works in
 * every modern browser (Firefox and iPhone Safari included) and knows travel names.
 *
 * Signed in only. Each clip counts against the plan's free voice clips this month, then Travel credits
 * (MONTHLY_ALLOWANCE.voice in plans.ts). When neither is left, or no speech service is set up, the shared mic
 * (components/mic-button.tsx) uses browser dictation instead. Clips are never stored.
 *
 * Live words: while you talk, a second recorder cuts the audio into short pieces (PIECE_MS) and each one with
 * sound in it is written out and shown in the box straight away, like Claude's app. When you stop, the whole
 * clip is written out in one go and replaces them (more accurate across the cuts). Only one clip is counted:
 * the server hands back a pass after the first call (api/transcribe.ts). If pieces can't be made or sent, it
 * just waits for the whole clip as before.
 */

/** Longest clip: two minutes, then it stops by itself and is written out. */
export const MAX_CLIP_MS = 120_000;
/** Taps shorter than this are taken as a mistake and nothing is sent. */
const MIN_CLIP_MS = 500;
/** Length of each live piece. Short enough that words show up while you talk, long enough to hold whole words. */
const PIECE_MS = 3_000;
/** A piece quieter than this all the way through is silence: not sent (saves money, and speech models
 * make up words like "Thank you." for silence). On the 0–1 meter scale. */
const PIECE_SILENT = 0.06;
/** Wall clock for clip lengths (outside the hook, so React's purity check leaves it alone). */
const clock = () => Date.now();

/** Formats the browser can record, best first (Chrome/Firefox: WebM or Ogg Opus; Safari: MP4/AAC). */
const MIMES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];

export function recordingSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return MIMES.find((m) => MediaRecorder.isTypeSupported(m));
}

let ready: Promise<boolean> | null = null;
/** Set once a clip comes back "allowance used", or the speech service keeps failing (e.g. its spend limit is
 * reached): browser dictation for the rest of this visit. */
let usedUp = false;
let failures = 0;

/** Whether the speech model is set up on the server (asked once a visit). */
function serverReady(): Promise<boolean> {
  ready ??= fetch('/api/transcribe')
    .then((r) => (r.ok ? r.json() : { ready: false }))
    .then((b: { ready?: boolean }) => !!b.ready)
    .catch(() => false);
  return ready;
}

/** True when this visitor's mic should record and send clips (signed in, server ready, browser can record). */
export async function voiceAvailable(): Promise<boolean> {
  if (usedUp || !recordingSupported() || !supabase) return false;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  return serverReady();
}

export type VoiceState = 'idle' | 'recording' | 'transcribing';

/**
 * How loud the voice is right now (0–1), about 12 times a second. A tiny store rather than React state, so
 * only the sound bar redraws, not the whole question box around it.
 */
export type VoiceMeter = { get: () => number; subscribe: (fn: (level: number) => void) => () => void };

function makeMeter(): VoiceMeter & { set: (v: number) => void } {
  let value = 0;
  const fns = new Set<(v: number) => void>();
  return {
    get: () => value,
    set: (v) => {
      value = v;
      fns.forEach((fn) => fn(v));
    },
    subscribe: (fn) => {
      fns.add(fn);
      return () => fns.delete(fn);
    },
  };
}

/**
 * `onText(text)` gets what was in the box before plus the written-out clip. `onUsedUp()` runs when the
 * month's clips and credits are gone, so the mic can switch to browser dictation.
 */
export function useVoice(onText: (text: string) => void, onUsedUp: () => void) {
  const [state, setState] = useState<VoiceState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [meter] = useState(makeMeter);
  const live = useRef<{
    rec: MediaRecorder;
    stream: MediaStream;
    ctx: AudioContext | null;
    raf: number;
    timer: ReturnType<typeof setTimeout>;
    started: number;
    cancelled: boolean;
    /** Live pieces: the recorder for the piece now, its loudest moment, the cut timer. */
    piece: MediaRecorder | null;
    piecePeak: number;
    cutter: ReturnType<typeof setInterval> | null;
  } | null>(null);
  /** This recording's live words: the pieces written out so far, in order, and the calls still going. */
  const take = useRef<{ id: number; said: string[]; queue: Promise<void>; pass: string; on: boolean }>({ id: 0, said: [], queue: Promise.resolve(), pass: '', on: false });
  const latest = useRef({ onText, onUsedUp });
  useEffect(() => {
    latest.current = { onText, onUsedUp };
  });
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
      if (live.current) {
        live.current.cancelled = true;
        try {
          live.current.rec.stop();
        } catch {
          // Already stopped.
        }
      }
    },
    [],
  );

  const release = () => {
    const l = live.current;
    if (!l) return;
    cancelAnimationFrame(l.raf);
    clearTimeout(l.timer);
    if (l.cutter) clearInterval(l.cutter);
    if (l.piece && l.piece.state !== 'inactive') {
      l.piece.ondataavailable = null;
      l.piece.onstop = null;
      try {
        l.piece.stop();
      } catch {
        // Already stopped.
      }
    }
    l.stream.getTracks().forEach((t) => t.stop());
    l.ctx?.close().catch(() => undefined);
    live.current = null;
    meter.set(0);
  };

  /** One call to the speech model. Pass `preview` for a live piece. */
  const post = async (clip: Blob, preview: boolean) => {
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    const t = take.current;
    const context = preview ? t.said.join(' ').slice(-300) : '';
    return fetch('/api/transcribe', {
      method: 'POST',
      headers: {
        'content-type': clip.type.split(';')[0] || 'audio/webm',
        'x-language': typeof navigator !== 'undefined' ? navigator.language || '' : '',
        ...(t.pass ? { 'x-voice-pass': t.pass } : {}),
        ...(context ? { 'x-context': encodeURIComponent(context) } : {}),
        ...(session ? { authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: clip,
    });
  };

  /** Write out a live piece (in order, after the ones before it) and show the words so far in the box. */
  const sendPiece = (clip: Blob, before: string) => {
    const t = take.current;
    const id = t.id;
    const alive = () => take.current === t && t.id === id && t.on && mounted.current;
    t.queue = t.queue.then(async () => {
      if (!alive()) return;
      try {
        const res = await post(clip, true);
        const body = (await res.json().catch(() => ({}))) as { text?: string; pass?: string };
        if (!alive()) return;
        if (!res.ok) {
          // Out of clips, or the service is struggling: stop live words; the whole clip still goes at the end.
          t.on = false;
          return;
        }
        if (body.pass) t.pass = body.pass;
        const said = (body.text ?? '').trim();
        if (!said) return;
        t.said.push(said);
        const lead = before.trim() ? `${before.trim()} ` : '';
        latest.current.onText(lead + t.said.join(' '));
      } catch {
        t.on = false;
      }
    });
  };

  const send = async (clip: Blob, before: string) => {
    setState('transcribing');
    const t = take.current;
    const id = t.id;
    // Live words already in the box: if the whole clip can't be written out, they stay as the answer.
    const current = () => take.current === t && t.id === id;
    const shown = () => current() && t.said.length > 0;
    try {
      // Wait for live pieces still being written out, so this call carries their pass (one charge a clip).
      await t.queue;
      t.on = false;
      const res = await post(clip, false);
      const body = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!mounted.current || !current()) return;
      if (res.status === 402) {
        usedUp = true;
        setError('You’ve used this month’s voice questions. Tap the mic again to use your browser’s dictation, or top up Travel credits.');
        latest.current.onUsedUp();
        return;
      }
      if (!res.ok) {
        if (res.status >= 500 && (res.status === 503 || ++failures >= 2)) {
          usedUp = true;
          setError('Voice questions aren’t working right now. Tap the mic again to use your browser’s dictation.');
          latest.current.onUsedUp();
          return;
        }
        if (!shown()) setError(res.status === 413 ? 'That was a long one. Try a shorter question.' : 'Couldn’t write that out. Tap the mic and try again.');
        return;
      }
      failures = 0;
      const said = (body.text ?? '').trim();
      if (!said) {
        if (!shown()) setError('Didn’t catch that. Tap the mic and try again.');
        return;
      }
      const lead = before.trim() ? `${before.trim()} ` : '';
      latest.current.onText(lead + said);
    } catch {
      if (mounted.current && !shown()) setError('Couldn’t reach the server. Check your connection and try again.');
    } finally {
      if (mounted.current) setState('idle');
    }
  };

  const start = async (before: string) => {
    if (live.current || state !== 'idle') return;
    setError(null);
    take.current = { id: take.current.id + 1, said: [], queue: Promise.resolve(), pass: '', on: true };
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      const name = (e as { name?: string }).name;
      setError(
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'Allow the microphone in your browser to ask by voice.'
          : name === 'NotFoundError'
            ? 'No microphone found. Plug one in, or type instead.'
            : 'Couldn’t start the microphone. Try again or type instead.',
      );
      return;
    }
    if (!mounted.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const mimeType = pickMime();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48_000 });
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setError('This browser can’t record audio. Type instead.');
      return;
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      const l = live.current;
      const took = l ? clock() - l.started : 0;
      const cancelled = !l || l.cancelled;
      release();
      if (!mounted.current) return;
      if (cancelled || took < MIN_CLIP_MS || !chunks.length) {
        take.current.on = false;
        setState('idle');
        return;
      }
      void send(new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' }), before);
    };

    // A loudness meter for the ring, so it's clear the mic hears you.
    let ctx: AudioContext | null = null;
    let raf = 0;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        ctx = new AC();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const buf = new Uint8Array(analyser.fftSize);
        let last = 0;
        const tick = (t: number) => {
          if (t - last > 80) {
            last = t;
            analyser.getByteTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) sum += ((buf[i] - 128) / 128) ** 2;
            const v = Math.min(1, Math.sqrt(sum / buf.length) * 5);
            meter.set(v);
            if (live.current && v > live.current.piecePeak) live.current.piecePeak = v;
          }
          if (live.current) live.current.raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
    } catch {
      ctx = null;
    }

    live.current = {
      rec,
      stream,
      ctx,
      raf,
      timer: setTimeout(() => stop(), MAX_CLIP_MS),
      started: clock(),
      cancelled: false,
      piece: null,
      piecePeak: 0,
      cutter: null,
    };
    rec.start();
    setState('recording');

    // Live words: a second recorder on the same mic, restarted every few seconds so each piece is a file of
    // its own. Needs the loudness meter (to skip silence); anything going wrong just turns it off.
    if (!ctx) return;
    const newPiece = () => {
      const l = live.current;
      if (!l || !take.current.on) return;
      let piece: MediaRecorder;
      try {
        piece = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48_000 });
      } catch {
        take.current.on = false;
        return;
      }
      const bits: Blob[] = [];
      piece.ondataavailable = (e) => {
        if (e.data && e.data.size) bits.push(e.data);
      };
      l.piecePeak = 0;
      piece.onstop = () => {
        const peak = (piece as MediaRecorder & { peak?: number }).peak ?? 0;
        if (peak >= PIECE_SILENT && bits.length) sendPiece(new Blob(bits, { type: piece.mimeType || mimeType || 'audio/webm' }), before);
      };
      l.piece = piece;
      try {
        piece.start();
      } catch {
        l.piece = null;
        take.current.on = false;
      }
    };
    const cut = () => {
      const l = live.current;
      if (!l || !take.current.on) return;
      const done = l.piece;
      if (done && done.state !== 'inactive') {
        (done as MediaRecorder & { peak?: number }).peak = l.piecePeak;
        try {
          done.stop();
        } catch {
          // Already stopped.
        }
      }
      newPiece();
    };
    newPiece();
    live.current.cutter = setInterval(cut, PIECE_MS);
  };

  /** Stop recording and write the clip out. */
  const stop = () => {
    const l = live.current;
    if (!l) return;
    try {
      l.rec.stop();
    } catch {
      release();
      setState('idle');
    }
  };

  /** Stop recording and throw the clip away (sending the question while the mic is on). */
  const cancel = () => {
    // Live words still being written out must not land in the box after it was sent.
    take.current.id += 1;
    take.current.on = false;
    if (!live.current) return;
    live.current.cancelled = true;
    stop();
  };

  return { state, error, meter, start, stop, cancel };
}
