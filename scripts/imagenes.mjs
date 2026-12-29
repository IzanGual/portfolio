// Prepares every picture the site needs: the screenshots of each project, icons, share cards, the
// pictures shown when installing, and the CV as a PDF. Only what has changed is done again (`publico/huellas.json`).
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { persona, textos } from '../contenido/sitio.mjs';
import { curriculo } from '../src/curriculo.mjs';
import { CONTENIDO, imagenesDe, proyectos } from '../src/fichas.mjs';
import { pieza, marca, repartir } from '../src/motivos.mjs';
import { cv, porFrases } from '../src/plantilla.mjs';
import { abrirNavegador } from './navegador.mjs';
import { servir } from './servir.mjs';

repartir(proyectos);
const PUBLICO = join(dirname(fileURLToPath(import.meta.url)), '../publico');
const guardar = (ruta, datos) => { const f = join(PUBLICO, ruta); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, datos); };
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

const hoja = (cuerpo, css) => `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>
@font-face{font-family:A;src:url(/__fuente.woff2);font-weight:200 800}
*{margin:0;box-sizing:border-box}body{font-family:A;background:#f4f7fa;color:#221a2b;width:1200px;height:630px;overflow:hidden}svg{display:block}${css}</style>${cuerpo}`;
const nombre = (lang) => `<p class="yo"><svg viewBox="0 0 100 100" width="52">${marca}</svg>${persona.nombre}<span>izangual.de${lang === 'en' ? '/en' : ''}</span></p>`;
const comun = '.yo{display:flex;align-items:center;gap:16px;font-size:32px;font-weight:800}.yo span{font-weight:400;color:#5a5366}svg{border-radius:4px}';

function tarjetaCasa(lang) {
  const grande = proyectos.find((p) => p.destacado) ?? proyectos[0];
  const otros = proyectos.filter((p) => p !== grande);
  // The large one and twelve more; when there are fewer projects, their tiles are laid again, turned.
  const resto = Array.from({ length: 12 }, (_, i) => [(otros[i] ?? otros[(i * 5 + 2) % otros.length]).slug, i < otros.length ? 0 : [90, 180, 270][i % 3]]);
  return hoja(`<main><div>${nombre(lang)}<h1>${porFrases(textos[lang].h1)}</h1></div><ul><li class="g">${pieza(grande.slug)}</li>${resto.map(([s, g]) => `<li style="rotate:${g}deg">${pieza(s)}</li>`).join('')}</ul></main>`,
    `${comun}main{display:grid;grid-template-columns:1fr 640px;height:630px}main>div{padding:56px 40px 56px 56px;display:flex;flex-direction:column;justify-content:space-between}
h1{font-size:58px;line-height:1.04;letter-spacing:-.025em;text-wrap:balance}h1 span{display:block}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(4,155px);grid-auto-rows:154px;gap:5px;background:#d5dde5;padding:0 0 0 5px;align-content:start}.g{grid-area:span 2/span 2}.yo{flex-wrap:wrap}.yo span{display:none}`);
}
function tarjetaProyecto(p, lang) {
  return hoja(`<ul>${[0, 1, 2, 3, 4, 5].map((i) => `<li style="rotate:${(i % 4) * 90}deg">${pieza(p.slug)}</li>`).join('')}</ul><main><h1${p.nombre.length > 16 ? ' class="l"' : ''}>${esc(p.nombre)}</h1><h2>${esc(p[lang].frase)}</h2>${nombre(lang)}</main>`,
    `${comun}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(6,196px);align-items:start;gap:5px;background:#d5dde5;height:201px}main{padding:44px 56px;height:429px;display:flex;flex-direction:column}
h1{font-size:112px;line-height:1;letter-spacing:-.03em}h1.l{font-size:68px}h2{text-wrap:balance;font-size:42px;font-weight:400;line-height:1.2;margin-top:14px}.yo{margin-top:auto}`);
}

const huellas = existsSync(join(PUBLICO, 'huellas.json')) ? JSON.parse(readFileSync(join(PUBLICO, 'huellas.json'), 'utf8')) : {};
const ahora = {};
const huella = (x) => createHash('sha256').update(x).digest('hex').slice(0, 16);
// Is there work to do for this file, made from this?
const toca = (ruta, origen) => { ahora[ruta] = huella(origen); return huellas[ruta] !== ahora[ruta] || !existsSync(join(PUBLICO, ruta)); };

let chrome;
let sitio;
const paginas = new Map();
const poner = new Map();
const pagina = async (o) => {
  chrome ??= await abrirNavegador();
  sitio ??= await servir({ propio: (r) => poner.get(r) });
  const k = JSON.stringify(o);
  if (!paginas.has(k)) paginas.set(k, await chrome.pagina(o));
  return paginas.get(k);
};
let hechas = 0;

// Runs in the browser: one picture in two sizes. Drawing it again leaves out the place and date a phone writes in a photo.
const reducir = async (datos) => {
  const mapa = await createImageBitmap(await (await fetch(datos)).blob());
  const grande = Math.min(mapa.width, mapa.width > mapa.height ? 1280 : 780);
  const salida = [];
  for (const ancho of [mapa.width > mapa.height ? 640 : 390, grande]) {
    const lienzo = new OffscreenCanvas(ancho, Math.round((mapa.height * ancho) / mapa.width));
    const c = lienzo.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
    const b = new Uint8Array(await (await lienzo.convertToBlob({ type: 'image/webp', quality: 0.84 })).arrayBuffer());
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    salida.push({ ancho: lienzo.width, alto: lienzo.height, datos: btoa(s) });
  }
  return salida;
};

try {
  // ---------------------------------------------------------------- Screenshots
  const medidas = JSON.parse(readFileSync(join(PUBLICO, 'medidas.json'), 'utf8'));
  const usadas = new Set(proyectos.flatMap((p) => p.capturas?.map((c) => c.fichero) ?? []));
  for (const carpeta of ['imagenes', 'traidos/imagenes']) {
    for (const f of imagenesDe(join(CONTENIDO, carpeta))) {
      const n = f.replace(/\.\w+$/, '');
      const origen = join(CONTENIDO, carpeta, f);
      const bytes = readFileSync(origen);
      if (!usadas.has(n) || !toca(`img/${n}-grande.webp`, bytes)) continue;
      const p = await pagina({ ancho: 1200, alto: 630, escala: 1 });
      await p.ir(`${sitio.url}/robots.txt`, 0);
      const tipo = { '.png': 'png', '.webp': 'webp' }[extname(f).toLowerCase()] ?? 'jpeg';
      const [chica, grande] = await p.valor(`(${reducir})(${JSON.stringify(`data:image/${tipo};base64,${bytes.toString('base64')}`)})`);
      guardar(`img/${n}-chica.webp`, Buffer.from(chica.datos, 'base64'));
      if (tipo === 'webp' && grande.ancho <= 780) copyFileSync(origen, join(PUBLICO, `img/${n}-grande.webp`)); else guardar(`img/${n}-grande.webp`, Buffer.from(grande.datos, 'base64'));
      medidas[n] = { chica: chica.ancho, alto: chica.alto, grande: grande.ancho };
      hechas++;
    }
  }
  for (const n of Object.keys(medidas)) if (!usadas.has(n)) delete medidas[n];
  for (const f of readdirSync(join(PUBLICO, 'img'))) if (f !== 'izan.webp' && !medidas[f.replace(/-(chica|grande)\.webp$/, '')]) rmSync(join(PUBLICO, 'img', f));
  guardar('medidas.json', `${JSON.stringify(Object.fromEntries(Object.entries(medidas).sort()), null, 1)}\n`);

  // ---------------------------------------------------------------- Share cards
  const tarjetas = new Map();
  for (const lang of ['es', 'en']) {
    tarjetas.set(`${lang}-inicio-web`, tarjetaCasa(lang));
    for (const p of proyectos) if (p[lang]) tarjetas.set(`${lang}-${p.slug}`, tarjetaProyecto(p, lang));
  }
  const fuente = `/a/${readdirSync(join(PUBLICO, '../dist/a')).find((f) => f.endsWith('.woff2'))}`;
  for (const [k, html] of tarjetas) {
    if (!toca(`og/${k}.png`, html)) continue;
    const p = await pagina({ ancho: 1200, alto: 630, escala: 1 });
    poner.set(`/__og/${k}`, html.replace('/__fuente.woff2', fuente));
    await p.ir(`${sitio.url}/__og/${k}`, 0);
    await p.valor('document.fonts.ready.then(()=>1)');
    guardar(`og/${k}.png`, await p.foto());
    hechas++;
  }
  for (const f of readdirSync(join(PUBLICO, 'og'))) if (!tarjetas.has(f.slice(0, -4))) rmSync(join(PUBLICO, 'og', f));

  // ---------------------------------------------------------------- The CV
  // While it is switched off it never reaches `publico`: it stays on this computer, as a draft to look at.
  if (!curriculo.publicar) rmSync(join(PUBLICO, 'cv'), { recursive: true, force: true });
  for (const lang of ['es', 'en']) {
    const html = cv(lang, fuente);
    const ruta = `${curriculo.publicar ? '' : '../borradores/'}${textos[lang].cv.fichero.slice(1)}`;
    if (!toca(ruta, html)) continue;
    const p = await pagina({ ancho: 1200, alto: 630, escala: 1 });
    poner.set(`/__cv/${lang}`, html);
    await p.ir(`${sitio.url}/__cv/${lang}`, 0);
    await p.valor('document.fonts.ready.then(()=>1)');
    // One page always: when there is a little too much to say, the letters shrink.
    const medidas = [1, 0.96, 0.92, 0.88, 0.84];
    let pdf;
    for (const m of medidas) {
      await p.valor(`document.body.style.cssText = 'zoom:${m};width:calc(210mm / ${m})'`);
      const suyo = await p.pdf();
      if (suyo.toString('latin1').match(/\/Type \/Page\b/g).length === 1) { pdf = suyo; if (m < 1) console.log(`${ruta}: letters at ${m * 100} % to fit on one page`); break; }
    }
    if (!pdf) throw new Error(`${ruta} does not fit on one page: shorten contenido/cv.md`);
    guardar(ruta, pdf);
    hechas++;
  }

  // ---------------------------------------------------------------- Icons
  if (['iconos/apple.png', 'iconos/192.png', 'iconos/512.png', 'favicon.ico'].filter((r) => toca(r, marca)).length) {
    const p = await pagina({ ancho: 1200, alto: 630, escala: 1 });
    const png = {};
    for (const px of [32, 180, 192, 512]) {
      poner.set(`/__icono/${px}`, `<!doctype html><style>*{margin:0}svg{display:block}</style><svg viewBox="0 0 100 100" width="${px}" height="${px}">${marca}</svg>`);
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
    hechas += 4;
  }

  // ---------------------------------------------------------------- The home page, for the install dialog
  const estilos = readFileSync(join(PUBLICO, '../src/estilos.css'));
  for (const lang of ['es', 'en']) {
    const casa = textos[lang].h1 + textos[lang].entrada + proyectos.map((p) => p.nombre + (p[lang] ?? p.es).frase + p.estado + pieza(p.slug)).join() + estilos;
    for (const [n, o] of [['movil', { ancho: 390, alto: 844, escala: 2 }], ['ancha', { ancho: 1280, alto: 800, escala: 1 }]]) {
      if (!toca(`iconos/${n}-${lang}.png`, casa)) continue;
      const p = await pagina(o);
      await p.ir(sitio.url + textos[lang].inicio, 300);
      guardar(`iconos/${n}-${lang}.png`, await p.foto());
      hechas++;
    }
  }
} finally { await chrome?.cerrar(); sitio?.cerrar(); }
guardar('huellas.json', `${JSON.stringify(Object.fromEntries(Object.entries(ahora).sort()), null, 1)}\n`);
console.log(hechas ? `${hechas} pictures done.` : 'Every picture was up to date.');
