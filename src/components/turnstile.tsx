/**
 * Cloudflare Turnstile, the invisible "are you a person" check on sign-in and sign-up. Web only for now:
 * the phone apps aren't live yet. See turnstile.web.tsx.
 */
export const TURNSTILE_SITE_KEY = '';

export function Turnstile(_props: { onToken: (token: string | null) => void; resetKey?: number }) {
  return null;
}
