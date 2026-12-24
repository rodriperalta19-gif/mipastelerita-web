// Servidor local de desarrollo: archivos estáticos de /public + funciones de /api.
// Vive en scripts/ a propósito: si está en la raíz, Vercel lo detecta como app
// de servidor y manda todo el tráfico a esa función en producción (ver vercel.json).
// En producción este trabajo lo hace Vercel.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 3000;

const API_ROUTES = {
  '/api/catalog': '../api/catalog.js',
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
};

function sendText(res, status, text) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end(text);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return sendText(res, 400, 'Solicitud inválida');
  }

  try {
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      const loader = API_ROUTES[pathname.replace(/\/+$/, '')];
      if (!loader) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.end(JSON.stringify({ ok: false, error: 'Ruta de API no encontrada.' }));
      }
      const mod = await import(loader);
      return await mod.default(req, res);
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const filePath = path.resolve(PUBLIC_DIR, relative);
    if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
      return sendText(res, 403, 'Prohibido');
    }

    let data;
    try {
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) throw Object.assign(new Error('Is a directory'), { code: 'ENOENT' });
      data = await fs.readFile(filePath);
    } catch {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end('<!doctype html><meta charset="utf-8"><title>404</title><h1>Página no encontrada</h1><p><a href="/">Volver al inicio</a></p>');
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');

    // Rango de bytes: necesario para que el video se pueda adelantar o retroceder.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      const total = data.length;
      let start = range[1] ? Number(range[1]) : total - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : total - 1;
      start = Math.max(0, start);
      end = Math.min(total - 1, end);
      if (start > end) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${total}`);
        return res.end();
      }
      res.statusCode = 206;
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', end - start + 1);
      return res.end(data.subarray(start, end + 1));
    }
    res.setHeader('Accept-Ranges', 'bytes');
    res.end(data);
  } catch (error) {
    console.error('[server] Error:', error);
    if (!res.headersSent) sendText(res, 500, 'Error interno del servidor');
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Mi Pastelerita · desarrollo local en http://${HOST}:${PORT}`);
});
