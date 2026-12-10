// Servidor local. Entrega a pasta dist/ (site na raiz e app em /app/): nenhum dado de saúde passa por aqui.
// Rode antes `npm run construir`, ou use `npm start`, que já faz isso.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist'), porta = +process.env.PORT || 8420;
const tipos = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.webmanifest':'application/manifest+json',
  '.woff2':'font/woff2', '.webp':'image/webp', '.jpg':'image/jpeg', '.txt':'text/plain; charset=utf-8' };
http.createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x'); let p = decodeURIComponent(u.pathname);
    // /app sem barra vira /app/, para os caminhos relativos do app funcionarem.
    if (p === '/app') { r.writeHead(301, { location:'/app/' + u.search + u.hash }); return r.end(); }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(raiz, path.normalize(p)); if (!f.startsWith(raiz + path.sep)) throw 0;
    const b = await fs.readFile(f); r.writeHead(200, { 'content-type':tipos[path.extname(f)] || 'application/octet-stream', 'cache-control':'no-cache' }); r.end(b);
  } catch { r.writeHead(404, { 'content-type':'text/plain; charset=utf-8' }); r.end('Não encontrado'); }
}).listen(porta, () => {
  console.log(`\nTrégua no computador:\n  site: http://localhost:${porta}/\n  app:  http://localhost:${porta}/app/`);
  for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`No celular (mesmo Wi-Fi): http://${l.address}:${porta}/app/`);
});
