// One photo, one place: fails if a Commons cover is used twice across our articles, news and the
// Rewards home slider. Run: npm run check:covers (also before adding a news post or article).
import { readFileSync } from 'node:fs';

const FILES = ['src/lib/travel-howtos.ts', 'src/lib/travel-howtos-more.ts', 'src/lib/travel-compare-more.ts', 'src/lib/plane-guides.ts', 'src/lib/travel-compare-third.ts', 'src/lib/rewards-learn.ts', 'src/lib/news-data.ts', 'src/app/rewards/index.tsx'];
const seen = new Map();
let bad = 0;
for (const path of FILES) {
  const text = readFileSync(path, 'utf8');
  const names = [...text.matchAll(/file: '([^']+)'/g)].map((m) => m[1]);
  // Hard-coded thumbnail URLs: …/thumb/a/ab/<file>/1280px-<file>
  names.push(...[...text.matchAll(/\/thumb\/\w\/\w\w\/([^/`'"]+)\/\d+px-/g)].map((m) => m[1]));
  for (const name of names) {
    if (seen.has(name)) {
      console.error(`Used twice: ${name}\n  ${seen.get(name)}\n  ${path}`);
      bad++;
    } else seen.set(name, path);
  }
}
if (bad) process.exit(1);
console.log(`${seen.size} covers, no repeats.`);
