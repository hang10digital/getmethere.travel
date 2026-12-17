/** A seeded shuffle (same seed, same order): Home gets a fresh order each visit, steady while the page is open. */
export function shuffled<T>(list: T[], seed: number): T[] {
  let x = Math.floor(seed * 2147483646) + 1;
  const rand = () => ((x = (x * 48271) % 2147483647) - 1) / 2147483646;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
