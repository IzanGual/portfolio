// Brings what lives outside this repository, so that building needs no connection afterwards:
//  1. The project file of every public repository of his marked with the topic «porfolio».
//  2. Whether each outside link answers. A link nobody has seen answer is not shown.
// If GitHub fails, it stops without touching anything: no project disappears because of a bad night.
//   npm run traer                    on this computer it also names the marked private ones, only on screen
//   npm run traer -- --lista x.md    writes what is missing, for the notice on GitHub
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { persona } from '../contenido/sitio.mjs';
import { curriculo } from '../src/curriculo.mjs';
import { aSlug, cargar, CONTENIDO, leer } from '../src/fichas.mjs';

const MARCA = 'porfolio';
const DUENO = new URL(persona.github).pathname.slice(1);
const enActions = !!process.env.GITHUB_ACTIONS;
const llave = process.env.GITHUB_TOKEN ?? (() => {
  try { return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
})();

async function github(ruta, crudo) {
  const r = await fetch(`https://api.github.com/${ruta}`, {
    signal: AbortSignal.timeout(30000),
    headers: { accept: crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(llave && { authorization: `Bearer ${llave}` }) },
  });
  if (!r.ok) throw new Error(`GitHub answers ${r.status} to ${ruta}`);
  return crudo ? Buffer.from(await r.arrayBuffer()) : r.json();
}

// ---------------------------------------------------------------- Marked repositories
const repos = [];
for (let n = 1; ; n++) {
  const tanda = await github(!enActions && llave ? `user/repos?affiliation=owner&per_page=100&page=${n}` : `users/${DUENO}/repos?type=owner&per_page=100&page=${n}`);
  repos.push(...tanda);
  if (tanda.length < 100) break;
}
const marcados = repos.filter((r) => r.owner.login === DUENO && r.topics?.includes(MARCA));
const porCompletar = [];
const nuevos = join(CONTENIDO, '.traidos');
rmSync(nuevos, { recursive: true, force: true });
mkdirSync(join(nuevos, 'imagenes'), { recursive: true });

for (const r of marcados) {
  if (r.private) { console.log(`PRIVATE, not published: ${r.name}`); continue; }
  const raiz = await github(`repos/${r.full_name}/contents/`);
  const fichero = (en) => raiz.find((f) => f.type === 'file' && (en ? /^porfolio\.en\.md$/i : /^porfolio\.md$/i).test(f.name));
  if (!fichero(false)) {
    porCompletar.push({ nombre: r.name, de: r.html_url, falta: ['el fichero `porfolio.md` en su primera carpeta'], avisos: [] });
    continue;
  }
  const texto = (await github(`repos/${r.full_name}/contents/${encodeURIComponent(fichero(false).name)}`, true)).toString('utf8');
  const { datos } = leer(texto);
  // What GitHub already knows does not have to be written again.
  const lenguajes = datos.con ? null : Object.keys(await github(`repos/${r.full_name}/languages`)).slice(0, 5).join(', ');
  const sabido = [
    ['nombre', !datos.nombre && r.name], ['frase', !datos.frase && r.description], ['año', !datos.ano && r.created_at.slice(0, 4)], ['con', lenguajes],
    ['actualizado', (await github(`repos/${r.full_name}/commits?per_page=1&path=${encodeURIComponent(fichero(false).name)}`))[0]?.commit.committer.date.slice(0, 10)],
    ['enlace', !datos.enlace && /^https:\/\//.test(r.homepage ?? '') && r.homepage], ['código', !datos.codigo && r.html_url],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const slug = aSlug(datos.nombre?.[0] ?? r.name);
  if (existsSync(join(nuevos, `${slug}.md`))) { porCompletar.push({ nombre: r.name, de: r.html_url, falta: ['un nombre distinto: ya hay otro igual'], avisos: [] }); continue; }
  writeFileSync(join(nuevos, `${slug}.md`), `<!-- From ${r.html_url}: change it there. -->\n${sabido.map((l) => `${l}\n`).join('')}${texto.replaceAll('\r', '')}`);
  if (fichero(true)) writeFileSync(join(nuevos, `${slug}.en.md`), (await github(`repos/${r.full_name}/contents/${encodeURIComponent(fichero(true).name)}`, true)).toString('utf8').replaceAll('\r', ''));
  for (const v of datos.imagen ?? []) {
    const ruta = v.split('|')[0].trim().replace(/^\.?\//, '');
    const nombre = ruta.split('/').at(-1);
    if (ruta.includes('..') || !/^[\p{L}\p{N}_. -]+\.(png|jpe?g|webp)$/iu.test(nombre)) continue;
    try {
      const imagen = await github(`repos/${r.full_name}/contents/${ruta.split('/').map(encodeURIComponent).join('/')}`, true);
      if (imagen.length < 15e6) writeFileSync(join(nuevos, 'imagenes', `${slug}-${nombre}`), imagen);
    } catch (e) { if (!/ 404 /.test(e.message)) throw e; } // a missing picture is told in the list, further down
  }
  console.log(`marked: ${r.name} → ${slug}`);
}
rmSync(join(CONTENIDO, 'traidos'), { recursive: true, force: true });
if (marcados.some((r) => !r.private)) renameSync(nuevos, join(CONTENIDO, 'traidos')); else rmSync(nuevos, { recursive: true, force: true });

// ---------------------------------------------------------------- Outside links
const fichero = join(CONTENIDO, 'enlaces.json');
const antes = existsSync(fichero) ? JSON.parse(readFileSync(fichero, 'utf8')) : {};
const { proyectos, pendientes } = cargar();
async function responde(url) {
  let estado;
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 1500));
    try { estado = (await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0' } })).status; } catch (e) { estado = e.cause?.code ?? e.name; }
    if (estado < 500) break;
  }
  if (estado < 400 || [401, 403, 405, 429, 999].includes(estado)) return [estado, true]; // alive, though it may turn robots away
  if (estado < 500 || ['ENOTFOUND', 'CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT'].includes(estado)) return [estado, false];
  return [estado, antes[url] === true]; // a stumble does not change what was known
}
const urls = [...new Set(proyectos.flatMap((p) => p.enlaces.map((e) => e.url)))].sort();
const ahora = {};
await Promise.all(urls.map(async (u) => { const [estado, vivo] = await responde(u); ahora[u] = vivo; console.log(`${vivo ? 'shown ' : 'hidden'} ${estado} ${u}`); }));
writeFileSync(fichero, `${JSON.stringify(Object.fromEntries(urls.map((u) => [u, ahora[u]])), null, 1)}\n`);

// ---------------------------------------------------------------- What is missing
const todo = [...porCompletar, ...pendientes, ...(curriculo.avisos.length ? [{ nombre: 'Tu experiencia', de: 'contenido/cv.md', falta: [], avisos: curriculo.avisos }] : [])];
for (const p of todo) console.log(`${p.falta.length ? 'NOT PUBLISHED' : 'note'} ${p.nombre} (${p.de}): ${[...p.falta.map((f) => `le falta ${f}`), ...p.avisos].join('; ')}`);
const lista = process.argv.indexOf('--lista');
if (lista > 0) {
  const linea = (p) => `- **${p.nombre}** (${p.de.startsWith('http') ? p.de : `\`${p.de}\``})\n${[...p.falta.map((f) => `  - Le falta ${f}.`), ...p.avisos.map((a) => `  - Aviso: ${a}.`)].join('\n')}`;
  const [sin, con] = [todo.filter((p) => p.falta.length), todo.filter((p) => !p.falta.length)];
  writeFileSync(process.argv[lista + 1], [
    sin.length && `**Sin publicar**, hasta que se complete:\n\n${sin.map(linea).join('\n')}`,
    con.length && `**Publicados, con algo que mirar:**\n\n${con.map(linea).join('\n')}`,
  ].filter(Boolean).join('\n\n'));
}
