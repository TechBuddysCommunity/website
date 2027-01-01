import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const headers = readFileSync(new URL('./_headers', import.meta.url), 'utf8');

for (const [name, pattern] of [
  ['canonical URL', /<link rel="canonical" href="https:\/\/techbuddys\.org\/">/],
  ['favicon', /<link rel="icon" href="mark\.png">/],
  ['Open Graph image', /<meta property="og:image" content="https:\/\/techbuddys\.org\/social\.png">/],
  ['Twitter card', /<meta name="twitter:card" content="summary_large_image">/],
  ['Twitter title', /<meta name="twitter:title" content="[^"]+">/],
  ['Twitter description', /<meta name="twitter:description" content="[^"]+">/],
]) {
  assert.match(html, pattern, `missing ${name}`);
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
