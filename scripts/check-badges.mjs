// Checks the badge list for mistakes the eye misses: levels out of order (a bigger number listed before a
// smaller one), two levels at nearly the same number, finishes that step down, and repeated ids, titles,
// level names or icons. Run with `npm run check:badges`; exits with 1 and lists the problems if any.
import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const root = resolve(import.meta.dirname, '..');
const dir = mkdtempSync(join(tmpdir(), 'badges-'));
const out = join(dir, 'badges.cjs');

// badges.ts pulls in app code that imports React Native and friends; none of it runs at load, so every
// package import becomes an empty stand-in.
const stub = `const h={get:(t,k)=>k==='__esModule'?false:(k in t?t[k]:new Proxy(function(){return null},h)),apply:()=>null};
module.exports=new Proxy({Platform:{OS:'web',select:(o)=>o.web??o.default}},h);`;

try {
  await build({
    entryPoints: [join(root, 'src/lib/badges.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: out,
    logLevel: 'error',
    plugins: [
      {
        name: 'stub-packages',
        setup(b) {
          b.onResolve({ filter: /^@\// }, (a) => b.resolve('./' + a.path.slice(2), { resolveDir: join(root, 'src'), kind: a.kind }));
          b.onResolve({ filter: /^[^./]/ }, (a) => ({ path: a.path, namespace: 'stub' }));
          b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: stub, loader: 'js' }));
        },
      },
    ],
  });
  const { badgeProblems, BADGE_TOTAL, LEVEL_TOTAL, MAX_POINTS } = createRequire(import.meta.url)(out);
  const problems = badgeProblems();
  if (problems.length) {
    console.error(`${problems.length} badge problem(s):\n- ${problems.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    console.log(`Badges OK: ${BADGE_TOTAL} badges, ${LEVEL_TOTAL} levels, ${MAX_POINTS} points.`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
