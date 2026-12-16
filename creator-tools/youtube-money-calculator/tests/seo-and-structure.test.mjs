import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.resolve(__dirname, '../index.html');

test('index.html meets SEO, privacy, and PRD static HTML requirements', async () => {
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

  // Pages injects the beacon at deployment only.
  assert.match(html, /Cloudflare Web Analytics/);
  assert.doesNotMatch(html, /zero external scripts|Data Never Saved/i);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:\/\//i);
  for (const link of html.match(/<link[^>]*>/gi) ?? []) {
    if (/rel=["']stylesheet["']/i.test(link)) assert.doesNotMatch(link, /href=["']https?:/i);
  }
  assert.ok(html.includes('<link rel="canonical" href="https://creatorcalc-a3j.pages.dev/">'));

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

test('OPT-001 regression: mobile floating revenue summary bar and detailed results anchor exist', async () => {
  const html = await fs.readFile(HTML_PATH, 'utf8');
  assert.match(html, /id="detailed-results"/);
  assert.match(html, /id="mobile-sticky-summary"/);
  assert.match(html, /id="mobile-sticky-summary-btn"/);
  assert.match(html, /id="mobile-summary-total"/);
});
