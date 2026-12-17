import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const HTML_PATH = path.join(ROOT_DIR, 'index.html');

function normalizeText(htmlFragment) {
  return htmlFragment
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function readPngDimensions(buf) {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  assert.equal(buf[0], 0x89);
  assert.equal(buf[1], 0x50);
  assert.equal(buf[2], 0x4e);
  assert.equal(buf[3], 0x47);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('index.html meets SEO, privacy, icon, OG, and PRD static HTML requirements', async () => {
  const html = await fs.readFile(HTML_PATH, 'utf8');

  // Exact page title and H1
  assert.match(html, /<title>YouTube Money Calculator – Shorts &amp; Long Videos<\/title>/);
  assert.match(html, /<h1[^>]*>YouTube Money Calculator – Shorts &amp; Long Videos<\/h1>/);

  // Target search query answered in readable HTML
  assert.match(html, /How many views per video do I need to reach my monthly goal\?/);

  // Official YouTube RPM documentation link
  assert.match(html, /https:\/\/support\.google\.com\/youtube\/answer\/9314357\?hl=en/);

  // Required action buttons
  assert.match(html, />Try example<\/button>/);
  assert.match(html, />Reset<\/button>/);

  // V1.1 default toggles in HTML: Long checked, Shorts unchecked
  assert.match(html, /<input type="checkbox" id="long-enabled"[^>]*\bchecked\b/);
  const shortsInputMatch = html.match(/<input[^>]*id="shorts-enabled"[^>]*>/);
  assert.ok(shortsInputMatch, '#shorts-enabled input must exist');
  assert.doesNotMatch(shortsInputMatch[0], /\bchecked\b/);

  // GSC verification, canonical, icons, OG & Twitter image tags
  assert.ok(
    html.includes('<meta name="google-site-verification" content="1-YEs2G_6lY5m6pqp5QgT2oGRB7sE2hGSmK7MBbLRug" />'),
  );
  assert.ok(html.includes('<link rel="canonical" href="https://creatorcalc-a3j.pages.dev/">'));
  assert.ok(html.includes('<link rel="icon" href="/favicon.ico" sizes="any">'));
  assert.ok(html.includes('<link rel="icon" href="/favicon.svg" type="image/svg+xml">'));
  assert.ok(html.includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png">'));
  assert.ok(html.includes('<meta property="og:url" content="https://creatorcalc-a3j.pages.dev/">'));
  assert.ok(html.includes('<meta property="og:image" content="https://creatorcalc-a3j.pages.dev/og-image.png">'));
  assert.ok(html.includes('<meta name="twitter:image" content="https://creatorcalc-a3j.pages.dev/og-image.png">'));

  // Pages injects the beacon at deployment only.
  assert.match(html, /Cloudflare Web Analytics/);
  assert.doesNotMatch(html, /zero external scripts|Data Never Saved/i);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:\/\//i);
  for (const link of html.match(/<link[^>]*>/gi) ?? []) {
    if (/rel=["']stylesheet["']/i.test(link)) assert.doesNotMatch(link, /href=["']https?:/i);
  }

  // Does not request a YouTube channel URL
  assert.doesNotMatch(html, /type=["']url["']/i);

  // Valid JSON-LD structured data
  const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch, 'JSON-LD script block must exist');
  const parsed = JSON.parse(jsonLdMatch[1]);
  assert.equal(parsed['@context'], 'https://schema.org');
  assert.ok(Array.isArray(parsed['@graph']));
});

test('BUG-002 regression: visible FAQ formula explanation includes multiplying gap by 1,000', async () => {
  const html = await fs.readFile(HTML_PATH, 'utf8');
  const faqSectionMatch = html.match(/<article[^>]*class="info-card faq-card"[^>]*>([\s\S]*?)<\/article>/);
  assert.ok(faqSectionMatch, 'Visible FAQ section must exist');
  assert.match(faqSectionMatch[1], /multiplies it by 1,000 and divides by your chosen format's RPM/i);
});

test('V1.1 FAQ consistency: all 5 visible FAQ questions and answers match JSON-LD FAQPage 1-to-1', async () => {
  const html = await fs.readFile(HTML_PATH, 'utf8');

  // Parse JSON-LD FAQPage
  const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch);
  const parsed = JSON.parse(jsonLdMatch[1]);
  const faqNode = parsed['@graph'].find((item) => item['@type'] === 'FAQPage');
  assert.ok(faqNode, 'JSON-LD FAQPage must exist');
  const jsonLdItems = faqNode.mainEntity.map((q) => ({
    question: normalizeText(q.name),
    answer: normalizeText(q.acceptedAnswer.text),
  }));

  // Parse visible .faq-item blocks
  const faqSectionMatch = html.match(/<article[^>]*class="info-card faq-card"[^>]*>([\s\S]*?)<\/article>/);
  assert.ok(faqSectionMatch);
  const itemMatches = [...faqSectionMatch[1].matchAll(/<div class="faq-item">([\s\S]*?)<\/div>/g)];
  const visibleItems = itemMatches.map((m) => {
    const block = m[1];
    const h3 = block.match(/<h3>([\s\S]*?)<\/h3>/);
    assert.ok(h3, 'Each .faq-item must contain an <h3>');
    const paragraphs = [...block.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => normalizeText(p[1]));
    return {
      question: normalizeText(h3[1]),
      answer: paragraphs.join(' '),
    };
  });

  assert.equal(jsonLdItems.length, 5, 'JSON-LD FAQPage must contain all 5 consolidated questions');
  assert.equal(visibleItems.length, 5, 'Visible FAQ section must contain all 5 consolidated questions');
  assert.deepEqual(visibleItems, jsonLdItems);
});

test('OPT-001 regression: mobile floating revenue summary bar and detailed results anchor exist', async () => {
  const html = await fs.readFile(HTML_PATH, 'utf8');
  assert.match(html, /id="detailed-results"/);
  assert.match(html, /id="mobile-sticky-summary"/);
  assert.match(html, /id="mobile-sticky-summary-btn"/);
  assert.match(html, /id="mobile-summary-total"/);
});

test('V1.1 standalone pages (/about/, /privacy/, /contact/, 404.html) have unique SEO tags and honest content', async () => {
  const publishedPages = [
    { rel: 'index.html', url: 'https://creatorcalc-a3j.pages.dev/' },
    { rel: 'about/index.html', url: 'https://creatorcalc-a3j.pages.dev/about/' },
    { rel: 'privacy/index.html', url: 'https://creatorcalc-a3j.pages.dev/privacy/' },
    { rel: 'contact/index.html', url: 'https://creatorcalc-a3j.pages.dev/contact/' },
  ];

  const titles = new Set();
  const descriptions = new Set();

  for (const page of publishedPages) {
    const html = await fs.readFile(path.join(ROOT_DIR, page.rel), 'utf8');
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
    const descMatch = html.match(/<meta\s+name="description"\s+content="([\s\S]*?)"\s*\/?>/);
    assert.ok(titleMatch, `${page.rel} must have <title>`);
    assert.ok(descMatch, `${page.rel} must have meta description`);
    titles.add(titleMatch[1].trim());
    descriptions.add(descMatch[1].trim());

    assert.ok(html.includes(`<link rel="canonical" href="${page.url}">`), `${page.rel} canonical mismatch`);
    assert.ok(html.includes(`<meta property="og:url" content="${page.url}">`), `${page.rel} og:url mismatch`);
    assert.ok(html.includes('<meta property="og:image" content="https://creatorcalc-a3j.pages.dev/og-image.png">'));
    assert.ok(html.includes('<link rel="icon" href="/favicon.ico" sizes="any">'));
    assert.ok(html.includes('<link rel="icon" href="/favicon.svg" type="image/svg+xml">'));
    assert.ok(html.includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png">'));

    // Footer navigation present on every page
    assert.match(html, /href="\/about\/"/);
    assert.match(html, /href="\/privacy\/"/);
    assert.match(html, /href="\/contact\/"/);
  }

  assert.equal(titles.size, publishedPages.length, 'Every page must have a unique <title>');
  assert.equal(descriptions.size, publishedPages.length, 'Every page must have a unique meta description');

  // Privacy page explicitly discloses Cloudflare Web Analytics
  const privacyHtml = await fs.readFile(path.join(ROOT_DIR, 'privacy/index.html'), 'utf8');
  assert.match(privacyHtml, /Cloudflare Web Analytics/);

  // Check that the email link matches the address visible to visitors.
  const contactHtml = await fs.readFile(path.join(ROOT_DIR, 'contact/index.html'), 'utf8');
  assert.match(contactHtml, /href="mailto:([^"\s]+@[^"\s]+)"[^>]*>\1<\/a>/i);
  assert.equal(await fs.readFile(path.join(ROOT_DIR, 'dist/contact/index.html'), 'utf8'), contactHtml);
  assert.doesNotMatch(contactHtml, /coming soon|@example\.com|@creatorcalc/i);

  // 404.html has noindex, return-to-home link, and NO redirect to /
  const notFoundHtml = await fs.readFile(path.join(ROOT_DIR, '404.html'), 'utf8');
  assert.match(notFoundHtml, /<meta name="robots" content="noindex, follow">/);
  assert.match(notFoundHtml, /href="\/"[^>]*>Back to Calculator<\/a>/);
  assert.doesNotMatch(notFoundHtml, /http-equiv=["']refresh["']|window\.location/i);
});

test('V1.1 sitemap.xml and static deployment assets in dist/ are complete and valid', async () => {
  const sitemap = await fs.readFile(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
  for (const url of [
    'https://creatorcalc-a3j.pages.dev/',
    'https://creatorcalc-a3j.pages.dev/about/',
    'https://creatorcalc-a3j.pages.dev/privacy/',
    'https://creatorcalc-a3j.pages.dev/contact/',
  ]) {
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `sitemap.xml missing ${url}`);
  }
  assert.match(sitemap, /<lastmod>2026-12-16<\/lastmod>/);
  assert.doesNotMatch(sitemap, /404\.html/);

  // Verify icons, OG image, and mirrored dist/ static files
  const mirroredFiles = [
    '404.html',
    'favicon.ico',
    'favicon.svg',
    'apple-touch-icon.png',
    'og-image.png',
    'about/index.html',
    'privacy/index.html',
    'contact/index.html',
  ];

  for (const rel of mirroredFiles) {
    const rootBuf = await fs.readFile(path.join(ROOT_DIR, rel));
    const distBuf = await fs.readFile(path.join(DIST_DIR, rel));
    assert.ok(rootBuf.length > 0, `${rel} must be non-empty`);
    assert.ok(rootBuf.equals(distBuf), `dist/${rel} must stay in sync with ${rel}`);
  }

  // Binary format & dimension checks
  const icoBuf = await fs.readFile(path.join(DIST_DIR, 'favicon.ico'));
  assert.equal(icoBuf.readUInt16LE(0), 0);
  assert.equal(icoBuf.readUInt16LE(2), 1); // ICO type
  assert.ok(icoBuf.readUInt16LE(4) >= 2, 'favicon.ico should contain multiple icon sizes');

  const appleDims = readPngDimensions(await fs.readFile(path.join(DIST_DIR, 'apple-touch-icon.png')));
  assert.deepEqual(appleDims, { width: 180, height: 180 });

  const ogDims = readPngDimensions(await fs.readFile(path.join(DIST_DIR, 'og-image.png')));
  assert.deepEqual(ogDims, { width: 1200, height: 630 });
});
