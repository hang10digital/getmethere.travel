import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { getState, selectCurrentUser } from './store';
import { supabase } from './supabase';

const BUCKET = 'trip-photos';
const MAX_BYTES = 10 * 1024 * 1024;
const SIZES = { covers: 1600, items: 1000, avatars: 600, places: 1600, lists: 1600 } as const;

/**
 * Lets the person pick a photo and uploads it. Returns the photo's public URL, or null if they cancelled.
 * Supabase mode stores it in the `trip-photos` bucket under the user's id; demo mode keeps a small copy in
 * the browser as a data URL.
 */
export async function pickAndUploadPhoto(folder: 'covers' | 'items' | 'avatars' | 'places' | 'lists'): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.8 });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];

  // On the web, shrink big phone photos before they go anywhere: covers to 1600px, item photos to 1000px,
  // profile photos to 600px.
  let body: Blob = asset.file ?? (await (await fetch(asset.uri)).blob());
  if (Platform.OS === 'web') body = await shrink(body, supabase ? SIZES[folder] : folder === 'avatars' ? 300 : 700);

  if (!supabase) return blobToDataUrl(body);

  const user = selectCurrentUser(getState());
  if (!user) throw new Error('Sign in first.');
  if (body.size > MAX_BYTES) throw new Error('That photo is over 10 MB. Try a smaller one.');
  const type = body.type || asset.mimeType || 'image/jpeg';
  const ext = type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: type, upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Resizes an image so its longest side is at most `max` pixels, as a JPEG. Web only. */
async function shrink(blob: Blob, max: number): Promise<Blob> {
  if (blob.type === 'image/gif' || typeof createImageBitmap !== 'function') return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    return out ?? blob;
  } catch {
    return blob;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.readAsDataURL(blob);
  });
}
