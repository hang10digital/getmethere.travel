/** Letters that don't split into a base letter and an accent, spelled out as Postgres' unaccent does. */
const SPELLED: Record<string, string> = { ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', ł: 'l', đ: 'd', þ: 'th', ð: 'd', ı: 'i' };

/**
 * "Smørrebrød lunch" → "smorrebrod-lunch". Must match place_slug() in places.sql. Kept free of app imports so
 * server jobs (api/) can use it too.
 */
export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ßæøœłđþðı]/g, (c) => SPELLED[c])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
