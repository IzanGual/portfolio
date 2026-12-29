// The search that stands in for Ona: real questions, as people write them, and the part each one is after.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crear } from './buscar.js';
import { paraOna } from './plantilla.mjs';

const casos = {
  es: [
    ['¿Dónde ha trabajado Izan?', 'experiencia'], ['donde trabaja ahora', 'experiencia'], ['experiencia profesional', 'experiencia'], ['en que empresas ha estado', 'experiencia'], ['ha trabajado en mediamarkt?', 'experiencia'], ['experiensia', 'experiencia'],
    ['qué ha estudiado', 'estudios'], ['tiene carrera?', 'estudios'], ['que nota saco en el grado', 'estudios'], ['hizo algún curso de inteligencia artificial', 'estudios'],
    ['pásame su curriculum', 'cv'], ['descargar cv', 'cv'], ['curiculum', 'cv'],
    ['cómo puedo hablar con él', 'contacto'], ['cual es su telefono', 'contacto'], ['quiero contratarlo', 'contacto'], ['tiene whatsapp', 'contacto'], ['cuanto cobra', 'contacto'], ['está disponible para una entrevista?', 'contacto'], ['su correo', 'contacto'],
    ['¿Cómo usa la IA?', 'trabajo'], ['usa claude o chatgpt', 'trabajo'], ['que metodo sigue', 'trabajo'],
    ['qué lenguajes de programación sabe', 'con'], ['sabe react?', 'con'], ['tecnologias', 'con'], ['controla go y mongodb', 'con'],
    ['habla inglés', 'sobre'], ['de qué ciudad es', 'sobre'], ['hace algún deporte', 'sobre'],
    ['enseñame sus proyectos', 'proyectos'], ['que apps ha hecho', 'proyectos'],
    ['¿Qué es Unho?', 'unho'], ['unho', 'unho'], ['quien eres', 'ona'], ['app para apuntar gastos en pareja', 'eco'], ['algo para personas mayores', 'inicio'], ['estudiar derecho', 'onia'],
    ['turnos y fichar', 'personal'], ['para saber qué falta en el almacén de un restaurante', 'stock'], ['caterings', 'caterings'], ['proyecto final de grado', 'classbridge'],
  ],
  en: [
    ['Where has Izan worked?', 'experiencia'], ['work experience', 'experiencia'], ['what did he study', 'estudios'], ['resume pdf', 'cv'], ['how can I contact him', 'contacto'], ['is he available for hire', 'contacto'], ['How does he use AI?', 'trabajo'],
    ['what programming languages does he know', 'con'], ['does he speak english', 'sobre'], ['show me his apps', 'proyectos'], ['What is Unho?', 'unho'], ['track expenses as a couple', 'eco'], ['phone for elderly people', 'inicio'], ['law student', 'onia'],
  ],
};
const activo = { foto: '/x.webp' };

for (const lang of ['es', 'en']) {
  test(`finds what is asked for (${lang})`, () => {
    const buscar = crear(paraOna(lang, activo));
    const mal = casos[lang].map(([q, id]) => [q, id, buscar(q)]).filter(([, id, r]) => !r.includes(id));
    assert.deepEqual(mal, []);
  });
}

test('says nothing when the question is about something else', () => {
  const buscar = crear(paraOna('es', activo));
  for (const q of ['hola', 'capital de Francia', 'receta de paella', 'asdfgh', '', '😀']) assert.deepEqual(buscar(q), [], q);
});
