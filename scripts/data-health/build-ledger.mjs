#!/usr/bin/env node
/**
 * Writes api/_assets/data-ledger.json: every hand-written record with its confidence, source and checked
 * date (src/lib/data-ledger.ts). The re-check job (api/data-recheck.ts) reads this file, since the data
 * modules pull in app-only code the server can't load. Run it after changing any data file:
 *
 *   node scripts/data-health/build-ledger.mjs          # write the file and print counts
 *   node scripts/data-health/build-ledger.mjs --check  # fail if the committed file is out of date
 */
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'api', '_assets', 'data-ledger.json');

// App-only modules the data files touch on import: stand-ins that do nothing.
const STUBS = /^(react-native|react-native-web|expo-.*|@expo\/.*|@react-native-async-storage\/.*|@supabase\/supabase-js|react)$/;
const stub = {
  name: 'stub-app-modules',
  setup(b) {
    b.onResolve({ filter: STUBS }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: `const fn = () => fn;
        const known = {
          Platform: { OS: 'web', select: (o) => o.web ?? o.default },
          StyleSheet: { create: (x) => x, hairlineWidth: 1, flatten: (x) => x },
          Dimensions: { get: () => ({ width: 1024, height: 768 }), addEventListener: () => ({ remove() {} }) },
          AppState: { addEventListener: () => ({ remove() {} }) },
          createClient: () => null,
          useSyncExternalStore: () => 0, useState: (v) => [v, fn], useEffect: fn, useMemo: (f) => f(), useCallback: (f) => f, useRef: (v) => ({ current: v }), createContext: () => ({}), useContext: () => ({}),
        };
        const target = Object.assign(function () {}, known);
        module.exports = new Proxy(target, { get: (t, k) => (k in t ? t[k] : k === '__esModule' ? false : fn) });`,
      loader: 'js',
    }));
  },
};

const dir = mkdtempSync(join(tmpdir(), 'ledger-'));
const entry = join(dir, 'entry.ts');
writeFileSync(entry, `export { ledger } from ${JSON.stringify(join(root, 'src/lib/data-ledger.ts'))};`);
const bundle = join(dir, 'ledger.mjs');
await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: bundle,
  tsconfig: join(root, 'tsconfig.json'),
  plugins: [stub],
  logLevel: 'error',
  // Files imported only for their types still need a loader for images and fonts some modules reference.
  loader: { '.png': 'empty', '.jpg': 'empty', '.ttf': 'empty', '.woff': 'empty' },
});
const { ledger } = await import(pathToFileURL(bundle).href);
const rows = ledger().sort((a, b) => a.kind.localeCompare(b.kind) || a.key.localeCompare(b.key));
const json = JSON.stringify({ rows }, null, 0).replace(/\},\{/g, '},\n{');

if (process.argv.includes('--check')) {
  const old = existsSync(out) ? readFileSync(out, 'utf8') : '';
  if (old.trim() !== json.trim()) {
    console.error('api/_assets/data-ledger.json is out of date: run node scripts/data-health/build-ledger.mjs');
    process.exit(1);
  }
  console.log('Ledger is up to date.');
  process.exit(0);
}
writeFileSync(out, json + '\n');
const counts = {};
for (const r of rows) {
  counts[r.kind] ??= { verified: 0, sourced: 0, unverified: 0 };
  counts[r.kind][r.confidence]++;
}
console.log(`${rows.length} records → api/_assets/data-ledger.json`);
console.table(counts);
