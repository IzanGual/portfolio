// Ona's server side, for real: PHP answering, and a pretend model that says what each case needs.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { llms } from './plantilla.mjs';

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
  const r = await fetch(`${url}/ona.php`, { method: 'POST', headers: { 'content-type': 'application/json', origin: url, ...cabeceras }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) });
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
  const f = join(estado, 'cuenta.json');
  const hoy = JSON.parse(readFileSync(f, 'utf8'));
  assert.ok(!JSON.stringify(hoy).includes('127.0.0.1') && !JSON.stringify(hoy).includes('hola'));
  writeFileSync(f, JSON.stringify({ ...hoy, dia: '2020-01-01', del_dia: 150 }));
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

test('failing on purpose does not open the tap: what was sent is spent', opciones, async () => {
  conLlave();
  dice = { estado: 200, cuerpo: { stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: '' }] } };
  const r = await Promise.all(Array.from({ length: 14 }, () => preguntar({ pregunta: 'piensa sin parar' })));
  assert.equal(recibido.length, 10);
  assert.equal(r.filter((x) => x.motivo === 'agotado').length, 4);
  conLlave({ por_dia: 3 });
  dice = { estado: 529, cuerpo: {} };
  for (let i = 0; i < 5; i++) await preguntar({ pregunta: 'hola' });
  assert.equal(recibido.length, 3);
});

test('the month has a limit that a new day does not lift, and a new month does', opciones, async () => {
  conLlave({ por_mes: 2 });
  for (let i = 0; i < 3; i++) await preguntar({ pregunta: 'hola' });
  assert.equal(recibido.length, 2);
  const f = join(estado, 'cuenta.json');
  const n = JSON.parse(readFileSync(f, 'utf8'));
  writeFileSync(f, JSON.stringify({ ...n, dia: '2020-01-01' }));
  assert.deepEqual(await preguntar({ pregunta: 'hola' }), { codigo: 200, quedan: 0, motivo: 'sin-ia' });
  writeFileSync(f, JSON.stringify({ ...n, dia: '2020-01-01', mes: '2020-01' }));
  assert.equal((await preguntar({ pregunta: 'hola' })).quedan, 1);
});

test('with a count it cannot read, she does not spend', opciones, async () => {
  conLlave();
  mkdirSync(estado, { recursive: true });
  writeFileSync(join(estado, 'cuenta.json'), '{"dia":"20');
  assert.deepEqual(await preguntar({ pregunta: 'hola' }), { codigo: 200, quedan: 0, motivo: 'sin-ia' });
  assert.equal(recibido.length, 0);
});

test('the worst month costs less than the 4 $ he said yes to', () => {
  const php = readFileSync(new URL('./ona.php', import.meta.url), 'utf8');
  const numero = (r) => Number(php.match(r)[1]);
  const porMes = numero(/'por_mes' => (\d+)/);
  // Claude Haiku 5.5, dollars per million tokens: 0.10 in (0.125 the first time, to remember it), 0.50 out.
  // Her instructions and data, at 3 bytes per token; a visitor's text, at the worst: one token per byte.
  const suyo = Buffer.byteLength(readFileSync(new URL('../contenido/ona.md', import.meta.url), 'utf8') + llms(true)) / 3;
  const pregunta = (suyo * 0.125 + numero(/MUCHO = (\d+)/) * 0.1 + numero(/'max_tokens' => (\d+)/) * 0.5) / 1e6;
  assert.ok(pregunta * porMes < 4, `${(pregunta * porMes).toFixed(2)} $`);
});

test('what is not a question from this page is turned away for free', opciones, async () => {
  conLlave();
  assert.equal((await preguntar({ pregunta: 'hola' }, { origin: 'https://otra.example' })).codigo, 403);
  assert.equal((await preguntar({ pregunta: 'hola' }, { origin: '' })).codigo, 403);
  assert.equal((await preguntar({ pregunta: 'hola', antes: [{ pregunta: 'x', respuesta: 'y'.repeat(7000) }] })).codigo, 400);
  assert.equal((await preguntar({ pregunta: 'hola' }, { 'sec-fetch-site': 'cross-site' })).codigo, 403);
  assert.equal((await preguntar('pregunta=hola', { 'content-type': 'text/plain' })).codigo, 403);
  for (const mala of ['', '   ', 'a'.repeat(301), 5, ['x'], null]) assert.equal((await preguntar({ pregunta: mala })).codigo, 400);
  assert.equal((await preguntar('{roto')).codigo, 400);
  assert.equal((await fetch(`${url}/ona.php`, { method: 'PUT' })).status, 405);
  assert.equal(recibido.length, 0);
  assert.equal((await cuantas()).quedan, 5);
  assert.ok(existsSync(web));
});
