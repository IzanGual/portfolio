// Opens every outside link of the site. A project link that already answers is turned on, and one
// that has stopped answering is turned off, so the site never shows a dead link.
//   npm run enlaces            looks and changes contenido/proyectos.mjs
//   npm run enlaces -- --mira  only looks; fails if a visible link is dead
import { readFileSync, writeFileSync } from 'node:fs';
import { persona } from '../contenido/sitio.mjs';
import { proyectos } from '../contenido/proyectos.mjs';

const mira = process.argv.includes('--mira');
const fichero = new URL('../contenido/proyectos.mjs', import.meta.url);
const responde = async (url) => {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0' } });
    return r.status;
  } catch (e) { return e.cause?.code ?? e.name; }
};

let texto = readFileSync(fichero, 'utf8');
let muertos = 0;
const lista = proyectos.flatMap((p) => p.enlaces.map((e) => ({ ...e, de: p.nombre })));
await Promise.all([...lista, { url: persona.github, activo: true, de: 'GitHub' }, { url: `${persona.github}/portfolio`, activo: true, de: 'This site' }].map(async (e) => {
  const estado = await responde(e.url);
  const vivo = estado === 200;
  console.log(`${vivo ? 'ok  ' : 'DEAD'} ${String(estado).padEnd(5)} ${e.activo ? 'shown ' : 'hidden'} ${e.de}: ${e.url}`);
  if (e.activo && !vivo) muertos++;
  if (!mira && vivo !== e.activo) texto = texto.replace(`{ url: '${e.url}', activo: ${e.activo}`, `{ url: '${e.url}', activo: ${vivo}`);
}));
// LinkedIn turns robots away (999), so its page can only be checked by opening it.
if (!mira) writeFileSync(fichero, texto);
if (mira && muertos) process.exitCode = 1;
