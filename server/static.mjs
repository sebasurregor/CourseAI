/*
 * Archivos estáticos de la academia. Solo se sirven index.html y la carpeta assets/.
 * Nunca se exponen .env, server/, docs/, backup/, .git ni otros archivos del repositorio.
 */
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import path from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm', '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8'
};

const pageCsp = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
  "connect-src 'self'", "frame-src 'self'", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'",
  "form-action 'self'", "frame-ancestors 'none'"
].join('; ');

export function resolveStatic(root, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded === '/' || decoded === '/index.html') return {file: path.join(root, 'index.html'), page: true};
  if (!decoded.startsWith('/assets/') || decoded.includes('\0')) return null;
  const parts = decoded.slice(1).split('/');
  if (parts.some(part => part === '' || part === '.' || part === '..' || part.startsWith('.'))) return null;
  const file = path.join(root, ...parts);
  const assets = path.join(root, 'assets') + path.sep;
  if (!file.startsWith(assets) || !Object.hasOwn(types, path.extname(file).toLowerCase())) return null;
  return {file, page: false};
}

export async function serveStatic(req, res, root, pathname) {
  const target = resolveStatic(root, pathname);
  if (!target) return false;
  let info;
  try {
    info = await stat(target.file);
    if (!info.isFile()) return false;
  } catch {
    return false;
  }
  const etag = '"' + info.size.toString(36) + '-' + Math.round(info.mtimeMs).toString(36) + '"';
  const headers = {
    'Content-Type': types[path.extname(target.file).toLowerCase()],
    'Cache-Control': 'no-cache',
    ETag: etag
  };
  if (target.page) headers['Content-Security-Policy'] = pageCsp;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    res.end();
    return true;
  }
  headers['Content-Length'] = info.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  createReadStream(target.file).on('error', () => res.destroy()).pipe(res);
  return true;
}
