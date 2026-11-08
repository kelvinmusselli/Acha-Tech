// Servidor local para ver o painel: junta site/ com os dados de publish-demo/ (ou publish/).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
const dataDir = process.env.DATA_DIR ?? (existsSync('publish/data.enc.json') ? 'publish' : 'publish-demo');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const port = Number(process.env.PORT ?? 4173);
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = path === '/' ? 'index.html' : path.slice(1);
  const candidates = file === 'data.enc.json' ? [join(dataDir, file)] : [join('site', file)];
  for (const c of candidates) {
    try {
      const body = await readFile(c);
      res.writeHead(200, { 'content-type': types[extname(c)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      return res.end(body);
    } catch {}
  }
  res.writeHead(404).end('not found');
}).listen(port, () => console.log(`Painel em http://localhost:${port} (dados de ${dataDir}/)`));
