import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { handlePreviewRequest } from '../scripts/serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function invokeHandler(urlPath) {
  let status = null;
  let headers = {};
  let body = Buffer.alloc(0);

  const req = { url: urlPath, method: 'GET' };
  const res = {
    writeHead(code, hdrs = {}) {
      status = code;
      headers = Object.fromEntries(
        Object.entries(hdrs).map(([k, v]) => [k.toLowerCase(), v]),
      );
    },
    end(payload) {
      if (Buffer.isBuffer(payload)) {
        body = payload;
      } else if (typeof payload === 'string') {
        body = Buffer.from(payload, 'utf8');
      }
    },
  };

  await handlePreviewRequest(req, res, ROOT_DIR);
  return { status, headers, body, text: body.toString('utf8') };
}

test('Local preview server serves valid pages with HTTP 200 and unknown paths with true HTTP 404', async () => {
  // Valid HTML pages
  for (const route of ['/', '/about/', '/privacy/', '/contact/']) {
    const res = await invokeHandler(route);
    assert.equal(res.status, 200, `${route} must return HTTP 200`);
    assert.match(res.headers['content-type'] || '', /text\/html/);
  }

  // Valid static assets & SEO files
  const assets = [
    ['/favicon.ico', /image\/x-icon/],
    ['/favicon.svg', /image\/svg\+xml/],
    ['/apple-touch-icon.png', /image\/png/],
    ['/og-image.png', /image\/png/],
    ['/robots.txt', /text\/plain/],
    ['/sitemap.xml', /application\/xml/],
  ];
  for (const [assetPath, mimeRegex] of assets) {
    const res = await invokeHandler(assetPath);
    assert.equal(res.status, 200, `${assetPath} must return HTTP 200`);
    assert.match(res.headers['content-type'] || '', mimeRegex);
    assert.ok(res.body.length > 0, `${assetPath} must have non-empty body`);
  }

  // Unknown paths must return HTTP 404 with 404.html (no redirect to /)
  for (const missing of ['/does-not-exist', '/deep/nested/unknown-page', '/random-path/']) {
    const res = await invokeHandler(missing);
    assert.equal(res.status, 404, `${missing} must return HTTP 404`);
    assert.equal(res.headers.location, undefined, `${missing} must NOT redirect`);
    assert.match(res.headers['content-type'] || '', /text\/html/);
    assert.match(res.text, /Page not found/);
    assert.match(res.text, /Back to Calculator/);
  }
});
