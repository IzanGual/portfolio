import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curriculo, curriculum, enIngles } from './curriculo.mjs';

const ES = `<!-- publicar: sí -->
publicar: no
puesto: Desarrollador

# Experiencia

## Jefe de taller
donde: Taller Nuevo
cuando: Desde marzo de 2027

Lo que hago: arreglar cosas.
Y más cosas.

## Aprendiz
donde: Taller Viejo
cuando: Enero de 2025 - marzo de 2027
otro oficio: sí

Aprender.

# Estudios

## Mecánica
donde: Instituto
cuando: 2023 – 2025

Con buena nota.

# Idiomas

Español.
`;
const EN = '# Experience\n\n## Apprentice\ndonde: taller viejo\n\nLearning.\n\n# Studies\n\n## Mechanics\ndonde: Instituto\n\nGood marks.\n';

test('reads his career, whatever the line endings, capitals, accents and heading levels', () => {
  for (const texto of [ES, ES.replaceAll('\n', '\r\n'), ES.replaceAll('# ', '## '), ES.replace('# Experiencia', '# EXPERIENCIA').replaceAll('donde:', 'Dónde:')]) {
    const { es, publicar } = curriculum(texto, EN);
    assert.equal(publicar, false);
    assert.deepEqual(es.experiencia[0], { titulo: 'Jefe de taller', donde: 'Taller Nuevo', cuando: 'Desde marzo de 2027', texto: 'Lo que hago: arreglar cosas. Y más cosas.', otro: false, sigue: true });
    assert.deepEqual([es.experiencia[1].cuando, es.experiencia[1].otro, es.experiencia[1].sigue], ['Enero de 2025 – marzo de 2027', true, false]);
    assert.equal(es.estudios[0].texto, 'Con buena nota.');
    assert.equal(es.idiomas, 'Español.');
  }
});

test('a new job with no English yet is shown in Spanish there, and told', () => {
  const { en, avisos } = curriculum(ES, EN);
  assert.deepEqual([en.experiencia[0].titulo, en.experiencia[0].lang, en.experiencia[0].cuando], ['Jefe de taller', 'es', 'Since March 2027']);
  assert.deepEqual([en.experiencia[1].titulo, en.experiencia[1].lang, en.experiencia[1].cuando], ['Apprentice', undefined, 'January 2025 – March 2027']);
  assert.equal(en.estudios[0].titulo, 'Mechanics');
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /«Jefe de taller» no está en inglés/);
});

test('an entry with something missing is left out and told, and no jobs at all stops everything', () => {
  const { es, avisos } = curriculum(ES.replace('donde: Taller Nuevo\n', ''), EN);
  assert.deepEqual(es.experiencia.map((e) => e.titulo), ['Aprendiz']);
  assert.match(avisos[0], /a «Jefe de taller» le falta la línea «donde:»/);
  assert.throws(() => curriculum('puesto: Nada\n'), /no encuentro ningún trabajo/);
});

test('dates in English', () => {
  assert.equal(enIngles('Enero – octubre de 2026'), 'January – October 2026');
  assert.equal(enIngles('Octubre de 2026 – ahora'), 'October 2026 – now');
  assert.equal(enIngles('Marzo de 2020 – la actualidad'), 'March 2020 – now');
  assert.equal(enIngles('2023 – 2025'), '2023 – 2025');
});

test('the real one is complete in both languages', () => {
  assert.deepEqual(curriculo.avisos, []);
  for (const l of ['es', 'en']) for (const k of ['puesto', 'lugar', 'perfil', 'tecnologias', 'idiomas', 'otros']) assert.ok(curriculo[l][k], `${l} ${k}`);
});
