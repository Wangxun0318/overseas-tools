#!/usr/bin/env node
/**
 * Builds/syncs static assets into dist/ for Cloudflare Pages deployment
 * without clearing tracked dist/robots.txt and dist/sitemap.xml.
 *
 * Flags:
 *   --static-only   Only sync non-index/src static assets (404, pages, icons, og-image)
 *                   so git stays clean if Cloudflare build command adds index.html + src/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const STATIC_ASSETS = [
  '404.html',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'og-image.png',
  'about/index.html',
  'privacy/index.html',
  'contact/index.html',
];

async function copyFileEnsureDir(srcRel) {
  const srcPath = path.join(ROOT_DIR, srcRel);
  const destPath = path.join(DIST_DIR, srcRel);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.copyFile(srcPath, destPath);
}

async function copyDirRecursive(srcDir, destDir) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function main() {
  const staticOnly = process.argv.includes('--static-only');
  await fs.mkdir(DIST_DIR, { recursive: true });

  for (const rel of STATIC_ASSETS) {
    await copyFileEnsureDir(rel);
  }

  if (!staticOnly) {
    await copyFileEnsureDir('index.html');
    await copyDirRecursive(path.join(ROOT_DIR, 'src'), path.join(DIST_DIR, 'src'));
  }

  console.log(
    staticOnly
      ? 'Synced static pages, icons, and OG image into dist/.'
      : 'Built complete static bundle into dist/ (preserving robots.txt and sitemap.xml).',
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
