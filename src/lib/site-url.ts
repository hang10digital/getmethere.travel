/**
 * The production address. Used wherever there is no page to take the address from (native apps, scripts, server
 * code); web pages use window.location.origin so preview deploys keep pointing at themselves.
 * Set EXPO_PUBLIC_SITE_URL in Vercel to override (e.g. for a staging build).
 */
export const SITE_URL: string = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://getmethere.travel';
