// Ona's server side, for real: PHP answering, and a pretend model that says what each case needs.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

const hayPhp = spawnSync('php', ['-v']).status === 0;
const opciones = { skip: !hayPhp && 'PHP is not installed' };
const casa = mkdtempSync(join(tmpdir(), 'ona-')).replaceAll('\\', '/');
const web = `${casa}/web`;
const estado = `${casa}/estado`;
const llave = `${casa}/ona-llave.php`;
let php; let modelo; let url;
let dice; // What the pretend model answers: { estado, cuerpo } or a text.
let recibido = [];

const contesta = (texto, mas = {}) => ({ estado: 200, cuerpo: { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: texto }], ...mas } });
const conLlave = (mas = {}) => {
  rmSync(estado, { recursive: true, force: true });
  recibido = [];
  dice = contesta('Hola.\n\nPIEZAS: cv');
  const c = { clave: 'de-mentira', url: `http://127.0.0.1:${modelo.address().port}/v1/messages`, estado, espera: 3, ...mas };
  writeFileSync(llave, `<?php return json_decode('${JSON.stringify(c)}', true);`);
};
const preguntar = async (cuerpo, cabeceras = {}) => {
  const r = await fetch(`${url}/ona.php`, { method: 'POST', headers: { 'content-type': 'application/json', ...cabeceras }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) });
  return { codigo: r.status, ...await r.json() };
};
const cuantas = async () => (await fetch(`${url}/ona.php`)).json();

before(async () => {
  if (!hayPhp) return;
  mkdirSync(web);
  const fuente = readFileSync(new URL('./ona.php', import.meta.url), 'utf8').replace("'__ENCARGO__'", "'ENCARGO DE PRUEBA'").replace("'__PIEZAS__'", "'cv,experiencia,contacto,unho'");
  writeFileSync(join(web, 'ona.php'), fuente);
  writeFileSync(join(web, 'llms-full.txt'), 'DATOS DE PRUEBA');
  modelo = createServer((req, res) => {
    let s = '';
    req.on('data', (d) => { s += d; }).on('end', () => {
      recibido.push({ cabeceras: req.headers, cuerpo: JSON.parse(s) });
      res.writeHead(dice.estado, { 'content-type': 'application/json' }).end(JSON.stringify(dice.cuerpo));
    });
  });
  await new Promise((ok) => modelo.listen(0, '127.0.0.1', ok));
  // A free port, asked for and given back.
  const puerto = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
  url = `http://127.0.0.1:${puerto}`;
  php = spawn('php', ['-S', `127.0.0.1:${puerto}`, '-t', web], { stdio: 'ignore' });
  for (let i = 0; i < 100; i++) { try { await fetch(`${url}/llms-full.txt`); return; } catch { await new Promise((ok) => { setTimeout(ok, 50); }); } }
  throw new Error('PHP does not start');
});
after(async () => {
  modelo?.close();
  if (php) { const fin = new Promise((ok) => { php.once('exit', ok); }); php.kill(); await fin; }
  rmSync(casa, { recursive: true, force: true, maxRetries: 5 });
});

test('with no key it says there is no AI', opciones, async () => {
  rmSync(llave, { force: true });
  assert.deepEqual(await cuantas(), { quedan: 0, motivo: 'sin-ia' });
  assert.deepEqual(await preguntar({ pregunta: 'hola' }), { codigo: 200, quedan: 0, motivo: 'sin-ia' });
});

test('answers, takes the pieces out of the text and sends what it should', opciones, async () => {
  conLlave();
  dice = contesta('Trabaja en **Marina d’Or**, mira [esto](https://malo.example).\n\nPIEZAS: experiencia, inventada, cv, contacto');
  const r = await preguntar({ pregunta: '¿Dónde trabaja?', antes: [{ pregunta: 'Hola', respuesta: 'Soy Ona.' }] });
  assert.deepEqual(r, { codigo: 200, texto: 'Trabaja en Marina d’Or, mira esto.', piezas: ['experiencia', 'cv'], quedan: 4, tope: 5 });
  const [{ cabeceras, cuerpo }] = recibido;
  assert.equal(cabeceras['x-api-key'], 'de-mentira');
  assert.equal(cuerpo.model, 'claude-haiku-5-5');
  assert.match(cuerpo.system[0].text, /ENCARGO DE PRUEBA[\s\S]*DATOS DE PRUEBA/);
  assert.deepEqual(cuerpo.messages.map((m) => [m.role, m.content]), [['user', 'Hola'], ['assistant', 'Soy Ona.'], ['user', '¿Dónde trabaja?']]);
});

test('five questions each, and not one more reaches the model', opciones, async () => {
  conLlave();
  assert.deepEqual(await cuantas(), { quedan: 5, tope: 5 });
  // All at once: the count cannot be skipped by hurrying.
  const r = await Promise.all(Array.from({ length: 8 }, () => preguntar({ pregunta: 'hola' })));
  assert.deepEqual(r.filter((x) => x.texto).map((x) => x.quedan).sort(), [0, 1, 2, 3, 4]);
  assert.equal(r.filter((x) => x.motivo === 'agotado').length, 3);
  assert.equal(recibido.length, 5);
  assert.deepEqual(await cuantas(), { quedan: 0, tope: 5, motivo: 'agotado' });
});

test('the whole day has a limit too', opciones, async () => {
  conLlave({ por_dia: 2 });
  assert.equal((await cuantas()).quedan, 2);
  await preguntar({ pregunta: 'una' });
  await preguntar({ pregunta: 'dos' });
  assert.deepEqual(await preguntar({ pregunta: 'tres' }), { codigo: 200, quedan: 0, motivo: 'sin-ia' });
  assert.equal(recibido.length, 2);
});

test('the count starts again each day, and keeps no address', opciones, async () => {
  conLlave();
  await preguntar({ pregunta: 'hola' });
  const f = join(estado, 'hoy.json');
  const hoy = JSON.parse(readFileSync(f, 'utf8'));
  assert.ok(!JSON.stringify(hoy).includes('127.0.0.1') && !JSON.stringify(hoy).includes('hola'));
  writeFileSync(f, JSON.stringify({ ...hoy, dia: '2020-01-01', total: 150 }));
  assert.equal((await cuantas()).quedan, 5);
});

test('a failure of the model does not cost a question', opciones, async () => {
  conLlave();
  for (const mal of [{ estado: 529, cuerpo: { error: { type: 'overloaded_error' } } }, { estado: 200, cuerpo: { stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: '' }] } }]) {
    dice = mal;
    assert.deepEqual(await preguntar({ pregunta: 'hola' }), { codigo: 503, quedan: 5, motivo: 'fallo' });
  }
  assert.equal((await cuantas()).quedan, 5);
});

test('what is not a question from this page is turned away for free', opciones, async () => {
  conLlave();
  assert.equal((await preguntar({ pregunta: 'hola' }, { 'sec-fetch-site': 'cross-site' })).codigo, 403);
  assert.equal((await preguntar('pregunta=hola', { 'content-type': 'text/plain' })).codigo, 403);
  for (const mala of ['', '   ', 'a'.repeat(301), 5, ['x'], null]) assert.equal((await preguntar({ pregunta: mala })).codigo, 400);
  assert.equal((await preguntar('{roto')).codigo, 400);
  assert.equal((await fetch(`${url}/ona.php`, { method: 'PUT' })).status, 405);
  assert.equal(recibido.length, 0);
  assert.equal((await cuantas()).quedan, 5);
  assert.ok(existsSync(web));
});
