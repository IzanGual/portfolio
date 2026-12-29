// Tiny Chrome driver (DevTools protocol, no dependencies): used by the image and check scripts.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// Starts Chrome and waits for it to say where it listens. A busy machine can take long, and now and
// then Chrome never gets there: a second try with a clean profile is enough.
async function arrancar(intento = 1) {
  const perfil = mkdtempSync(join(tmpdir(), 'porfolio-'));
  const proceso = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' });
  const fichero = join(perfil, 'DevToolsActivePort');
  for (let i = 0; i < 300 && proceso.exitCode === null; i++) {
    const [puerto, ruta] = existsSync(fichero) ? readFileSync(fichero, 'utf8').trim().split('\n') : [];
    if (ruta) return { proceso, perfil, puerto, ruta };
    await esperar(100);
  }
  proceso.kill();
  if (intento < 3) return arrancar(intento + 1);
  throw new Error('Chrome does not start');
}

export async function abrirNavegador() {
  if (!CHROME) throw new Error('Chrome not found: set CHROME to its path');
  const { proceso, perfil, puerto, ruta } = await arrancar();
  const ws = new WebSocket(`ws://127.0.0.1:${puerto}${ruta}`);
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });

  let n = 0;
  const pendientes = new Map();
  const oyentes = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const p = pendientes.get(m.id);
      pendientes.delete(m.id);
      if (m.error) p.mal(new Error(m.error.message)); else p.ok(m.result);
    } else oyentes.get(m.sessionId)?.(m.method, m.params);
  };
  const mandar = (method, params = {}, sessionId) => new Promise((ok, mal) => {
    pendientes.set(++n, { ok, mal });
    ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });

  async function pagina({ ancho = 375, alto = 812, escala = 2, movil = ancho < 768, tema = 'light', quieto = true } = {}) {
    const { browserContextId } = await mandar('Target.createBrowserContext');
    const { targetId } = await mandar('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await mandar('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => mandar(m, p, sessionId);
    const errores = [];
    const peticiones = [];
    let cargada;
    oyentes.set(sessionId, (m, p) => {
      if (m === 'Page.loadEventFired') cargada?.();
      if (m === 'Runtime.exceptionThrown') errores.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errores.push(p.args.map((a) => a.value ?? a.description).join(' '));
      if (m === 'Log.entryAdded' && p.entry.level === 'error') errores.push(`${p.entry.text} ${p.entry.url ?? ''}`);
      if (m === 'Network.responseReceived') peticiones.push({ url: p.response.url, estado: p.response.status, tipo: p.type });
    });
    await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((d) => s(`${d}.enable`)));
    await s('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: escala, mobile: movil });
    if (movil) await s('Emulation.setTouchEmulationEnabled', { enabled: true });
    await s('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-color-scheme', value: tema },
      { name: 'prefers-reduced-motion', value: quieto ? 'reduce' : 'no-preference' },
    ] });
    return {
      errores, peticiones, mandar: s,
      async ir(url, pausa = 300) {
        const lista = new Promise((ok) => { cargada = ok; });
        await s('Page.navigate', { url });
        await Promise.race([lista, esperar(15000)]);
        await esperar(pausa);
      },
      async valor(expression) {
        const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      },
      // Waits until something is true on the page, instead of guessing how long it takes.
      async hasta(condicion, ms = 8000) {
        for (const fin = Date.now() + ms; Date.now() < fin; await esperar(40)) if (await this.valor(`!!(${condicion})`)) return;
        throw new Error(`never happens: ${condicion}`);
      },
      async tecla(key, codigo) {
        const t = { key, code: key, windowsVirtualKeyCode: codigo };
        await s('Input.dispatchKeyEvent', { type: 'keyDown', ...t, ...(key === 'Enter' && { text: '\r' }) });
        await s('Input.dispatchKeyEvent', { type: 'keyUp', ...t });
      },
      async foto({ entera = false, recorte } = {}) {
        const { data } = await s('Page.captureScreenshot', {
          format: 'png', captureBeyondViewport: entera,
          ...(recorte ? { clip: { scale: 1, ...recorte } } : {}),
        });
        return Buffer.from(data, 'base64');
      },
      // The dates Chrome writes inside are set still, so that the same page always gives the same file.
      async pdf() {
        const { data } = await s('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true, generateDocumentOutline: true });
        return Buffer.from(Buffer.from(data, 'base64').toString('latin1').replace(/\/(Creation|Mod)Date \(D:\d{14}/g, '/$1Date (D:20260101000000'), 'latin1');
      },
      cerrar: () => mandar('Target.disposeBrowserContext', { browserContextId }),
    };
  }

  return {
    pagina,
    async cerrar() {
      await mandar('Browser.close').catch(() => {});
      await Promise.race([new Promise((r) => proceso.on('exit', r)), esperar(3000)]);
      try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Windows may still hold it */ }
    },
  };
}

export { esperar };
