// Opens every page the way people will (small phone, phone, tablet, computer; light and dark) and
// fails on anything that should not reach them. `npm run comprobar -- https://izangual.de` checks a published site.
import { textos } from '../contenido/sitio.mjs';
import { proyectos } from '../src/fichas.mjs';
import { urlProyecto } from '../src/plantilla.mjs';
import { abrirNavegador, esperar } from './navegador.mjs';
import { servir } from './servir.mjs';

const fuera = process.argv[2];
const sitio = fuera ? { url: fuera.replace(/\/$/, ''), cerrar() {} } : await servir();
const fallos = [];
const falla = (donde, que) => fallos.push(`${donde}: ${que}`);
const paginas = ['es', 'en'].flatMap((l) => [textos[l].inicio, ...proyectos.filter((p) => p[l]).map((p) => urlProyecto(p, l))]);

// Runs inside the page.
const examen = () => {
  const mal = [];
  const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { lienzo.clearRect(0, 0, 1, 1); lienzo.fillStyle = c; lienzo.fillRect(0, 0, 1, 1); return [...lienzo.getImageData(0, 0, 1, 1).data]; };
  const luz = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const visible = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.oculto, .saltar');
  if (document.documentElement.scrollWidth > innerWidth) {
    const e = [...document.querySelectorAll('body *')].find((x) => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.cenefa'));
    mal.push(`wider than the screen (${document.documentElement.scrollWidth}): ${e?.className || e?.tagName}`);
  }
  for (const e of document.querySelectorAll('body *')) {
    if (!visible(e)) continue;
    const propio = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (propio) {
      const s = getComputedStyle(e);
      let f = e; let fondo;
      while (f && !(fondo = rgb(getComputedStyle(f).backgroundColor))[3]) f = f.parentElement;
      const [a, b] = [luz(rgb(s.color)), luz(fondo ?? [255, 255, 255])].sort((x, y) => y - x);
      const razon = (a + 0.05) / (b + 0.05);
      const grande = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && s.fontWeight >= 700);
      if (razon < (grande ? 3 : 4.5)) mal.push(`contrast ${razon.toFixed(2)} in «${e.textContent.trim().slice(0, 30)}»`);
      if (parseFloat(s.fontSize) < 13) mal.push(`text of ${s.fontSize} in «${e.textContent.trim().slice(0, 30)}»`);
      if (e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline') mal.push(`text does not fit: «${e.textContent.trim().slice(0, 30)}»`);
    }
    // Whatever is clipped by its own tile is lost to the reader.
    const tile = e.closest('.pieza');
    if (propio && tile && e.getBoundingClientRect().bottom > tile.getBoundingClientRect().bottom + 0.5) mal.push(`cut by its tile: «${e.textContent.trim().slice(0, 30)}»`);
    if (e.matches('a, button')) {
      const zona = e.closest('.pieza') ?? e;
      const r = zona.getBoundingClientRect();
      if (Math.min(r.width, r.height) < 43.5 && !e.closest('p:not(.acciones, .miga)')) mal.push(`small target ${Math.round(r.width)}×${Math.round(r.height)}: «${e.textContent.trim() || e.ariaLabel}»`);
      if (!(e.ariaLabel || e.textContent.trim())) mal.push('a link or button with no name');
    }
  }
  for (const i of document.images) if (!i.alt) mal.push(`image with no text: ${i.src}`);
  const niveles = [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => +h.tagName[1]);
  if (niveles.filter((n) => n === 1).length !== 1) mal.push('not exactly one h1');
  niveles.reduce((a, b) => { if (b > a + 1) mal.push(`heading jumps from h${a} to h${b}`); return b; }, 0);
  const nombres = [...document.querySelectorAll('*')].filter((e) => e.checkVisibility()).map((e) => getComputedStyle(e).viewTransitionName).filter((n) => n && n !== 'none');
  if (new Set(nombres).size !== nombres.length) mal.push('repeated transition name');
  return mal;
};

const cabeza = () => ({
  titulo: document.title, desc: document.querySelector('meta[name="description"]')?.content, canonica: document.querySelector('link[rel="canonical"]')?.href,
  lang: document.documentElement.lang, og: document.querySelector('meta[property="og:image"]')?.content,
  alternas: [...document.querySelectorAll('link[rel="alternate"]')].map((l) => l.href),
  datos: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => JSON.parse(s.textContent)['@graph'].map((x) => x['@type'])),
  enlaces: [...document.querySelectorAll('a[href]')].map((a) => a.href), ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
});

const chrome = await abrirNavegador();
try {
  // 1. Every page at every size.
  const tamanos = [[320, 640, 'light'], [375, 812, 'dark'], [768, 1024, 'light'], [1280, 800, 'dark'], [1920, 1080, 'light']];
  const todosLosTamanos = Promise.all(tamanos.map(async ([ancho, alto, tema]) => {
    const p = await chrome.pagina({ ancho, alto, tema, escala: 1 });
    for (const ruta of [...paginas, ...(fuera ? [] : ['/404.html', '/sin-conexion.html', '/en/offline.html'])]) {
      await p.ir(sitio.url + ruta, 60);
      for (const m of await p.valor(`(${examen})()`)) falla(`${ruta} @${ancho} ${tema}`, m);
    }
    for (const e of new Set(p.errores)) falla(`console @${ancho}`, e);
    for (const r of p.peticiones) {
      if (r.estado >= 400) falla(`request @${ancho}`, `${r.estado} ${r.url}`);
      if (!r.url.startsWith(sitio.url) && !r.url.startsWith('data:')) falla('request', `goes to another site: ${r.url}`);
    }
    await p.cerrar();
  }));

  // 2. What search engines read, straight from the served HTML, and every inside link.
  const p = await chrome.pagina({ ancho: 1280 });
  const vistas = new Map();
  const titulos = new Set();
  const dominio = 'https://izangual.de';
  for (const ruta of paginas) {
    await p.ir(sitio.url + ruta, 0);
    const c = await p.valor(`(${cabeza})()`);
    vistas.set(ruta, c);
    if (titulos.has(c.titulo)) falla(ruta, 'repeated title');
    titulos.add(c.titulo);
    if (c.titulo.length > 70) falla(ruta, `title of ${c.titulo.length} characters`);
    if (!c.desc || c.desc.length < 70 || c.desc.length > 170) falla(ruta, `description of ${c.desc?.length} characters`);
    if (c.canonica !== dominio + ruta) falla(ruta, `canonical ${c.canonica}`);
    const enDos = proyectos.find((x) => ruta.endsWith(`/${x.slug}/`))?.en !== null;
    if (c.alternas.length !== (enDos ? 3 : 2)) falla(ruta, 'missing language alternates');
    if (!c.datos.length) falla(ruta, 'no structured data');
    if (c.lang !== (ruta.startsWith('/en/') ? 'en' : 'es')) falla(ruta, `lang ${c.lang}`);
  }
  const dentro = new Set([...vistas.values()].flatMap((c) => [...c.enlaces.filter((u) => u.startsWith(sitio.url)), c.og.replace(dominio, sitio.url)]));
  for (const f of ['/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt', '/favicon.ico', '/sw.js']) dentro.add(sitio.url + f);
  for (const m of ['/manifest.webmanifest', '/en/manifest.webmanifest']) {
    const datos = await (await fetch(sitio.url + m)).json();
    for (const i of [...datos.icons, ...datos.screenshots]) dentro.add(sitio.url + i.src);
  }
  const mapa = await (await fetch(`${sitio.url}/sitemap.xml`)).text();
  const enMapa = [...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(dominio, ''));
  if (enMapa.toSorted().join() !== paginas.toSorted().join()) falla('/sitemap.xml', 'does not list exactly the pages');
  await Promise.all([...new Set([...dentro].map((u) => u.split('#')[0]))].map(async (u) => { const r = await fetch(u); if (r.status !== 200) falla('link', `${r.status} ${u}`); }));
  for (const u of dentro) {
    const { pathname, hash } = new URL(u);
    if (hash && !vistas.get(pathname)?.ids.includes(decodeURIComponent(hash.slice(1)))) falla('link', `nowhere to land: ${u}`);
  }
  if ((await fetch(`${sitio.url}/esto-no-existe`)).status !== 404) falla('404', 'an unknown address does not answer 404');
  await p.cerrar();

  // 3. Theme: changes, is remembered on the next page, and goes back to following the system.
  const t = await chrome.pagina({ tema: 'light' });
  await t.ir(`${sitio.url}/`, 100);
  const fondo = () => t.valor('getComputedStyle(document.documentElement).backgroundColor');
  const claro = await fondo();
  await t.valor('document.querySelector("[data-tema]").click()');
  const oscuro = await fondo();
  await t.ir(`${sitio.url}/proyectos/eco/`, 100);
  if (claro === oscuro || (await fondo()) !== oscuro) falla('theme', 'is not remembered');
  await t.valor('document.querySelector("[data-tema]").click()');
  if ((await fondo()) !== claro || (await t.valor('localStorage.getItem("tema")')) !== null) falla('theme', 'does not go back to the system');

  await todosLosTamanos;

  // 4. Without a connection: what was seen still opens, and the rest says so.
  // Only here, where the server can be turned off: the worker keeps its own connection to a published site.
  if (fuera) {
    if (!(await t.valor('isSecureContext'))) falla('https', 'the certificate is not valid');
  } else {
    await t.ir(`${sitio.url}/`, 0);
    for (let i = 0; i < 80 && !(await t.valor('!!navigator.serviceWorker.controller')); i++) await esperar(100);
    if (!(await t.valor('!!navigator.serviceWorker.controller'))) falla('offline', 'the worker never starts');
    await t.ir(`${sitio.url}/proyectos/unho/`, 300);
    const sinRed = (offline) => t.mandar('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await sinRed(true);
    sitio.cerrar();
    for (const [ruta, texto] of [['/', textos.es.h1], ['/proyectos/unho/', 'Unho'], ['/proyectos/stock/', textos.es.sinRed.titulo], ['/en/projects/stock/', textos.en.sinRed.titulo]]) {
      await t.ir(sitio.url + ruta, 200);
      const h1 = await t.valor('document.querySelector("h1")?.textContent ?? ""');
      if (h1 !== texto) falla('offline', `${ruta} shows «${h1}»`);
    }
  }
  await t.cerrar();
} finally { await chrome.cerrar(); sitio.cerrar(); }

console.log(fallos.length ? `${fallos.length} problems:\n- ${[...new Set(fallos)].join('\n- ')}` : `All good: ${paginas.length} pages at 5 sizes, links, search data, theme${fuera ? '' : ' and offline'}.`);
process.exitCode = fallos.length ? 1 : 0;
