// Opens every page the way people will (small phone, phone, tablet, computer; light and dark) and
// fails on anything that should not reach them. `npm run comprobar -- https://izangual.de` checks a published site.
import { persona, textos } from '../contenido/sitio.mjs';
import { curriculo } from '../src/curriculo.mjs';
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

// Ona's window, and what is inside it.
const abrirOna = async (p, donde) => {
  await p.valor(`((b) => { b.focus(); b.click(); })(document.querySelector('${donde}'))`);
  await p.hasta('document.querySelector(".ona")?.open && document.querySelectorAll(".turno").length');
};
const preguntarle = async (p, texto) => {
  const habia = await p.valor('document.querySelectorAll(".turno--ona:not(.turno--espera)").length');
  await p.valor('document.querySelector(".escribir textarea").focus()');
  await p.mandar('Input.insertText', { text: texto });
  await p.tecla('Enter', 13);
  await p.hasta(`document.querySelectorAll(".turno--ona:not(.turno--espera)").length > ${habia} && !document.querySelector(".turno--espera")`);
};
const ultimo = (p, que = 'e.innerText') => p.valor(`((e)=>${que})([...document.querySelectorAll('.turno--ona')].at(-1))`);

async function mirarOna() {
  // The CVs: there, PDFs, and one page long. While they are switched off, nobody can get them.
  for (const l of ['es', 'en']) {
    const r = await fetch(sitio.url + textos[l].cv.fichero);
    if (!curriculo.publicar) { if (r.status !== 404) falla('cv', `${l} can be downloaded, and it is switched off`); continue; }
    const pdf = Buffer.from(await r.arrayBuffer()).toString('latin1');
    if (r.status !== 200 || !r.headers.get('content-type')?.includes('pdf') || !pdf.startsWith('%PDF')) falla('cv', `${l} is not there`);
    else if (pdf.match(/\/Type \/Page\b/g).length !== 1) falla('cv', `${l} takes more than one page`);
  }
  // A published site answers for itself, and asking there would spend a visitor's questions.
  if (fuera) {
    const r = await fetch(`${sitio.url}/ona.php`);
    if (!r.headers.get('content-type')?.includes('json')) return falla('ona', 'the server does not run her file');
    const { quedan, motivo } = await r.json();
    return `, Ona ${quedan > 0 ? `with AI (${quedan} questions left)` : motivo === 'agotado' ? 'with AI (none left today)' : 'without AI, only searching'}`;
  }

  await Promise.all([[320, 568, 'light', 'es'], [375, 812, 'dark', 'en'], [1280, 800, 'light', 'es']].map(async ([ancho, alto, tema, l]) => {
    const donde = `ona @${ancho} ${tema}`;
    const p = await chrome.pagina({ ancho, alto, tema, escala: 1 });
    await p.ir(sitio.url + textos[l].inicio, 60);
    // No AI: the examples and the search still take people there.
    await abrirOna(p, '.mando--ona');
    if (!(await p.valor('document.querySelector(".turno").innerText')).startsWith(textos[l].ona.holaSinIa.slice(0, 20))) falla(donde, 'does not say that she cannot talk now');
    for (const m of await p.valor(`(${examen})()`)) falla(donde, m);
    await preguntarle(p, l === 'es' ? 'pasame su curiculum' : 'his resume please');
    if (!(await ultimo(p, 'e.querySelector(".cosa")?.href'))?.endsWith(curriculo.publicar ? textos[l].cv.fichero : '#experiencia')) falla(donde, 'does not find the CV');
    await preguntarle(p, l === 'es' ? 'receta de paella' : 'paella recipe');
    if (!(await ultimo(p)).startsWith(textos[l].ona.nada.slice(0, 20))) falla(donde, 'does not say when she finds nothing');
    for (const m of await p.valor(`(${examen})()`)) falla(donde, m);
    // The phone's keyboard takes half the screen, and the conversation still has to be seen.
    if (ancho < 768) {
      const queda = await p.valor(`(() => { const v = document.querySelector('.ona'); v.style.setProperty('--alto', '${Math.round(alto * 0.55)}px'); const h = document.querySelector('.charla').clientHeight; v.style.removeProperty('--alto'); return h; })()`);
      if (queda < 110) falla(donde, `the keyboard leaves ${queda} px to read`);
    }
    await p.tecla('Escape', 27);
    if (await p.valor('document.querySelector(".ona").open')) falla(donde, 'Escape does not close her');
    if (!(await p.valor('document.activeElement.matches(".mando--ona")'))) falla(donde, 'the focus does not go back to the button');
    for (const e of p.errores) falla(donde, e);
    await p.cerrar();
  }));

  // With AI: five questions, and then she says goodbye and still helps to look.
  let quedan = 5;
  const recibidas = [];
  const conIa = await servir({ ona: (q) => {
    if (!q) return quedan ? { quedan, tope: 5 } : { quedan, tope: 5, motivo: 'agotado' };
    recibidas.push(q);
    if (recibidas.length === 2) return { quedan, motivo: 'fallo' };
    quedan--;
    return { texto: `Respuesta <img src=x onerror=alert(1)> ${recibidas.length}`, piezas: ['unho', 'inventada'], quedan, tope: 5 };
  } });
  try {
    const p = await chrome.pagina({ ancho: 375, alto: 812, escala: 1 });
    await p.ir(`${conIa.url}/proyectos/ona/`, 60);
    await abrirOna(p, 'main [data-ona]');
    if (!(await p.valor('document.querySelector(".cuenta").innerText')).includes('5')) falla('ona', 'does not say from the start how many questions there are');
    for (let i = 1; i <= 6; i++) {
      await preguntarle(p, `¿Qué es Unho? ${i}`);
      if (i === 1) {
        if (!(await ultimo(p)).includes('<img src=x') || await p.valor('!!document.querySelector(".turno img[src=x]")')) falla('ona', 'an answer is not treated as plain text');
        if ((await ultimo(p, 'e.querySelectorAll(".cosa").length')) !== 1) falla('ona', 'shows a piece that does not exist');
        if (!(await p.valor('document.querySelector(".cuenta b").textContent')).includes('4')) falla('ona', 'does not say how many are left');
        for (const m of await p.valor(`(${examen})()`)) falla('ona', m);
      }
      if (i === 2 && !(await ultimo(p)).startsWith(textos.es.ona.fallo.slice(0, 15))) falla('ona', 'a failure is not explained');
    }
    if (recibidas[2].antes.length !== 1 || recibidas[5].antes.length !== 2) falla('ona', 'does not remember the last questions');
    if (!(await ultimo(p)).startsWith(textos.es.ona.agotado.slice(0, 20))) falla('ona', 'does not say that there are no questions left');
    await preguntarle(p, 'su linkedin');
    if (recibidas.length !== 6) falla('ona', 'asks again with no questions left');
    if (!(await ultimo(p, '[...e.querySelectorAll("a")].map((a)=>a.href).join()')).includes('linkedin')) falla('ona', 'does not help to look with no questions left');
    // All but the greeting, which is not said twice.
    const dichas = await p.valor('document.querySelectorAll(".turno").length');
    await p.valor('[...document.querySelectorAll(".cosa[href^=\'/\']")].at(-1).click()');
    await esperar(400);
    await abrirOna(p, '[data-ona]');
    if ((await p.valor('document.querySelectorAll(".turno").length')) !== dichas - 1) falla('ona', 'forgets the conversation on the next page');
    for (const e of p.errores) falla('ona', e);
    await p.cerrar();
  } finally { conIa.cerrar(); }

  // With no script there is nothing to press.
  const p = await chrome.pagina({ ancho: 375 });
  await p.mandar('Emulation.setScriptExecutionDisabled', { value: true });
  await p.ir(`${sitio.url}/`, 60);
  if (await p.valor('[...document.querySelectorAll("[data-ona], .pregunta")].some((e) => e.checkVisibility())')) falla('ona', 'can be pressed without scripts');
  await p.cerrar();
  return '';
}

const chrome = await abrirNavegador();
let deOna = '';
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

  const suOna = mirarOna();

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
    if (ruta !== '/' && ruta !== '/en/') continue;
    // His number, and the CV either to download or switched off, never something in between.
    const whatsapp = c.enlaces.filter((u) => u.startsWith('https://wa.me/')).map((u) => new URL(u).pathname.slice(1));
    if (whatsapp.join() !== (persona.telefono ?? '').replace(/[^0-9]/g, '')) falla(ruta, `WhatsApp goes to «${whatsapp}»`);
    const [bajar, apagados, sueltos] = await p.valor(`['a[download]', '[aria-disabled="true"]', '[aria-disabled="true"][href], a:not([href]):not([aria-disabled])'].map((q) => document.querySelectorAll(q).length)`);
    if (sueltos || (curriculo.publicar ? !bajar || apagados : bajar || !apagados)) falla(ruta, `CV: ${bajar} to download, ${apagados} switched off, ${sueltos} halfway`);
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
  deOna = await suOna ?? '';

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

console.log(fallos.length ? `${fallos.length} problems:\n- ${[...new Set(fallos)].join('\n- ')}` : `All good: ${paginas.length} pages at 5 sizes, links, search data, CV, theme${fuera ? deOna : ', Ona and offline'}.`);
process.exitCode = fallos.length ? 1 : 0;
