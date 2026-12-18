// Renders cover SVGs (600x200) to 1200x400 PNGs, plus sheet.png with them all.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [src, out] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 600, height: 200 }, deviceScaleFactor: 2 });
  const names = fs.readdirSync(src).filter((f) => f.endsWith('.svg'));
  for (const n of names) {
    await p.setContent(`<html><body style="margin:0">${fs.readFileSync(src + '/' + n, 'utf8')}</body></html>`);
    await p.screenshot({ path: `${out}/${n.replace('.svg', '.png')}`, clip: { x: 0, y: 0, width: 600, height: 200 } });
  }
  await p.setViewportSize({ width: 1240, height: 800 });
  await p.setContent('<body style="margin:10px;display:flex;flex-wrap:wrap;gap:10px;font:12px sans-serif">' + names.map((n) => `<div><img src="data:image/png;base64,${fs.readFileSync(out + '/' + n.replace('.svg', '.png')).toString('base64')}" style="width:400px;height:133px;border-radius:10px"><br>${n}</div>`).join('') + '</body>');
  await p.screenshot({ path: 'sheet.png', fullPage: true });
  await b.close();
})();
