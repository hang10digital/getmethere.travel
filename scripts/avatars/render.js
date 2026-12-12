const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [src, out] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 256, height: 256 } });
  const names = fs.readdirSync(src).filter(f => f.endsWith('.svg'));
  for (const n of names) {
    await p.setContent(`<html><body style="margin:0">${fs.readFileSync(src + '/' + n, 'utf8').replace('width="200" height="200"', 'width="256" height="256"')}</body></html>`);
    await p.screenshot({ path: `${out}/${n.replace('.svg', '.png')}`, clip: { x: 0, y: 0, width: 256, height: 256 } });
  }
  // contact sheet, round-cropped like the app shows them
  await p.setViewportSize({ width: 900, height: 700 });
  await p.setContent('<body style="margin:10px;display:flex;flex-wrap:wrap;gap:12px;font:11px sans-serif">' + names.map(n => `<div style="text-align:center"><img src="data:image/png;base64,${fs.readFileSync(out + '/' + n.replace('.svg','.png')).toString('base64')}" style="width:150px;height:150px;border-radius:50%"><br>${n}</div>`).join('') + '</body>');
  await p.screenshot({ path: 'sheet.png', fullPage: true });
  await b.close();
})();
