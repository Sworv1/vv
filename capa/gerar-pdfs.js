// Gera os PDFs no tamanho do desenho (5 px = 1 mm) e depois reduz a página
// inteira para milímetros reais, sem mudar o layout do texto.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const D = '/home/user/vv/capa/';
const mm = process.argv[2] || '4';
const S = parseFloat(mm) * 5;
const ore = process.argv[3] || '80';
const O = parseFloat(ore) * 5;
const jobs = [
  ['capa3-impressao.html', 'capa3-impressao-com-sangria.pdf', 770, 1080],
  ['capa3-impressao-sem-sangria.html', 'capa3-impressao-sem-sangria.pdf', 740, 1050],
  ['contracapa-impressao.html', 'contracapa-impressao-com-sangria.pdf', 770, 1080],
  ['contracapa-impressao-sem-sangria.html', 'contracapa-impressao-sem-sangria.pdf', 740, 1050],
  [`capa-completa.html?lombada=${mm}&orelha=${ore}&tela`, `capa-completa-impressao-lombada-${mm}mm-orelhas-${ore}mm.pdf`, 1510 + S + 2 * O, 1080],
];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [src, out, w, h] of jobs) {
    await p.setViewportSize({ width: Math.ceil(w), height: h });
    await p.goto('file://' + D + src);
    await p.evaluate(() => document.fonts.ready);
    await p.addStyleTag({ content: `@page { size: ${w}px ${h}px; margin: 0 }` });
    await p.pdf({ path: D + out, width: w + 'px', height: h + 'px', printBackground: true, preferCSSPageSize: true });
    execFileSync('python3', ['-I', '-c', `
import sys, pypdf
r = pypdf.PdfReader(sys.argv[1]); w = pypdf.PdfWriter()
for pg in r.pages:
    pg.scale_by(0.2 * 72 / 25.4 / 0.75)
    W = float(sys.argv[2]) * 0.2 * 72 / 25.4; H = float(sys.argv[3]) * 0.2 * 72 / 25.4
    top = float(pg.mediabox.top)
    pg.mediabox = pypdf.generic.RectangleObject([0, top - H, W, top]); pg.cropbox = pg.mediabox
    w.add_page(pg)
w.write(sys.argv[1])`, D + out, String(w), String(h)]);
  }
  await b.close();
})();
