/**
 * The browser tab title, description, share-card tags, canonical address and schema.org data for a page,
 * on the web. The app is a single-page app, so these are written into <head> after the page loads: search
 * engines that run the page's JavaScript (Google does) and share previews that wait for it pick them up.
 * (Crawlers that don't run JavaScript get server-written HTML instead: api/content-page.ts.)
 *
 * How it stays right when you move around (SEO pass, 2026-12-18): the Stack keeps earlier pages mounted
 * behind the current one, and a new page can mount before the address bar changes. So:
 * - only the FOCUSED page writes its tags, and it writes the whole set (no "put back on leaving", which
 *   used to leave the last page's canonical behind);
 * - the canonical and og:url come from the router's pathname, never window.location;
 * - the root layout calls useSiteMeta(), which puts the site defaults back on any page that doesn't set
 *   its own, so a page never shows the previous page's title or canonical.
 */
import { useIsFocused, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { breadcrumbLd, crumbsFor, metaDescription, SITE, siteLd } from './seo';

export * from './seo';

type Json = Record<string, unknown>;

export type PageMeta = {
  title: string;
  description?: string;
  image?: string;
  /** schema.org data for this page (Article, Airport, FAQPage...). A BreadcrumbList is added for you. */
  jsonLd?: Json | Json[] | null;
  /** Keep this page out of search results (signed-in tools, private pages). */
  noindex?: boolean;
  /** og:type. Detail and guide pages are articles; lists and tools are websites. */
  type?: 'article' | 'website';
  /** The breadcrumb trail above this page, if the address doesn't say it well (see crumbsFor). */
  crumbs?: { name: string; path: string }[];
};

const isWeb = () => Platform.OS === 'web' && typeof document !== 'undefined';

/** This deployment's origin, for absolute URLs in tags and schema. */
export function siteOrigin(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  return process.env.EXPO_PUBLIC_SITE_URL ?? 'https://getmetheretravel1.vercel.app';
}

/** The site's own title and description (the same as public/index.html), for pages without their own. */
const DEFAULTS = {
  title: 'getmethere.travel · Plan trips, copy real itineraries, find flight deals',
  description:
    'Free trip planner: city guides, places to see and eat, real itineraries you can copy, flight deals, hotel prices and points guides. Plan with friends.',
};

/** The page that last wrote its tags, by pathname, so the layout knows not to reset them. */
let claimedPath: string | null = null;

function setMeta(attr: 'name' | 'property', key: string, value: string | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!value) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.removeAttribute('data-default');
  el.setAttribute('content', value);
}

function setLink(rel: string, href: string) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function setJsonLd(data: Json[]) {
  document.head.querySelectorAll('script[data-page-ld]').forEach((s) => s.remove());
  for (const d of data) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-page-ld', '');
    // "</" can't appear inside a script tag.
    s.textContent = JSON.stringify(d).replace(/</g, '\\u003c');
    document.head.appendChild(s);
  }
}

/** Each page's own title (no site name), by pathname, for a page heading that matches it (PageH1). */
const titles = new Map<string, string>();
const titleListeners = new Set<() => void>();
export const pageTitleFor = (pathname: string) => titles.get(pathname);
export function onPageTitles(fn: () => void) {
  titleListeners.add(fn);
  return () => void titleListeners.delete(fn);
}
function rememberTitle(pathname: string, title: string) {
  if (titles.get(pathname) === title) return;
  titles.set(pathname, title);
  titleListeners.forEach((f) => f());
}

/** Write a page's whole set of tags. */
function apply(meta: PageMeta, pathname: string) {
  const origin = window.location.origin;
  // One address per page for search engines: filters and tracking in the query string don't make new pages.
  const url = `${origin}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;
  const description = metaDescription(meta.description);
  document.title = meta.title.includes(SITE) ? meta.title : `${meta.title} · ${SITE}`;
  setMeta('name', 'description', description ?? DEFAULTS.description);
  setMeta('name', 'robots', meta.noindex ? 'noindex, follow' : undefined);
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', description ?? DEFAULTS.description);
  setMeta('property', 'og:type', meta.type ?? 'article');
  setMeta('property', 'og:image', meta.image);
  setMeta('property', 'og:url', url);
  setMeta('name', 'twitter:card', meta.image ? 'summary_large_image' : 'summary');
  setMeta('name', 'twitter:title', meta.title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', meta.image);
  setLink('canonical', url);
  const own = meta.jsonLd ? (Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd]) : [];
  const crumbs = meta.crumbs ?? crumbsFor(pathname, meta.title);
  setJsonLd([siteLd(origin), ...own, ...(crumbs.length > 1 ? [breadcrumbLd(crumbs, origin)] : [])]);
  claimedPath = pathname;
}

/**
 * Set this page's title, description, share tags, canonical and schema. Pass null while the page is still
 * loading what it's about; the site defaults show until then.
 */
export function usePageMeta(meta: PageMeta | null) {
  const focused = useIsFocused();
  const pathname = usePathname();
  // One string for the effect's dependency, so a new object each render doesn't rewrite the tags.
  const key = meta ? JSON.stringify(meta) : '';
  useEffect(() => {
    if (!isWeb() || !focused || !key) return;
    const meta = JSON.parse(key) as PageMeta;
    rememberTitle(pathname, meta.title.split(' · ')[0]);
    apply(meta, pathname);
  }, [focused, key, pathname]);
}

/**
 * For the root layout: when the address changes and the new page hasn't set its own tags (yet), put the
 * site's defaults back with this address as the canonical, so nothing carries over from the last page.
 * Runs after the page's own effects (children's effects run first), and a tick later to be safe.
 */
export function useSiteMeta() {
  const pathname = usePathname();
  useEffect(() => {
    if (!isWeb()) return;
    const t = setTimeout(() => {
      if (claimedPath === pathname) return;
      apply({ title: DEFAULTS.title, description: DEFAULTS.description, type: 'website', crumbs: [] }, pathname);
      claimedPath = null;
    }, 0);
    return () => clearTimeout(t);
  }, [pathname]);
}

