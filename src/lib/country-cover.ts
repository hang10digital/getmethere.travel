import { commonsName, commonsThumb } from './commons';
import type { CityCover } from './city-photos';
import { COUNTRY_COVERS } from './country-covers-data';

/** A country's own cover photo (country-covers-data.ts), or null: never a city's photo. */
export function countryCover(code: string): CityCover | null {
  const c = COUNTRY_COVERS[code.toUpperCase()];
  if (!c) return null;
  return {
    url: commonsThumb(c.file, c.path),
    credit: `${c.artist ? `${c.artist}, ` : ''}${c.license} via Wikimedia Commons`,
    link: `https://commons.wikimedia.org/wiki/File:${commonsName(c.file)}`,
    source: 'curated',
  };
}
