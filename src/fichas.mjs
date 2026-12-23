// A project is one text file. This reads them, forgiving about accents, capitals and order, and
// says which ones are ready. What is not ready is never published: it goes to `pendientes`.
//
//   contenido/proyectos/<slug>.md      written here (English, optional: contenido/proyectos/en/<slug>.md)
//   contenido/traidos/<slug>.md        brought from a repository marked «porfolio» by scripts/traer.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CONTENIDO = join(dirname(fileURLToPath(import.meta.url)), '../contenido');

export const clave = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[¿?:*]/g, '').trim();
export const aSlug = (s) => clave(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const SECCIONES = {
  que: ['que es', 'what it is'],
  problema: ['que problema resuelve', 'problema', 'what problem it solves', 'problem'],
  funciones: ['que se puede hacer', 'funciones', 'what you can do with it', 'features'],
  yo: ['que hago yo', 'que hice yo', 'que he hecho yo', 'mi parte', 'what i do', 'what i did'],
  situacion: ['como esta', 'situacion', 'where it stands'],
};
const ESTADOS = {
  marcha: ['en marcha', 'en produccion', 'publicado', 'funcionando'],
  pruebas: ['en pruebas', 'pruebas', 'en desarrollo'],
  hecho: ['terminado', 'hecho', 'acabado'],
};
const TIPOS = {
  negocio: 'BusinessApplication', estudios: 'EducationalApplication', dinero: 'FinanceApplication', utilidad: 'UtilitiesApplication',
  juego: 'GameApplication', salud: 'HealthApplication', diseno: 'DesignApplication', programacion: 'DeveloperApplication',
};
const cual = (mapa, valor) => Object.keys(mapa).find((k) => mapa[k].includes(clave(valor ?? '')));
const si = (v) => ['si', 'yes', 'true'].includes(clave(v ?? ''));

// `clave: valor` lines until the first heading; from there on, one block of text per heading.
export function leer(texto) {
  const datos = {};
  const partes = {};
  let actual = null;
  for (const linea of texto.replace(/^\uFEFF/, '').replaceAll('\r', '').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const titulo = linea.match(/^#{1,6}\s+(.+)/);
    if (titulo) { actual = cual(SECCIONES, titulo[1]) ?? `otra:${titulo[1].trim()}`; partes[actual] = []; continue; }
    if (actual) { partes[actual].push(linea.replaceAll('**', '').trim()); continue; }
    const par = linea.match(/^\s*([^:|]{2,30}):\s*(.*?)\s*$/);
    if (par?.[2]) (datos[clave(par[1])] ??= []).push(par[2].replace(/^(["'])(.*)\1$/, '$2'));
  }
  const parrafos = (l = []) => l.join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  return {
    datos,
    que: parrafos(partes.que),
    problema: parrafos(partes.problema).join(' '),
    yo: parrafos(partes.yo).join(' '),
    situacion: parrafos(partes.situacion).join(' '),
    funciones: (partes.funciones ?? []).map((l) => l.replace(/^[-*•]\s*/, '')).filter(Boolean),
    otras: Object.keys(partes).filter((k) => k.startsWith('otra:')).map((k) => k.slice(5)),
  };
}

const enDos = (v) => { const [a, ...b] = v.split('|'); return [a.trim(), b.join('|').trim()]; };
const lista = (v) => v?.join(',').split(',').map((x) => x.trim()).filter(Boolean);
const recortar = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/[\s,.;:]+\S*$/, '')}…`);

function idioma(f, nombre) {
  const uno = (k) => f.datos[k]?.[0];
  const frase = uno('frase') ?? uno('phrase');
  return {
    frase, pie: uno('pie') ?? uno('caption'), que: f.que, problema: f.problema, yo: f.yo, funciones: f.funciones, situacion: f.situacion,
    con: lista(f.datos.con ?? f.datos.with),
    descripcion: recortar(uno('descripcion') ?? uno('description') ?? `${nombre}: ${frase}. ${f.que[0] ?? f.problema}`, 160),
  };
}

// One file (and its English one, if any) into a project, or into the list of what it lacks.
export function ficha(slug, texto, textoEn, { imagenes = new Set(), prefijo = '' } = {}) {
  const f = leer(texto);
  const uno = (k) => f.datos[k]?.[0];
  const nombre = uno('nombre');
  const estado = cual(ESTADOS, uno('estado'));
  const falta = [
    !nombre && 'el nombre', !uno('frase') && 'la frase', !uno('estado') && 'el estado', !f.datos.con && 'con qué está hecho',
    !f.problema && '«Qué problema resuelve»', !f.yo && '«Qué hago yo»',
  ].filter(Boolean);
  const avisos = [];
  if (uno('estado') && !estado) falta.push(`un estado que conozca (pone «${uno('estado')}»; vale «en marcha», «en pruebas» o «terminado»)`);
  // Put away on purpose: it is not published, and nobody is reminded of it.
  const guardada = !!f.datos.publicar && !si(uno('publicar'));
  for (const o of f.otras) avisos.push(`no conozco el apartado «${o}» y no lo enseño`);

  const en = textoEn ? leer(textoEn) : null;
  const enlaces = [];
  for (const k of ['enlace', 'codigo']) {
    for (const v of f.datos[k] ?? []) {
      const [url, es] = enDos(v);
      if (!/^https:\/\/[^\s"<>]+$/.test(url)) { avisos.push(`el enlace «${url}» no empieza por https:// y no lo enseño`); continue; }
      const suyo = [...(en?.datos.enlace ?? []), ...(en?.datos.link ?? []), ...(en?.datos.codigo ?? []), ...(en?.datos.code ?? [])].map(enDos).find(([u]) => u === url)?.[1];
      enlaces.push({ url, codigo: k === 'codigo', es: es || (k === 'codigo' ? 'Ver el código' : `Abrir ${nombre}`), en: suyo || (k === 'codigo' ? 'See the code' : `Open ${nombre}`) });
    }
  }
  const capturas = [];
  for (const v of f.datos.imagen ?? []) {
    const [archivo, es] = enDos(v);
    const n = prefijo + archivo.split('/').at(-1);
    if (!es) { avisos.push(`a la imagen «${archivo}» le falta decir qué se ve, detrás de una barra: «${archivo} | qué se ve»`); continue; }
    if (!imagenes.has(n)) { avisos.push(`no encuentro la imagen «${archivo}»`); continue; }
    const suyo = [...(en?.datos.imagen ?? []), ...(en?.datos.image ?? [])].map(enDos).find(([a]) => a === archivo)?.[1];
    capturas.push({ fichero: n.replace(/\.\w+$/, ''), es, en: suyo || es });
  }
  const orden = Number(uno('orden'));
  return {
    slug, nombre: nombre ?? slug, falta, avisos, guardada,
    proyecto: falta.length || guardada ? null : {
      slug, nombre, estado, anio: uno('ano')?.match(/^[0-9]{4}/)?.[0] ?? '', actualizado: uno('actualizado')?.match(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)?.[0], categoria: TIPOS[clave(uno('tipo') ?? '')], web: clave(uno('para') ?? 'web') !== 'android',
      gratis: si(uno('gratis')), destacado: si(uno('destacado')), parteDe: uno('parte de'), azulejo: uno('azulejo'),
      orden: uno('orden') && Number.isFinite(orden) ? orden : Infinity,
      enlaces, capturas: capturas.length ? capturas : null,
      es: idioma(f, nombre), en: en && (en.datos.frase ?? en.datos.phrase) && en.problema && en.yo ? idioma(en, nombre) : null,
    },
  };
}

const textos = (carpeta) => (existsSync(carpeta) ? readdirSync(carpeta).filter((f) => f.endsWith('.md') && !f.startsWith('_')) : []);
const leerSi = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
export const imagenesDe = (carpeta) => (existsSync(carpeta) ? readdirSync(carpeta).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : []);

export function cargar(raiz = CONTENIDO) {
  const casa = join(raiz, 'proyectos');
  const fuera = join(raiz, 'traidos');
  const imagenes = new Set([...imagenesDe(join(raiz, 'imagenes')), ...imagenesDe(join(fuera, 'imagenes'))]);
  const leidas = [
    ...textos(casa).map((f) => ({ de: `contenido/proyectos/${f}`, ...ficha(aSlug(f.slice(0, -3)), readFileSync(join(casa, f), 'utf8'), leerSi(join(casa, 'en', f)), { imagenes }) })),
    ...textos(fuera).filter((f) => !f.endsWith('.en.md')).map((f) => {
      const slug = f.slice(0, -3);
      const texto = readFileSync(join(fuera, f), 'utf8');
      return { de: texto.match(/^<!-- From (\S+?):? /)?.[1] ?? f, traida: true, ...ficha(slug, texto, leerSi(join(fuera, `${slug}.en.md`)), { imagenes, prefijo: `${slug}-` }) };
    }),
  ];
  const vistos = new Set();
  for (const l of leidas) {
    if (vistos.has(l.slug)) { l.falta.push('un nombre distinto: ya hay otro proyecto que se llama igual'); l.proyecto = null; }
    vistos.add(l.slug);
  }
  const proyectos = leidas.filter((l) => l.proyecto).map((l) => l.proyecto)
    .sort((a, b) => (a.orden === b.orden ? b.anio.localeCompare(a.anio) || a.nombre.localeCompare(b.nombre, 'es') : a.orden - b.orden));
  const enlaces = JSON.parse(leerSi(join(raiz, 'enlaces.json')) ?? '{}');
  for (const p of proyectos) {
    p.parte = proyectos.find((q) => q !== p && p.parteDe && clave(q.nombre) === clave(p.parteDe))?.slug;
    // A link is shown once it has been seen to answer.
    for (const e of p.enlaces) e.activo = enlaces[e.url] === true;
  }
  return { proyectos, pendientes: leidas.filter((l) => !l.guardada && (l.falta.length || l.avisos.length)).map(({ de, nombre, falta, avisos, traida }) => ({ de, nombre, falta, avisos, traida: !!traida })) };
}

export const { proyectos, pendientes } = cargar();
