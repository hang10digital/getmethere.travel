/**
 * Analytics and ad tags set in Admin → Tracking (site_switches key 'tracking'): Google Analytics 4, Google Tag
 * Manager, Meta Pixel, Search Console verification and any code pasted for <head> / <body>. Website only;
 * the iPhone app never loads them.
 *
 * - Nothing loads until the admin turns Tracking on, and (when "Ask visitors first" is on) until the visitor
 *   says yes on the cookie banner (TrackingHost). Their answer is kept in this browser.
 * - Admins' own browsers aren't tracked (marked when they open /admin), unless they turn "Track this
 *   browser" on in Admin → Tracking to test.
 * - Page changes: GA4's enhanced measurement and the Meta Pixel both count history changes on their own; Tag
 *   Manager gets a 'page_change' event in its dataLayer for History Change / custom event triggers.
 * - trackEvent() sends a few key moments (sign up, new trip, booking-link tap) to whichever tags are on.
 *
 * Kept tiny and free of app imports: api.ts imports it.
 */
import { Platform } from 'react-native';

import { GA4_ID, GTM_ID, parseSearchConsole, PIXEL_ID } from './tracking-ids';

export { GA4_ID, GSC_FILE, GTM_ID, parseSearchConsole, PIXEL_ID } from './tracking-ids';

export type TrackingCodes = {
  /** Master switch: nothing loads while false, whatever is filled in. */
  on: boolean;
  /** Google Analytics 4 measurement ID, G-XXXXXXX. */
  ga4?: string;
  /** Google Tag Manager container ID, GTM-XXXXXX. */
  gtm?: string;
  /** Meta (Facebook) Pixel ID, digits only. */
  meta_pixel?: string;
  /** Search Console: the HTML file's name (googleXXXX.html, served at /googleXXXX.html) or the meta tag. */
  gsc?: string;
  /** Other code for the <head> (Hotjar, TikTok, Clarity, verification meta tags...). */
  head?: string;
  /** Code for the top of <body> (noscript fallbacks and the like). */
  body?: string;
  /** Ask visitors first with a cookie banner; nothing loads until they say yes. Default on. */
  ask_consent?: boolean;
};

const web = () => Platform.OS === 'web' && typeof document !== 'undefined';

function read(key: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private mode: remembered for this visit only.
  }
}

// ── Visitor's cookie choice ──────────────────────────────────────────────────────────────────────────────

const CONSENT_KEY = 'cookie-consent-v1';
export type Consent = 'yes' | 'no';
const consentListeners = new Set<() => void>();
export const getConsent = (): Consent | null => {
  const v = web() ? read(CONSENT_KEY) : null;
  return v === 'yes' || v === 'no' ? v : null;
};
/** null = ask again (the "Cookie choices" link). Saying no after yes takes effect on the next page load. */
export function setConsent(v: Consent | null) {
  if (!web()) return;
  write(CONSENT_KEY, v);
  consentListeners.forEach((l) => l());
}
export const onConsentChange = (l: () => void) => {
  consentListeners.add(l);
  return () => void consentListeners.delete(l);
};

// ── Admins' browsers ────────────────────────────────────────────────────────────────────────────────────

const SELF_KEY = 'tracking-self';
/** 'admin' = this browser belongs to an admin, skip; 'test' = an admin asked to be tracked anyway. */
export const getSelfMark = () => (web() ? (read(SELF_KEY) as 'admin' | 'test' | null) : null);
export function markAdminBrowser() {
  if (web() && !read(SELF_KEY)) write(SELF_KEY, 'admin');
}
export function setTrackSelf(on: boolean) {
  if (web()) write(SELF_KEY, on ? 'test' : 'admin');
}

// ── Loading the tags ────────────────────────────────────────────────────────────────────────────────────

/** Consent is needed when tracking is on, asks first, and there is something that sets cookies. */
export function needsConsent(t: TrackingCodes | null | undefined): boolean {
  return !!t?.on && t.ask_consent !== false && hasTags(t);
}
function hasTags(t: TrackingCodes) {
  return !!(GA4_ID.test(t.ga4 ?? '') || GTM_ID.test(t.gtm ?? '') || PIXEL_ID.test(t.meta_pixel ?? '') || t.head?.trim() || t.body?.trim());
}

let started: TrackingCodes | null = null;
export const trackingStarted = () => !!started;

function inlineScript(code: string, where: 'head' | 'body' = 'head') {
  const s = document.createElement('script');
  s.text = code;
  if (where === 'head') document.head.appendChild(s);
  else document.body.insertBefore(s, document.body.firstChild);
}
function srcScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}
function meta(name: string, content: string) {
  if (document.querySelector(`meta[name="${name}"]`)) return;
  const m = document.createElement('meta');
  m.name = name;
  m.content = content;
  document.head.appendChild(m);
}

/**
 * Pasted HTML goes in as real nodes. Scripts made by innerHTML never run, so each <script> is rebuilt
 * (same attributes, same code). Body code goes at the very top of <body>, the way most tools ask.
 */
export function insertHtml(html: string, where: 'head' | 'body') {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  // <noscript> parts are for browsers without JavaScript, and this code only runs with it. Inserted from here
  // their insides would load for real (a second Pixel page view, an extra Tag Manager frame), so they're dropped.
  const nodes = Array.from(tpl.content.childNodes)
    .filter((n) => n.nodeName !== 'NOSCRIPT')
    .map((n) => {
      if (n.nodeName !== 'SCRIPT') return n;
      const old = n as HTMLScriptElement;
      const s = document.createElement('script');
      for (const a of Array.from(old.attributes)) s.setAttribute(a.name, a.value);
      s.text = old.text;
      return s;
    });
  if (where === 'head') nodes.forEach((n) => document.head.appendChild(n));
  else {
    const first = document.body.firstChild;
    nodes.forEach((n) => document.body.insertBefore(n, first));
  }
}

/** Loads the tags once per page load. Safe to call again; later calls do nothing. */
export function startTracking(t: TrackingCodes | null | undefined): boolean {
  if (!web() || started || !t?.on) return false;
  if (getSelfMark() === 'admin') return false;
  if (needsConsent(t) && getConsent() !== 'yes') return false;
  started = t;
  const run = (what: string, fn: () => void) => {
    try {
      fn();
    } catch (e) {
      console.warn(`Tracking: ${what} didn't load`, e);
    }
  };

  const gsc = parseSearchConsole(t.gsc);
  if (gsc.token) run('Search Console tag', () => meta('google-site-verification', gsc.token!));

  if (t.gtm && GTM_ID.test(t.gtm)) {
    const id = t.gtm;
    run('Tag Manager', () => {
      inlineScript(
        `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`,
      );
    });
  }

  if (t.ga4 && GA4_ID.test(t.ga4)) {
    const id = t.ga4;
    run('Google Analytics', () => {
      srcScript(`https://www.googletagmanager.com/gtag/js?id=${id}`);
      inlineScript(`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`);
    });
  }

  if (t.meta_pixel && PIXEL_ID.test(t.meta_pixel)) {
    const id = t.meta_pixel;
    run('Meta Pixel', () => {
      inlineScript(
        `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${id}');fbq('track','PageView');`,
      );
    });
  }

  if (t.head?.trim()) run('your <head> code', () => insertHtml(t.head!, 'head'));
  if (t.body?.trim()) run('your <body> code', () => insertHtml(t.body!, 'body'));
  return true;
}

// ── Page changes and events ─────────────────────────────────────────────────────────────────────────────

type Win = { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };
const win = () => globalThis as unknown as Win;

let lastPath: string | null = null;
/** Tag Manager only (GA4 and the Pixel count history changes themselves). The first page is skipped. */
export function trackPageChange(path: string) {
  if (!started || path === lastPath) return;
  const first = lastPath === null;
  lastPath = path;
  if (first || !started.gtm) return;
  win().dataLayer?.push({ event: 'page_change', page_path: path, page_title: typeof document !== 'undefined' ? document.title : undefined });
}

/** Meta's standard event names for ours; anything else goes as a custom event. */
const META_EVENTS: Record<string, string> = { sign_up: 'CompleteRegistration', partner_click: 'Lead' };

/**
 * A key moment, sent to every tag that's on: GA4 (gtag event), Tag Manager (dataLayer event of the same name)
 * and the Meta Pixel. Never throws and never sends personal details: only the names and small values below.
 */
export function trackEvent(name: 'sign_up' | 'create_trip' | 'partner_click' | 'login', params: Record<string, string | number | undefined> = {}) {
  if (!started) return;
  const w = win();
  try {
    if (started.ga4 && w.gtag) w.gtag('event', name, params);
    if (started.gtm && w.dataLayer) w.dataLayer.push({ event: name, ...params });
    if (started.meta_pixel && w.fbq) {
      const std = META_EVENTS[name];
      if (std) w.fbq('track', std, params);
      else w.fbq('trackCustom', name, params);
    }
  } catch {
    // A blocked or broken tag never gets in the way.
  }
}
