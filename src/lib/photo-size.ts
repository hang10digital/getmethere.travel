/** Wikimedia only serves (and caches) thumbnails at these standard widths. */
const WIKI_STEPS = [250, 330, 500, 960, 1280, 1920];
/** Unsplash/Pexels resize on the fly; round up so nearby sizes share the CDN's cached copy. */
const STEPS = [320, 480, 640, 800, 1000, 1200, 1600];

const up = (px: number, steps: number[]) => steps.find((s) => s >= px) ?? steps[steps.length - 1];

/**
 * The same photo, asked for about `px` pixels wide, when its host can resize it (Unsplash, Pexels, Wikimedia
 * thumbnails); any other URL comes back unchanged. Never asks for more than the URL already asks for.
 */
export function sizedPhotoUrl(url: string, px: number): string {
  try {
    if (url.startsWith('https://images.unsplash.com/')) {
      // Change only the width, keeping every other parameter exactly as Unsplash gave it.
      const now = Number(url.match(/[?&]w=(\d+)/)?.[1]) || 0;
      const want = up(px, STEPS);
      if (now && want >= now) return url;
      if (now) return url.replace(/([?&])w=\d+/, `$1w=${want}`);
      return `${url}${url.includes('?') ? '&' : '?'}w=${want}${/[?&]q=/.test(url) ? '' : '&q=80'}${/[?&](auto|fm)=/.test(url) ? '' : '&auto=format'}`;
    }
    if (url.startsWith('https://images.pexels.com/photos/')) {
      const u = new URL(url);
      const now = Number(u.searchParams.get('w')) || 0;
      const want = up(px, STEPS);
      if (now && want >= now) return url;
      // large2x/landscape links carry their own size: replace it with ours.
      u.searchParams.delete('h');
      u.searchParams.delete('dpr');
      u.searchParams.set('auto', 'compress');
      u.searchParams.set('cs', 'tinysrgb');
      u.searchParams.set('w', String(want));
      return u.toString();
    }
    // Only thumbnails, and only smaller: an original may be smaller than the size we'd ask for, which errors.
    const m = url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^/]+\/thumb\/.+\/)(\d+)px-([^/?#]+)$/);
    if (m) {
      const now = Number(m[2]);
      const want = up(px, WIKI_STEPS);
      return want < now ? `${m[1]}${want}px-${m[3]}` : url;
    }
  } catch {
    // Not a URL we understand: leave it.
  }
  return url;
}
