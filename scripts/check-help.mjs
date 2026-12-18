// Keeps the app help map (src/lib/app-help.ts) in step with the app. Ask AI answers "where is…" questions
// from it and Help & support shows it, so a stale line sends people to a page that moved or no longer exists.
// Run: npm run check:help
//  - Fails when a help line opens a page that isn't a route any more (a feature moved or was removed).
//  - Fails when a top-level page has no help line and isn't listed as covered or skipped below
//    (a new feature nobody described yet).
import { build } from 'esbuild';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const { outputFiles } = await build({ entryPoints: ['src/lib/app-help.ts'], bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'error' });
const { APP_HELP } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

// Every route in src/app as a pattern: /places/[city]/[place] → /places/[^/]+/[^/]+
const routes = [];
const walk = (dir, base) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, `${base}/${f}`);
    else if (/\.tsx$/.test(f) && !f.startsWith('_') && !f.startsWith('+')) routes.push(`${base}/${f.replace(/\.tsx$/, '')}`.replace(/\/index$/, '') || '/');
  }
};
walk('src/app', '');
const asRegex = (r) => new RegExp(`^${r.replace(/\[[^\]]+\]/g, '[^/]+')}$`);
const exists = (path) => routes.some((r) => asRegex(r).test(path.split(/[?#]/)[0] || '/'));

let bad = 0;
for (const h of APP_HELP) {
  if (!exists(h.path)) {
    console.error(`app-help "${h.id}": ${h.path} is not a page any more. Point it at the new page, or remove the line if the feature is gone.`);
    bad++;
  }
}

// Top-level sections people use. Each needs a help line whose path starts with it, or a reason to skip it.
const covered = new Set(APP_HELP.map((h) => h.path.split(/[?#]/)[0].split('/')[1] ?? ''));
const SKIP = new Set([
  '', 'admin', 'sign-in', 'reset-password', 'welcome', 'home', 'invite', 'join', 'follow', 'pick', 'answers', 'u', 'c', 'discover',
  // Content pages reached from Explore, Flights, Hotels, Rewards and Resources (covered by those lines).
  'places', 'countries', 'cities', 'lists', 'airlines', 'airports', 'hotel-brands', 'lounges', 'how-to', 'news', 'year',
  // Old URLs that redirect to Settings.
  'wallet', 'documents', 'family', 'friends', 'profile',
  'hotels', 'flights', 'clients', 'business',
  // The Professional plan and planner directory, hidden for now (src/lib/pro-flag.ts): their lines come back with it.
  'pro', 'planners',
  // Short addresses that redirect to /legal/<page>.
  'privacy', 'terms', 'cookies',
  // Traveller questions are reached from city, area and place pages (covered by the explore lines).
  'questions',
]);
for (const top of new Set(routes.map((r) => r.split('/')[1] ?? ''))) {
  if (!covered.has(top) && !SKIP.has(top)) {
    console.error(`/${top} has no line in src/lib/app-help.ts. Add one (where it is, how it works, plan), or add it to SKIP in scripts/check-help.mjs with a reason.`);
    bad++;
  }
}
if (bad) process.exit(1);
console.log(`${APP_HELP.length} help lines checked: every page they open exists, and every section has a line.`);
