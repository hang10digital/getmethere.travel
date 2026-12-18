// Checks that no API function (api/*.ts) pulls in app-only packages such as react-native, expo or
// AsyncStorage through its imports. On Vercel those crash the function as it loads, so every request to
// it fails before our code runs (Ask AI broke this way in Dec 2026). Run: npm run check:api
import { build } from 'esbuild';
import { readdirSync } from 'node:fs';

const APP_ONLY = /^(react-native|react-native-[\w-]+|expo|expo-[\w-]+|@react-native[\w-]*\/.*|@expo\/.*)(\/|$)/;
const files = readdirSync('api').filter((f) => f.endsWith('.ts') && !f.startsWith('_'));
let bad = 0;
for (const f of files) {
  const { metafile } = await build({ entryPoints: [`api/${f}`], bundle: true, platform: 'node', format: 'esm', packages: 'external', write: false, metafile: true, logLevel: 'error' });
  for (const [from, input] of Object.entries(metafile.inputs)) {
    for (const i of input.imports) {
      // Vercel doesn't apply tsconfig's "@/..." paths to API functions: a value import through one crashes
      // the function as it loads (the sitemap broke this way in Dec 2026). Type-only imports are fine.
      if (i.original?.startsWith('@/') && i.kind === 'import-statement' && !from.startsWith('node_modules')) {
        console.error(`api/${f}: ${from} imports ${i.original} (use a relative path in modules the API uses)`);
        bad++;
        continue;
      }
      if (i.kind !== 'import-statement' || !i.external || !APP_ONLY.test(i.path)) continue;
      console.error(`api/${f}: ${from} imports ${i.path}`);
      bad++;
    }
  }
}
if (bad) {
  console.error(`\n${bad} app-only import(s) reach API functions. Move what the API needs into a pure module.`);
  process.exit(1);
}
console.log(`${files.length} API functions checked: no app-only imports.`);
