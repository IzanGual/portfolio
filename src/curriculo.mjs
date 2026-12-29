// His career, written once. The home page, the printed CV and what Ona knows all come from it.
//
//   contenido/cv.md      in Spanish, with the dates and whether the PDF can be downloaded
//   contenido/cv.en.md   the same entries in English, paired by «donde»
//
// Like the project files, it forgives accents, capitals and heading levels. An entry with something
// missing is left out and told; an entry with no English is shown in Spanish.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { clave, CONTENIDO } from './fichas.mjs';

const SECCIONES = {
  perfil: ['perfil', 'profile'], experiencia: ['experiencia', 'experience'], estudios: ['estudios', 'studies'],
  tecnologias: ['tecnologias', 'technologies'], idiomas: ['idiomas', 'languages'], otros: ['otros', 'other'],
};
const LINEAS = { donde: 'donde', cuando: 'cuando', 'otro oficio': 'otro' };
const MESES = {
  enero: 'January', febrero: 'February', marzo: 'March', abril: 'April', mayo: 'May', junio: 'June', julio: 'July', agosto: 'August',
  septiembre: 'September', octubre: 'October', noviembre: 'November', diciembre: 'December',
};
const PALABRAS = { ...MESES, desde: 'Since', de: '', del: '', ahora: 'now', hoy: 'now', actualidad: 'now', la: '' };

export const enIngles = (cuando) => cuando.replace(/\p{L}+/gu, (p) => PALABRAS[clave(p)] ?? p).replace(/ {2,}/g, ' ').trim();
const sigue = (cuando) => /^desde\b|\b(ahora|hoy|actualidad)$/.test(clave(cuando));
const si = (v) => ['si', 'yes'].includes(clave(v ?? ''));

function leer(texto) {
  const r = { datos: {}, experiencia: [], estudios: [] };
  let seccion;
  let donde = null; // the lines being filled: those of a section, or those of one entry
  for (const linea of texto.replace(/^\uFEFF/, '').replaceAll('\r', '').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const titulo = linea.match(/^#{1,6}\s+(.+?)\s*$/)?.[1];
    if (titulo) {
      const cual = Object.keys(SECCIONES).find((k) => SECCIONES[k].includes(clave(titulo)));
      if (cual) { seccion = cual; donde = Array.isArray(r[cual]) ? null : (r[cual] = { lineas: [] }); }
      else if (Array.isArray(r[seccion])) r[seccion].push(donde = { titulo, lineas: [] });
      continue;
    }
    const [, k, v] = linea.match(/^\s*([^:]{2,30}):\s*(.*?)\s*$/) ?? [];
    if (!seccion) { if (v) r.datos[clave(k)] = v; } else if (donde?.titulo && LINEAS[clave(k ?? '')]) donde[LINEAS[clave(k)]] = v; else donde?.lineas.push(linea);
  }
  const seguido = (l) => l.lineas.join(' ').replace(/\s+/g, ' ').trim();
  for (const k of ['perfil', 'tecnologias', 'idiomas', 'otros']) r[k] = r[k] ? seguido(r[k]) : '';
  for (const k of ['experiencia', 'estudios']) r[k] = r[k].map(({ lineas, ...e }) => ({ ...e, texto: seguido({ lineas }) }));
  return r;
}

export function curriculum(textoEs, textoEn = '') {
  const es = leer(textoEs);
  const en = leer(textoEn);
  const avisos = [];
  const deUno = (lista) => lista.flatMap((e) => {
    const falta = ['donde', 'cuando'].filter((k) => !e[k]);
    if (falta.length) { avisos.push(`a «${e.titulo}» le falta ${falta.map((k) => `la línea «${k}:»`).join(' y ')}, y mientras tanto no sale`); return []; }
    return [{ ...e, cuando: e.cuando.replace(/ - /g, ' – '), otro: si(e.otro), sigue: sigue(e.cuando) }];
  });
  // Two entries of the same place are paired in the order they come.
  const deDos = (lista, suyas) => {
    const quedan = [...suyas];
    return lista.map((e) => {
      const i = quedan.findIndex((x) => clave(x.donde ?? '') === clave(e.donde));
      const cuando = enIngles(e.cuando);
      if (i >= 0) { const [x] = quedan.splice(i, 1); return { ...e, titulo: x.titulo, texto: x.texto, cuando }; }
      avisos.push(`«${e.titulo}» no está en inglés (cv.en.md), y en esa versión sale en español`);
      return { ...e, cuando, lang: 'es' };
    });
  };
  const experiencia = deUno(es.experiencia);
  const estudios = deUno(es.estudios);
  if (!experiencia.length) throw new Error('contenido/cv.md: no encuentro ningún trabajo debajo de «# Experiencia»');
  const sueltos = (x) => ({ puesto: x.datos.puesto || es.datos.puesto, lugar: x.datos.lugar || es.datos.lugar, ...Object.fromEntries(['perfil', 'tecnologias', 'idiomas', 'otros'].map((k) => [k, x[k] || es[k]])) });
  return {
    publicar: si(es.datos.publicar),
    es: { ...sueltos(es), experiencia, estudios },
    en: { ...sueltos(en), experiencia: deDos(experiencia, en.experiencia), estudios: deDos(estudios, en.estudios) },
    avisos,
  };
}

const texto = (f) => (existsSync(join(CONTENIDO, f)) ? readFileSync(join(CONTENIDO, f), 'utf8') : '');
export const curriculo = curriculum(texto('cv.md'), texto('cv.en.md'));
