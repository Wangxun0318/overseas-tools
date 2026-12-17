#!/usr/bin/env node
/**
 * Zero-dependency static preview server for CreatorCalc.
 * - Serves clean directory routes (/about/, /privacy/, /contact/) with HTTP 200.
 * - Serves 404.html with HTTP 404 for all unknown paths (never redirects to /).
 * - Resolves /robots.txt and /sitemap.xml from dist/ when not present in root.
 *
 * Usage: node scripts/serve.mjs [port]
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

async function tryReadFile(filePath) {
  try {
    const stat = await fs.stat(filePath);
    if (stat.isFile()) {
      return await fs.readFile(filePath);
    }
    return null;
  } catch {
    return null;
  }
}

export async function handlePreviewRequest(req, res, rootDir = DEFAULT_ROOT_DIR) {
  const resolvedRoot = path.resolve(rootDir);
  const distDir = path.join(resolvedRoot, 'dist');

  try {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname;
    try {
      pathname = decodeURIComponent(reqUrl.pathname);
    } catch {
      pathname = reqUrl.pathname;
    }

    // Build candidate file paths in priority order
    const candidates = [];
    if (pathname === '/' || pathname === '') {
      candidates.push(path.join(resolvedRoot, 'index.html'));
    } else {
      const cleanRel = pathname.replace(/^\/+/, '');
      const directPath = path.resolve(resolvedRoot, cleanRel);
      if (directPath.startsWith(resolvedRoot)) {
        candidates.push(directPath);
        candidates.push(path.join(directPath, 'index.html'));
      }
      // Fallback to dist/ for tracked deployment-only files like robots.txt / sitemap.xml
      const distPath = path.resolve(distDir, cleanRel);
      if (distPath.startsWith(distDir)) {
        candidates.push(distPath);
      }
    }

    for (const candidate of candidates) {
      const data = await tryReadFile(candidate);
      if (data !== null) {
        const ext = path.extname(candidate).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        res.end(data);
        return;
      }
    }

    // Serve top-level 404.html with true HTTP 404 status (no redirect to /)
    const notFoundHtml =
      (await tryReadFile(path.join(resolvedRoot, '404.html'))) ||
      (await tryReadFile(path.join(distDir, '404.html')));

    if (notFoundHtml !== null) {
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(notFoundHtml);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
}

export function createPreviewServer(rootDir = DEFAULT_ROOT_DIR) {
  return http.createServer((req, res) => {
    handlePreviewRequest(req, res, rootDir);
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const PORT = Number(process.argv[2] || process.env.PORT || 4173);
  const HOST = process.env.HOST || '127.0.0.1';
  const server = createPreviewServer(DEFAULT_ROOT_DIR);
  server.listen(PORT, HOST, () => {
    console.log(`CreatorCalc local preview running at http://${HOST}:${PORT}/`);
  });
}
