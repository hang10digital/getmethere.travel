#!/usr/bin/env node
/**
 * Checks the hand-picked city cover photos (src/lib/city-covers-data.ts): every city key is lowercase,
 * every entry has a file, folder and licence, and no photo is used for two cities.
 *
 *   node scripts/check-city-covers.js   (from the project folder)
 */
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.resolve('src/lib/city-covers-data.ts'), 'utf8');
const body = src.slice(src.indexOf('> = {') + 4).replace(/;\s*$/, '');
// The data is a plain object literal, so it reads as JavaScript.
const covers = new Function(`return (${body});`)();

const problems = [];
const seen = new Map();
for (const [key, c] of Object.entries(covers)) {
  if (key !== key.toLowerCase()) problems.push(`${key}: city keys are lowercase`);
  if (!c.file || !/^[0-9a-f]\/[0-9a-f]{2}$/.test(c.path || '') || !c.license) problems.push(`${key}: needs file, path (like "a/ab") and license`);
  if (seen.has(c.file)) problems.push(`${key}: same photo as ${seen.get(c.file)} (${c.file})`);
  seen.set(c.file, key);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${Object.keys(covers).length} city covers, all different.`);
