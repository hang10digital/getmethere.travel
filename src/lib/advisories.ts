import { useEffect, useState } from 'react';
import { codeForAdvisoryName, type Advisory, type AdvisoryLevel } from './advisory-names';


/**
 * Live US State Department travel advisory levels, through our cached /api/live-info?kind=advisories route
 * (6-hour CDN cache). Names from the State Department ("Bahamas, The", "Burma (Myanmar)") are matched to
 * our ISO codes; anything we can't match is skipped rather than guessed.
 */
export { ADVISORY_SOURCE, codeForAdvisoryName, LEVELS, type Advisory, type AdvisoryLevel } from './advisory-names';

type State = { status: 'loading' | 'ok' | 'error'; byCode: Map<string, Advisory> };
let cache: State | null = null;
let pending: Promise<State> | null = null;

async function load(): Promise<State> {
  try {
    const res = await fetch('/api/live-info?kind=advisories');
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { advisories?: { country: string; level: number; url: string; updated?: string }[] };
    const byCode = new Map<string, Advisory>();
    for (const a of data.advisories ?? []) {
      const code = codeForAdvisoryName(a.country);
      if (!code || a.level < 1 || a.level > 4) continue;
      // Some countries have more than one entry (e.g. a region); keep the country-wide one: the lowest level listed.
      const prev = byCode.get(code);
      if (!prev || a.level < prev.level) byCode.set(code, { code, level: a.level as AdvisoryLevel, url: a.url, updated: a.updated });
    }
    return { status: byCode.size ? 'ok' : 'error', byCode };
  } catch {
    return { status: 'error', byCode: new Map() };
  }
}

/** Advisory levels by ISO code; loads once per session and shares the answer between pages. */
export function useAdvisories(): State {
  const [state, setState] = useState<State>(() => cache ?? { status: 'loading', byCode: new Map() });
  useEffect(() => {
    if (cache) return;
    pending ??= load();
    let alive = true;
    void pending.then((s) => {
      cache = s.status === 'ok' ? s : null;
      pending = null;
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
