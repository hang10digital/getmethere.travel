/**
 * The browser tab title and the description and share-card tags for a page, on the web. The app is a
 * single-page app, so these are set after the page loads: search engines that run the page's
 * JavaScript (Google does) and share previews that wait for it pick them up. Put back on leaving.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';

export type PageMeta = { title: string; description?: string; image?: string };

const SITE = 'getmethere.travel';

export function usePageMeta(meta: PageMeta | null) {
  const title = meta?.title;
  const description = meta?.description;
  const image = meta?.image;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !title) return;
    const before = document.title;
    document.title = `${title} · ${SITE}`;
    const undo: (() => void)[] = [];
    const set = (attr: 'name' | 'property', key: string, value: string | undefined) => {
      if (!value) return;
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      const created = !el;
      const old = el?.getAttribute('content') ?? null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
      undo.push(() => (created ? el!.remove() : old !== null && el!.setAttribute('content', old)));
    };
    const short = description && description.length > 300 ? `${description.slice(0, 297).trimEnd()}…` : description;
    set('name', 'description', short);
    set('property', 'og:title', title);
    set('property', 'og:description', short);
    set('property', 'og:type', 'article');
    set('property', 'og:image', image);
    set('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    // One address per page for search engines: filters and tracking in the query string don't make new pages.
    const url = `${window.location.origin}${window.location.pathname}`;
    set('property', 'og:url', url);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const madeLink = !link;
    const oldHref = link?.getAttribute('href') ?? null;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
    undo.push(() => (madeLink ? link!.remove() : oldHref !== null && link!.setAttribute('href', oldHref)));
    return () => {
      document.title = before;
      undo.reverse().forEach((u) => u());
    };
  }, [title, description, image]);
}
