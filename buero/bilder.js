// Zeichnet aus einer Auftragsliste (JSON) alle Szenenbilder in 1080x1920.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VERLAUF = [['#1b1464', '#e84393'], ['#004e64', '#25a18e'], ['#5f0f40', '#fb8b24'], ['#10002b', '#7b2cbf'], ['#0b3954', '#ff6663']];
(async () => {
  const auftrag = JSON.parse(fs.readFileSync(process.argv[2]));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [i, s] of auftrag.entries()) {
    const [a, c] = s.farben || VERLAUF[i % VERLAUF.length];
    const html = `<html lang="de"><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;overflow:hidden;
      background:linear-gradient(160deg,${esc(a)},${esc(c)});font-family:Inter,'Noto Color Emoji',sans-serif;color:#fff}
      img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      .e{position:absolute;top:560px;width:100%;text-align:center;font-size:460px;line-height:1.1;filter:drop-shadow(0 30px 50px #0007)}
      h1{position:absolute;top:230px;left:80px;right:130px;margin:0;font-weight:900;font-size:${s.gross ? 124 : 96}px;line-height:1.08;
      letter-spacing:-2px;text-wrap:balance;hyphens:auto;overflow-wrap:break-word;text-shadow:0 6px 30px #0009}</style>
      ${s.bild ? `<img src="${pathToFileURL(s.bild)}">` : ''}${s.emoji ? `<div class="e">${esc(s.emoji)}</div>` : ''}<h1>${esc(s.ueberschrift)}</h1></html>`;
    const f = path.join(path.dirname(s.ziel), `_${i}.html`);
    fs.writeFileSync(f, html);
    await p.goto(pathToFileURL(f).href);
    const kaputt = await p.evaluate(async () => { await document.fonts.ready; return [...document.images].some(i => !i.naturalWidth); });
    if (kaputt) throw new Error('Bild nicht lesbar: ' + s.bild);
    await p.screenshot({ path: s.ziel });
    fs.unlinkSync(f);
  }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
