/** ID formats for Admin → Tracking. No app imports: api/site-verify.ts uses this on the server. */
export const GA4_ID = /^G-[A-Z0-9]{4,20}$/;
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;
export const PIXEL_ID = /^\d{6,20}$/;
/** The HTML file Search Console asks you to upload: google1a2b3c4d5e6f.html */
export const GSC_FILE = /^google[a-z0-9]{6,40}\.html$/;
const GSC_TOKEN = /^[A-Za-z0-9_-]{20,80}$/;

/** Search Console field: the file name, or the meta tag (or just its content="..." code). */
export function parseSearchConsole(raw: string | undefined): { file?: string; token?: string } {
  const v = (raw ?? '').trim();
  if (!v) return {};
  const file = v.replace(/^.*\//, '');
  if (GSC_FILE.test(file)) return { file };
  const token = v.match(/content=["']([^"']+)["']/)?.[1] ?? v;
  return GSC_TOKEN.test(token) ? { token } : {};
}
