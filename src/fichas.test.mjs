import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { cargar, ficha } from './fichas.mjs';

const BUENA = 'Nombre: Radio\nFRASE: Oír la radio del pueblo\nEstado: En pruebas\ncon: PHP, MySQL\n\n## ¿Qué problema resuelve?\nNo se oía.\n\n## Que hago yo\nTodo.\n';

test('a complete file is a project, whatever its capitals, accents and line endings', () => {
  const { proyecto, falta } = ficha('radio', BUENA.replaceAll('\n', '\r\n'));
  assert.deepEqual(falta, []);
  assert.equal(proyecto.nombre, 'Radio');
  assert.equal(proyecto.estado, 'pruebas');
  assert.deepEqual(proyecto.es.con, ['PHP', 'MySQL']);
  assert.equal(proyecto.es.problema, 'No se oía.');
  assert.equal(proyecto.en, null);
});

test('an incomplete file is not published and says what it lacks', () => {
  const { proyecto, falta } = ficha('x', 'nombre: X\nfrase: \nestado: a medias\n');
  assert.equal(proyecto, null);
  assert.equal(falta.length, 5);
  assert.match(falta.join(), /la frase.*con qué está hecho.*problema.*hago yo.*a medias/);
});

test('a file put away is not published', () => {
  assert.equal(ficha('radio', `publicar: no\n${BUENA}`).proyecto, null);
});

test('odd links and lost pictures are left out and told', () => {
  const { proyecto, avisos } = ficha('radio', `enlace: javascript:alert(1)\nenlace: https://a.es | Abrir\nimagen: no-esta.png | Algo\nimagen: esta.png\nimagen: esta.png | Inicio\n${BUENA}`, null, { imagenes: new Set(['esta.png']) });
  assert.deepEqual(proyecto.enlaces.map((e) => [e.url, e.es]), [['https://a.es', 'Abrir']]);
  assert.deepEqual(proyecto.capturas, [{ fichero: 'esta', es: 'Inicio', en: 'Inicio' }]);
  assert.equal(avisos.length, 3);
});

test('two projects cannot share a name, and a link is shown only once it has answered', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'fichas-'));
  mkdirSync(join(raiz, 'proyectos'));
  mkdirSync(join(raiz, 'traidos'));
  const con = `enlace: https://a.es\nenlace: https://b.es\n${BUENA}`;
  writeFileSync(join(raiz, 'proyectos/radio.md'), con);
  writeFileSync(join(raiz, 'proyectos/_plantilla.md'), 'nombre: \n');
  writeFileSync(join(raiz, 'traidos/radio.md'), con);
  writeFileSync(join(raiz, 'enlaces.json'), '{"https://a.es": true}');
  const { proyectos, pendientes } = cargar(raiz);
  rmSync(raiz, { recursive: true });
  assert.equal(proyectos.length, 1);
  assert.deepEqual(proyectos[0].enlaces.map((e) => e.activo), [true, false]);
  assert.match(pendientes[0].falta[0], /ya hay otro/);
});
