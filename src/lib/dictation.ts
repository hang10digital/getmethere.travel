import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Talk instead of type, with the browser's own speech-to-text (Chrome, Edge and Safari, phones included;
 * not Firefox). Free: no AI credits. Words land in the box as they're heard, so they can be fixed before
 * sending. Uses whatever microphone is selected (a headset works).
 *
 * This is the fallback. Signed-in travellers normally get src/lib/voice.ts (record the clip, then a speech
 * model writes it out, like Claude's and ChatGPT's apps), which is far more accurate; the shared mic
 * (components/mic-button.tsx) picks between them.
 */
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const Engine = (): (new () => Recognition) | null => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export const dictationSupported = () => !!Engine();

const isAndroid = () => typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

/**
 * Everything heard so far, as one line. iPhone Safari sends each new result with all the earlier words
 * already in it ("where", "where should", "where should I go"), so a result that starts with what we have
 * replaces it instead of being added on (that was the repeated words).
 */
export function joinResults(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  let said = '';
  for (let i = 0; i < results.length; i++) {
    const t = (results[i][0]?.transcript ?? '').trim();
    if (!t) continue;
    if (said && t.toLowerCase().startsWith(said.toLowerCase())) said = t;
    else if (!said.toLowerCase().endsWith(t.toLowerCase())) said = said ? `${said} ${t}` : t;
  }
  return said;
}

/** `onText(text)` gets what was in the box before plus everything heard so far, each time it changes. */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const latest = useRef(onText);
  useEffect(() => {
    latest.current = onText;
  });
  useEffect(() => () => rec.current?.abort(), []);

  const start = (before: string) => {
    const E = Engine();
    if (!E || rec.current) return;
    const r = new E();
    r.lang = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
    r.interimResults = true;
    // Keep listening through pauses until the mic is tapped again (it used to stop at the first breath).
    // Android Chrome repeats words in continuous mode, so there it stays one phrase per tap.
    r.continuous = !isAndroid();
    const lead = before.trim() ? `${before.trim()} ` : '';
    r.onresult = (e) => latest.current(lead + joinResults(e.results));
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('Allow the microphone in your browser to talk to Ask AI.');
      else if (e.error === 'no-speech') setError('Didn’t catch that. Tap the mic and try again.');
      else if (e.error !== 'aborted') setError('Voice input stopped. Try again or type instead.');
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
    };
    setError(null);
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      rec.current = null;
      setListening(false);
    }
  };
  const stop = () => rec.current?.stop();
  return { listening, error, start, stop };
}
