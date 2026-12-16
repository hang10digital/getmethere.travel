/**
 * Wikimedia Commons file names and thumbnail links. Pure (no React or React Native), so the API functions
 * can use it too: api/ask.ts must never pull in city-photos.ts, whose react-native import crashes the
 * function on Vercel before it can answer.
 */

/** The Commons thumbnail width to load; one of Wikimedia's standard sizes, so it's cached on their side. */
const WIDTH = 1280;

export const commonsName = (file: string) => encodeURIComponent(file.replace(/ /g, '_'));

/** A Commons file's thumbnail. PNGs and JPEGs keep their type; anything else is served as a JPEG. */
export const commonsThumb = (file: string, path: string, width = WIDTH) => {
  const f = commonsName(file);
  const ext = /\.(jpe?g|png)$/i.test(file) ? '' : '.jpg';
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${f}/${width}px-${f}${ext}`;
};
