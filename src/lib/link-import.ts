import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import type { ImportStatus } from './email-import';
import { supabase } from './supabase';

/**
 * Trip ideas from a link or screenshots (api/link-read.ts): a TikTok or Instagram reel, a YouTube video, a
 * blog post or a Google Maps list. The places found wait on the trip's Ideas tab with the same + Add / Skip
 * / Add all card as forwarded emails (email-import.ts). Every plan can use it; it costs a few Travel credits.
 */

/** A pasted link: the first web address in the text (share text often has words around it). */
export function linkIn(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>"]+/i) ?? text.match(/\b(?:www\.|vm\.tiktok\.com|youtu\.be|maps\.app\.goo\.gl|instagram\.com|tiktok\.com|youtube\.com)[^\s<>"]*/i);
  return m ? m[0].replace(/[)\].,!?'"»]+$/, '') : null;
}

/** "TikTok", "Instagram", "YouTube", "Google Maps" or the site's address, for labels. */
export function linkSite(url: string): string {
  try {
    const h = new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.replace(/^www\.|^m\./, '');
    if (/tiktok\.com$/.test(h)) return 'TikTok';
    if (/instagram\.com$|instagr\.am$/.test(h)) return 'Instagram';
    if (/youtube\.com$|youtu\.be$/.test(h)) return 'YouTube';
    if (h === 'maps.app.goo.gl' || /google\.[a-z.]+$/.test(h) || h === 'goo.gl') return 'Google Maps';
    return h;
  } catch {
    return 'link';
  }
}

export type Screenshot = { data: string; mimeType: string; uri: string };

export class LinkImportError extends Error {
  constructor(
    message: string,
    /** The post hid its caption (or the site blocked us): a screenshot will work better. */
    readonly needsScreenshot = false,
    /** Out of Travel credits. */
    readonly noCredits = false,
  ) {
    super(message);
  }
}

export type LinkImportResult = { importId: string; status: ImportStatus; places?: number; again?: boolean; tripTitle?: string; destination?: string };

/** Reads a link or screenshots into the trip. Throws LinkImportError with a message for the traveller. */
export async function importIdeas(tripId: string, input: { url?: string; images?: Screenshot[] }): Promise<LinkImportResult> {
  if (!supabase) throw new LinkImportError('Importing from links needs the live site.');
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/link-read', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ tripId, url: input.url || undefined, images: input.images?.map(({ data, mimeType }) => ({ data, mimeType })) }),
    });
  } catch {
    throw new LinkImportError('Couldn’t reach the site. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as LinkImportResult & { error?: string; needsScreenshot?: boolean; reason?: string; upgrade?: boolean };
  if (!res.ok || !body.importId) {
    throw new LinkImportError(body.error ?? 'Something went wrong reading that.', !!body.needsScreenshot, body.reason === 'credits' || res.status === 402);
  }
  return body;
}

const MAX_SIDE = 1600;

/** Lets the traveller pick up to 4 screenshots, shrunk to JPEGs small enough to send. Empty if they cancel. */
export async function pickScreenshots(): Promise<Screenshot[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsMultipleSelection: true,
    selectionLimit: 4,
    quality: 0.7,
    base64: Platform.OS !== 'web',
  });
  if (result.canceled || !result.assets?.length) return [];
  const out: Screenshot[] = [];
  for (const asset of result.assets.slice(0, 4)) {
    if (Platform.OS === 'web') {
      const blob: Blob = asset.file ?? (await (await fetch(asset.uri)).blob());
      const small = await shrink(blob);
      out.push({ data: await base64Of(small), mimeType: small.type || 'image/jpeg', uri: asset.uri });
    } else if (asset.base64) {
      out.push({ data: asset.base64, mimeType: asset.mimeType && /jpe?g|png|webp/.test(asset.mimeType) ? asset.mimeType : 'image/jpeg', uri: asset.uri });
    }
  }
  return out;
}

async function shrink(blob: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    return out ?? blob;
  } catch {
    return blob;
  }
}

function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
