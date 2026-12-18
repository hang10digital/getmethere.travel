// One photo, one place: fails if a Commons cover is used twice across our articles, news, the
// Rewards home slider, city covers and country covers. Run: npm run check:covers (also before adding a news post or article).
import { readFileSync } from 'node:fs';

const FILES = ['src/lib/travel-howtos.ts', 'src/lib/travel-howtos-more.ts', 'src/lib/travel-compare-more.ts', 'src/lib/plane-guides.ts', 'src/lib/gear-guides.ts', 'src/lib/travel-compare-third.ts', 'src/lib/travel-compare-fourth.ts', 'src/lib/rewards-learn.ts', 'src/lib/rewards-learn-more.ts', 'src/lib/news-data.ts', 'src/app/rewards/index.tsx', 'src/lib/city-covers-data.ts', 'src/lib/country-covers-data.ts', 'src/lib/ask-howto-covers.ts'];
const seen = new Map();
let bad = 0;
for (const path of FILES) {
  const text = readFileSync(path, 'utf8');
  const names = [...text.matchAll(/file: '([^']+)'/g)].map((m) => m[1]);
  // City and country covers quote names with double quotes (some contain apostrophes).
  names.push(...[...text.matchAll(/file: "([^"]+)"/g)].map((m) => m[1]));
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
