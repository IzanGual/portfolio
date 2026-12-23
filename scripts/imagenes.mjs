// Draws every picture the site needs from the tiles themselves: icons, share cards and the
// screenshots shown when installing. Run it after changing a tile, a name or a phrase.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { persona, textos } from '../contenido/sitio.mjs';
import { proyectos } from '../contenido/proyectos.mjs';
import { pieza, marca } from '../src/motivos.mjs';
import { abrirNavegador } from './navegador.mjs';
import { servir } from './servir.mjs';

const PUBLICO = join(dirname(fileURLToPath(import.meta.url)), '../publico');
const guardar = (ruta, datos) => { const f = join(PUBLICO, ruta); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, datos); };
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

const hoja = (cuerpo, css) => `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>
@font-face{font-family:A;src:url(/__fuente.woff2);font-weight:200 800}
*{margin:0;box-sizing:border-box}body{font-family:A;background:#f4f7fa;color:#221a2b;width:1200px;height:630px;overflow:hidden}svg{display:block}${css}</style>${cuerpo}`;
const nombre = (lang) => `<p class="yo"><svg viewBox="0 0 100 100" width="52">${marca}</svg>${persona.nombre}<span>izangual.de${lang === 'en' ? '/en' : ''}</span></p>`;
const comun = '.yo{display:flex;align-items:center;gap:16px;font-size:32px;font-weight:800}.yo span{font-weight:400;color:#5a5366}svg{border-radius:4px}';

function tarjetaCasa(lang) {
  const muro = [['unho', 1], ['ona'], ['stock'], ['caterings'], ['personal'], ['onia'], ['eco'], ['classbridge'], ['inicio']];
  return hoja(`<main><div>${nombre(lang)}<h1>${esc(textos[lang].h1)}</h1></div><ul>${muro.map(([s, g]) => `<li${g ? ' class="g"' : ''}>${pieza(s)}</li>`).join('')}${['caterings', 'eco', 'ona', 'personal'].map((s, i) => `<li style="rotate:${[90, 180, 90, 270][i]}deg">${pieza(s)}</li>`).join('')}</ul></main>`,
    `${comun}main{display:grid;grid-template-columns:1fr 640px;height:630px}main>div{padding:56px 40px 56px 56px;display:flex;flex-direction:column;justify-content:space-between}
h1{font-size:58px;line-height:1.04;letter-spacing:-.025em;text-wrap:balance}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(4,155px);grid-auto-rows:154px;gap:5px;background:#d5dde5;padding:0 0 0 5px;align-content:start}.g{grid-area:span 2/span 2}.yo{flex-wrap:wrap}.yo span{display:none}`);
}
function tarjetaProyecto(p, lang) {
  return hoja(`<ul>${[0, 1, 2, 3, 4, 5].map((i) => `<li style="rotate:${(i % 4) * 90}deg">${pieza(p.slug)}</li>`).join('')}</ul><main><h1>${p.nombre}</h1><h2>${esc(p[lang].frase)}</h2>${nombre(lang)}</main>`,
    `${comun}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(6,196px);align-items:start;gap:5px;background:#d5dde5;height:201px}main{padding:44px 56px;height:429px;display:flex;flex-direction:column}
h1{font-size:112px;line-height:1;letter-spacing:-.03em}h2{font-size:42px;font-weight:400;line-height:1.2;margin-top:14px}.yo{margin-top:auto}`);
}

const tarjetas = new Map();
for (const lang of ['es', 'en']) {
  tarjetas.set(`${lang}-inicio-web`, tarjetaCasa(lang));
  for (const p of proyectos) tarjetas.set(`${lang}-${p.slug}`, tarjetaProyecto(p, lang));
}
const icono = (px) => `<!doctype html><style>*{margin:0}svg{display:block}</style><svg viewBox="0 0 100 100" width="${px}" height="${px}">${marca}</svg>`;

const sitio = await servir({ propio: (r) => (r.startsWith('/__og/') ? tarjetas.get(r.slice(6)) : r.startsWith('/__icono/') ? icono(r.slice(9)) : null) });
const { readdirSync, readFileSync } = await import('node:fs');
const dist = join(PUBLICO, '../dist/a');
const fuente = `/a/${readdirSync(dist).find((f) => f.endsWith('.woff2'))}`;
for (const [k, v] of tarjetas) tarjetas.set(k, v.replace('/__fuente.woff2', fuente));

const chrome = await abrirNavegador();
try {
  const p = await chrome.pagina({ ancho: 1200, alto: 630, escala: 1 });
  for (const k of tarjetas.keys()) {
    await p.ir(`${sitio.url}/__og/${k}`, 0);
    await p.valor('document.fonts.ready.then(()=>1)');
    guardar(`og/${k}.png`, await p.foto());
  }
  const png = {};
  for (const px of [32, 180, 192, 512]) {
    await p.ir(`${sitio.url}/__icono/${px}`, 0);
    png[px] = await p.foto({ recorte: { x: 0, y: 0, width: px, height: px } });
  }
  guardar('iconos/apple.png', png[180]);
  guardar('iconos/192.png', png[192]);
  guardar('iconos/512.png', png[512]);
  // An .ico file is a small header in front of the PNG.
  const c = Buffer.alloc(22);
  c.writeUInt16LE(1, 2); c.writeUInt16LE(1, 4); c[6] = 32; c[7] = 32; c.writeUInt16LE(1, 10); c.writeUInt16LE(32, 12); c.writeUInt32LE(png[32].length, 14); c.writeUInt32LE(22, 18);
  guardar('favicon.ico', Buffer.concat([c, png[32]]));
  await p.cerrar();

  for (const lang of ['es', 'en']) {
    for (const [n, o] of [['movil', { ancho: 390, alto: 844, escala: 2 }], ['ancha', { ancho: 1280, alto: 800, escala: 1 }]]) {
      const q = await chrome.pagina(o);
      await q.ir(sitio.url + textos[lang].inicio, 300);
      guardar(`iconos/${n}-${lang}.png`, await q.foto());
      await q.cerrar();
    }
  }
} finally { await chrome.cerrar(); sitio.cerrar(); }
console.log(`${tarjetas.size} share cards, 4 icons and 4 screenshots.`);
