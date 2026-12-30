import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const headers = readFileSync(new URL('./_headers', import.meta.url), 'utf8');

for (const [name, value] of [
  ['canonical URL', '<link rel="canonical" href="https://techbuddys.org/">'],
  ['favicon', '<link rel="icon" type="image/png" href="favicon.png">'],
  ['Open Graph image', '<meta property="og:image" content="https://techbuddys.org/mosaic-social.png">'],
  ['Twitter card', '<meta name="twitter:card" content="summary_large_image">'],
  ['Twitter title', '<meta name="twitter:title" content="Tech Buddys">'],
  ['Twitter description', '<meta name="twitter:description" content="Something better is coming.">'],
]) {
  assert.ok(html.includes(value), `missing ${name}`);
}

for (const header of [
  'Strict-Transport-Security:',
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy:',
  'Permissions-Policy:',
  'Content-Security-Policy:',
]) {
  assert.ok(headers.includes(header), `missing ${header}`);
}

console.log('PASS: canonical, favicon, social metadata, and deployment security headers are present.');
