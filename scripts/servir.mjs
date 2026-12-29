// Serves `dist/` on this computer, the way a plain web server would. `npm run dev` also rebuilds on save.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, watch } from 'node:fs';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.pdf': 'application/pdf',
};

// `ona` stands in for `ona.php`, which needs PHP: it gets the question (nothing when only counting) and returns the answer.
export function servir({ puerto = 0, carpeta = join(RAIZ, 'dist'), propio, ona } = {}) {
  const servidor = createServer(async (req, res) => {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ona && ruta === '/ona.php') {
      let s = '';
      for await (const d of req) s += d;
      return res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(ona(s ? JSON.parse(s) : undefined)));
    }
    const extra = propio?.(ruta);
    if (extra) return res.writeHead(200, { 'content-type': TIPOS['.html'] }).end(extra);
    let f = join(carpeta, ruta);
    if (!f.startsWith(carpeta)) return res.writeHead(400).end();
    if (existsSync(f) && statSync(f).isDirectory()) {
      if (!ruta.endsWith('/')) return res.writeHead(301, { location: `${ruta}/` }).end();
      f = join(f, 'index.html');
    }
    const esta = existsSync(f);
    if (!esta) f = join(carpeta, '404.html');
    res.writeHead(esta ? 200 : 404, { 'content-type': TIPOS[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(readFileSync(f));
  });
  return new Promise((ok) => servidor.listen(puerto, () => ok({
    url: `http://localhost:${servidor.address().port}`,
    cerrar: () => { servidor.closeAllConnections(); servidor.close(); },
  })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const construir = () => { try { execFileSync(process.execPath, [join(RAIZ, 'scripts/construir.mjs')], { stdio: 'inherit' }); } catch { /* the error is already on screen */ } };
  construir();
  let reloj;
  for (const c of ['src', 'contenido', 'publico']) watch(join(RAIZ, c), { recursive: true }, () => { clearTimeout(reloj); reloj = setTimeout(construir, 150); });
  console.log((await servir({ puerto: Number(process.env.PORT ?? 4300) })).url);
}
