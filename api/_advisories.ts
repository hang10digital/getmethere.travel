/**
 * US State Department travel advisory levels for every country: cadataapi.state.gov JSON first, the
 * travel.state.gov RSS feed as a fallback. Used by /api/live-info (cached 6 h on the CDN) and by Ask AI's
 * country_info tool (kept in memory for 6 h per server instance).
 */
export type Advisory = { country: string; level: number; title: string; url: string; updated?: string };

const UA = { 'User-Agent': 'getmethere.travel (travel advisories)', Accept: 'application/json, application/xml, text/xml' };

/** "Mexico - Level 2: Exercise Increased Caution" → country + level. */
function parseTitle(title: string): { country: string; level: number } | null {
  const m = /^(.+?)\s*[-–]\s*Level\s*(\d)/i.exec(title.trim());
  return m ? { country: m[1].replace(/\s+Travel Advisory$/i, '').trim(), level: Number(m[2]) } : null;
}

async function fromJson(): Promise<Advisory[] | null> {
  for (const url of ['https://cadataapi.state.gov/api/TravelAdvisories', 'https://ivvcadataapi.state.gov/api/TravelAdvisories']) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const data = (await res.json()) as unknown;
      const items = Array.isArray(data) ? data : [];
      const out: Advisory[] = [];
      for (const it of items as Record<string, unknown>[]) {
        const title = String(it.Title ?? it.title ?? '');
        const parsed = parseTitle(title);
        if (!parsed) continue;
        out.push({ ...parsed, title, url: String(it.Link ?? it.link ?? 'https://travel.state.gov/'), updated: String(it.Updated ?? it.Published ?? it.updated ?? '') || undefined });
      }
      if (out.length > 50) return out;
    } catch {
      // try the next source
    }
  }
  return null;
}

async function fromRss(): Promise<Advisory[] | null> {
  try {
    const res = await fetch('https://travel.state.gov/_res/rss/TAsTWs.xml', { headers: UA, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const xml = await res.text();
    const out: Advisory[] = [];
    for (const item of xml.split('<item>').slice(1)) {
      const tag = (name: string) => (new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`).exec(item)?.[1] ?? '').trim();
      const title = tag('title');
      const parsed = parseTitle(title);
      if (parsed) out.push({ ...parsed, title, url: tag('link') || 'https://travel.state.gov/', updated: tag('pubDate') || undefined });
    }
    return out.length > 50 ? out : null;
  } catch {
    return null;
  }
}


let memo: { at: number; list: Advisory[] } | null = null;

/** Every advisory, or null when both sources fail. */
export async function fetchAdvisories(): Promise<Advisory[] | null> {
  if (memo && Date.now() - memo.at < 6 * 3600_000) return memo.list;
  const list = (await fromJson()) ?? (await fromRss());
  if (list) memo = { at: Date.now(), list };
  return list;
}
