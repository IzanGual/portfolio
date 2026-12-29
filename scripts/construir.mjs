// Builds the whole site into `dist/`: plain files, ready for any web server.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buscadores, DOMINIO, ACTUALIZADO, persona, textos } from '../contenido/sitio.mjs';
import { curriculo } from '../src/curriculo.mjs';
import { pendientes, proyectos } from '../src/fichas.mjs';
import { fondo, marca, pieza } from '../src/motivos.mjs';
import { casa, guionCabeza, llms, paraOna, proyecto, suelta, urlProyecto } from '../src/plantilla.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'dist');
const de = (...p) => join(RAIZ, ...p);
const huella = (x) => createHash('sha256').update(x).digest('hex').slice(0, 10);
const poner = (ruta, contenido) => {
  const f = join(DIST, ruta);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, contenido);
};
const conHuella = (carpeta, nombre, contenido) => {
  const punto = nombre.lastIndexOf('.');
  const url = `/${carpeta}/${nombre.slice(0, punto)}.${huella(contenido)}${nombre.slice(punto)}`;
  poner(url, contenido);
  return url;
};

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST);
for (const c of ['og', 'iconos', ...(curriculo.publicar ? ['cv'] : [])]) if (existsSync(de('publico', c))) cpSync(de('publico', c), join(DIST, c), { recursive: true });
if (existsSync(de('publico/favicon.ico'))) cpSync(de('publico/favicon.ico'), join(DIST, 'favicon.ico'));
poner('iconos/marca.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${marca}</svg>`);

// ---------------------------------------------------------------- Assets, named by their content
const imagenes = {};
for (const f of readdirSync(de('publico/img'))) imagenes[f] = conHuella('img', f, readFileSync(de('publico/img', f)));
const medidas = JSON.parse(readFileSync(de('publico/medidas.json'), 'utf8'));
// A picture is shown once `npm run imagenes` has prepared it: smaller, and without the data a phone hides in a photo.
for (const p of proyectos) {
  p.capturas = p.capturas?.filter((c) => medidas[c.fichero] && imagenes[`${c.fichero}-grande.webp`]) ?? null;
  if (!p.capturas?.length) p.capturas = null;
}

const fuente = conHuella('a', 'atkinson.woff2', readFileSync(de('node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')));
const porPieza = proyectos.map(({ slug }) => `[data-pieza="${slug}"]{--pieza:${fondo(slug)}}[data-pieza="${slug}"]>.dibujo{view-transition-name:pieza-${slug}}`).join('\n');
const css = readFileSync(de('src/estilos.css'), 'utf8').replace('__FUENTE__', fuente).replace('/* __PIEZAS__ */', porPieza)
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n+/g, '\n').trim();
const estilos = conHuella('a', 'estilos.css', css);

// Ona: the chat, the search it falls back on, and what it can show in each language. Loaded the first time it is opened.
const foto = imagenes['izan.webp'];
const partes = Object.fromEntries(['es', 'en'].map((l) => [l, paraOna(l, { foto })]));
const deOna = Object.fromEntries(['es', 'en'].map((l) => [l, conHuella('a', `ona-${l}.json`, JSON.stringify({ t: textos[l].ona, dibujo: pieza('ona'), partes: partes[l] }))]));
const buscar = conHuella('a', 'buscar.js', readFileSync(de('src/buscar.js')));
const ona = conHuella('a', 'ona.js', readFileSync(de('src/ona.js'), 'utf8').replace('__BUSCAR__', buscar).replace("'__DATOS__'", JSON.stringify(deOna)));
const guion = conHuella('a', 'app.js', readFileSync(de('src/app.js'), 'utf8').replace('__ONA__', ona));

const permiso = (guion) => `'sha256-${createHash('sha256').update(guion).digest('base64')}'`;
const adelantar = JSON.stringify({ prefetch: [{ where: { href_matches: '/*' }, eagerness: 'moderate' }] });
const activo = {
  estilos, guion, fuente,
  foto,
  captura: (n, tamano) => imagenes[`${n}-${tamano}.webp`],
  medida: (n) => medidas[n],
  tarjeta: (n, lang) => (existsSync(de(`publico/og/${n}.png`)) ? n : `${lang}-inicio-web`),
  adelantar,
  csp: [
    "default-src 'none'", `script-src 'self' ${permiso(guionCabeza)} ${permiso(adelantar)}`,
    "style-src 'self'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
  ].join('; '),
};

// ---------------------------------------------------------------- Pages
const fecha = (...rutas) => {
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...rutas], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || ACTUALIZADO; } catch { return ACTUALIZADO; }
};
const deCasa = [fecha('contenido'), ...proyectos.map((p) => p.actualizado ?? '')].sort().at(-1);
const paginas = [];
for (const lang of ['es', 'en']) {
  const t = textos[lang];
  poner(`${t.inicio}index.html`, casa(lang, activo));
  paginas.push({ es: '/', en: '/en/', ruta: t.inicio, dia: deCasa });
  for (const p of proyectos.filter((x) => x[lang])) {
    poner(`${urlProyecto(p, lang)}index.html`, proyecto(p, lang, activo));
    const f = `${lang === 'en' ? 'en/' : ''}${p.slug}`;
    paginas.push({ es: urlProyecto(p, 'es'), en: p.en && urlProyecto(p, 'en'), ruta: urlProyecto(p, lang), dia: p.actualizado ?? fecha(`contenido/proyectos/${f}.md`) });
  }
}
poner('404.html', suelta('noEncontrada', 'es', activo));
poner('sin-conexion.html', suelta('sinRed', 'es', activo));
poner('en/offline.html', suelta('sinRed', 'en', activo));

// ---------------------------------------------------------------- Install
const manifiesto = (lang) => {
  const t = textos[lang];
  return JSON.stringify({
    id: '/', name: `${persona.nombre}: ${t.proyectosTitulo.toLowerCase()}`, short_name: persona.nombre, description: t.descripcion, lang,
    start_url: t.inicio, scope: '/', display: 'standalone', background_color: '#f4f7fa', theme_color: '#f4f7fa', categories: ['portfolio', 'productivity'],
    icons: [
      { src: '/iconos/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/iconos/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/iconos/512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/iconos/marca.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    screenshots: [
      { src: `/iconos/movil-${lang}.png`, sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: t.titulo },
      { src: `/iconos/ancha-${lang}.png`, sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: t.titulo },
    ],
  }, null, 1);
};
poner('manifest.webmanifest', manifiesto('es'));
poner('en/manifest.webmanifest', manifiesto('en'));

// ---------------------------------------------------------------- Search engines and assistants
poner('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paginas.map((p) => `<url><loc>${DOMINIO}${p.ruta}</loc><lastmod>${p.dia}</lastmod><xhtml:link rel="alternate" hreflang="es" href="${DOMINIO}${p.es}"/>${p.en ? `<xhtml:link rel="alternate" hreflang="en" href="${DOMINIO}${p.en}"/>` : ''}<xhtml:link rel="alternate" hreflang="x-default" href="${DOMINIO}${p.es}"/></url>`).join('\n')}
</urlset>
`);
poner('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${DOMINIO}/sitemap.xml\n`);
poner(`${buscadores.google}.html`, `google-site-verification: ${buscadores.google}.html`);
poner(`${buscadores.indexnow}.txt`, buscadores.indexnow);
poner('llms.txt', llms(false));
poner('llms-full.txt', llms(true));
poner('.htaccess', readFileSync(de('src/htaccess'), 'utf8'));

// ---------------------------------------------------------------- Ona's answers: the one thing that runs on the server
const enPhp = (s) => `'${s.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const encargo = readFileSync(de('contenido/ona.md'), 'utf8').replace('{{piezas}}', partes.es.map((p) => `- ${p.id}: ${p.nombre || p.claves.split(' ').slice(0, 4).join(', ')}`).join('\n'));
poner('ona.php', readFileSync(de('src/ona.php'), 'utf8').replace("'__ENCARGO__'", () => enPhp(encargo.trim())).replace("'__PIEZAS__'", () => enPhp(partes.es.map((p) => p.id).join(','))));

// ---------------------------------------------------------------- Service worker: its version is the site's
const primero = ['/', '/en/', '/sin-conexion.html', '/en/offline.html', estilos, guion, fuente, foto, ona, buscar, ...Object.values(deOna), '/iconos/marca.svg'];
const todo = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort();
const version = huella(todo.map((f) => huella(readFileSync(f))).join());
poner('sw.js', readFileSync(de('src/sw.js'), 'utf8').replace('__VERSION__', version).replace('__PRIMERO__', JSON.stringify(primero)));

for (const a of curriculo.avisos) console.log(`note contenido/cv.md: ${a}`);
const peso = (ruta) => (readFileSync(join(DIST, ruta)).length / 1024).toFixed(1);
for (const p of pendientes) console.log(`${p.falta.length ? 'NOT PUBLISHED' : 'note'} ${p.de}: ${[...(p.falta.length ? [`le falta ${p.falta.join(', ')}`] : []), ...p.avisos].join('; ')}`);
console.log(`${proyectos.length} projects, ${paginas.length} pages, version ${version}. Home ${peso('index.html')} KB, styles ${peso(estilos)} KB, script ${peso(guion)} KB.`);
