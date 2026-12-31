/* Tech Buddys: only named, non-personal site assets are eligible for offline use. */
'use strict';
const SCOPE = new URL(self.registration.scope);
const STATIC_PREFIX = 'tech-buddys-static-';
const CACHE = STATIC_PREFIX + 'v14-20261231-public';
const SETTINGS = 'tech-buddys-offline-settings-v1';
const OPT_OUT = new URL('__tb_offline_disabled', SCOPE).href;
const READY_STAMP = new URL('__tb_saved_at_'+CACHE, SCOPE).href;
const PAGES = ['index.html','about.html','spaces.html','events.html','projects.html','resources.html','journal.html','community.html','contact.html'];
const ASSETS = [
  'style.css','home-refine.css','editorial.css','participation.css','discovery.css','weave.css','pwa.css','drafts.css','content-refine.css',
  'site.js','pwa.js','drafts.js','mosaic.js','mosaic-original.svg','mosaic-original-selvedge.svg',
  'Poppins_400Regular.woff','Poppins_700Bold.woff','mark.png','mark-display.webp','selvedge.svg','textile.svg',
  'manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'
];
// Desktop-only artwork is eligible for opportunistic caching, not mobile precaching.
const OPTIONAL_ART = ['mosaic-bloom.webp', 'mosaic-coastal-journeys.webp', 'mosaic-columns.webp', 'mosaic-courtyard.webp', 'mosaic-crossing.webp', 'mosaic-gold.webp', 'mosaic-kente.webp', 'mosaic-many-voices.webp', 'mosaic-market-day.webp', 'mosaic-orbit.webp', 'mosaic-original.webp', 'mosaic-people.webp', 'mosaic-shared-threads.webp', 'mosaic-steps.webp', 'mosaic-story-tree.webp', 'mosaic-talking-drum.webp'];
const CORE = [...PAGES,...ASSETS];
const ALLOWLIST = new Set([...CORE,...OPTIONAL_ART]);
const urlFor = path => new URL(path,SCOPE).href;

function knownPath(input) {
  const url = new URL(input);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname) || url.search) return null;
  const relative = url.pathname.slice(SCOPE.pathname.length);
  const key = relative || 'index.html';
  if(ALLOWLIST.has(key)) return key;
  // Cloudflare Pages serves foo.html at /foo. Only our exact nine route aliases qualify.
  if(PAGES.includes(key+'.html')) return key+'.html';
  return null;
}
function mimeFor(path, mime) {
  if (path.endsWith('.html')) return mime === 'text/html';
  if (path.endsWith('.css')) return mime === 'text/css';
  if (path.endsWith('.js')) return /^(application|text)\/(javascript|x-javascript|ecmascript)$/.test(mime);
  if (path.endsWith('.woff')) return /^(font\/woff|application\/(font-woff|x-font-woff|octet-stream))$/.test(mime);
  if (path.endsWith('.svg')) return mime === 'image/svg+xml';
  if (path.endsWith('.webp')) return mime === 'image/webp';
  if (path.endsWith('.png')) return mime === 'image/png';
  if (path === 'manifest.webmanifest') return /^(application\/(manifest\+json|json)|text\/plain)$/.test(mime);
  return false;
}
async function cacheable(path,response) {
  // Never cache auth redirects, broken responses, or private extension/API content.
  if (!response || response.status !== 200 || response.type === 'opaque' || response.type === 'opaqueredirect') return false;
  if(response.redirected && !PAGES.includes(path)) return false;
  if (!response.url || knownPath(response.url) !== path) return false;
  const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!mimeFor(path,mime)) return false;
  if (path.endsWith('.html')) {
    const text = await response.clone().text();
    if (!/<title>[^<]*Tech Buddys[^<]*<\/title>/i.test(text) ||
        !/<main\b[^>]*\bid=["']main["']/i.test(text) ||
        !/<link\b[^>]*\bhref=["']style\.css["']/i.test(text)) return false;
    // Refuse Pages' possible root fallback masquerading as another route.
    const bodyClass = text.match(/<body\b[^>]*\bclass=["']([^"']*)["']/i);
    if(!bodyClass || !bodyClass[1].split(/\s+/).includes(path==='index.html'?'home':path.slice(0,-5))) return false;
  }
  return true;
}
async function cacheCopy(response){
  // A verified same-origin HTML alias may have been followed by fetch. A normalised
  // response avoids replaying a redirect flag on an offline manual-mode navigation.
  if(!response.redirected) return response.clone();
  const headers=new Headers(response.headers);
  // Fetch supplies decoded bytes; avoid stale wire-encoding or length headers.
  for(const header of ["content-encoding","content-length","transfer-encoding"])headers.delete(header);
  return new Response(await response.clone().arrayBuffer(),{status:200,headers});
}
async function enabled() {
  const settings = await caches.open(SETTINGS);
  return !(await settings.match(OPT_OUT));
}
const pendingWrites=new Set();
function writeIfEnabled(path,response){
  const job=(async()=>{
    if(!(await enabled())||!(await cacheable(path,response))) return;
    const cache=await caches.open(CACHE);
    await cache.put(urlFor(path),await cacheCopy(response));
  })();
  pendingWrites.add(job);
  job.finally(()=>pendingWrites.delete(job)).catch(()=>{});
  return job;
}
async function precache() {
  if (!(await enabled())) return;
  const cache = await caches.open(CACHE);
  // Bounded concurrency keeps first visit and slow networks usable.
  const entries = CORE;
  for (let i=0;i<entries.length;i+=3) {
    await Promise.all(entries.slice(i,i+3).map(async path => {
      try {
        const response = await fetch(urlFor(path),{credentials:'same-origin',cache:'reload',redirect:'follow'});
        if (await cacheable(path,response)) await cache.put(urlFor(path),await cacheCopy(response));
      } catch (_) { /* Status reports incomplete saves; never invent success. */ }
    }));
  }
}
async function status(refreshStamp=false) {
  const active = await enabled();
  const cache = active ? await caches.open(CACHE) : null;
  const hits = await Promise.all(CORE.map(async path => cache ? !!(await cache.match(urlFor(path))) : false));
  const pages = hits.slice(0,PAGES.length).filter(Boolean).length;
  const assets = hits.slice(PAGES.length).filter(Boolean).length;
  const ready=active && pages===PAGES.length && assets===ASSETS.length;
  const settings=await caches.open(SETTINGS);
  let savedAt=null;
  if(ready){
    const previous=await settings.match(READY_STAMP);
    savedAt=previous?await previous.text():null;
    if(refreshStamp||!savedAt||!Number.isFinite(Date.parse(savedAt))){
      savedAt=new Date().toISOString();
      await settings.put(READY_STAMP,new Response(savedAt));
    }
  }else await settings.delete(READY_STAMP);
  return {enabled:active,pages,totalPages:PAGES.length,assets,totalAssets:ASSETS.length,ready,savedAt};
}
let prefetchInFlight;
function save() {
  if (!prefetchInFlight) prefetchInFlight = precache().finally(()=>{prefetchInFlight=null;});
  return prefetchInFlight;
}
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    await save();
    // Do not discard a previously usable version for a failed new precache.
    const old=(await caches.keys()).filter(n=>n.startsWith(STATIC_PREFIX)&&n!==CACHE);
    const installed=await status(true);
    if(old.length && installed.enabled && !installed.ready) {
      await caches.delete(CACHE);
      throw new Error('Offline update incomplete; previous worker retained');
    }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(STATIC_PREFIX)&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
function offlinePage() {
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Tech Buddys</title><link rel="stylesheet" href="style.css"><main id="main" class="lower"><h1>Still curious, just offline.</h1><p>This page is not saved yet. Reconnect to load it, or go back to a page you saved earlier.</p><p><a href="index.html">Try saved home</a></p></main></html>',{
    status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
  });
}
async function networkFirst(request,path) {
  let result;
  // Only network failure authorises cached fallback; HTTP status and redirect are returned as is.
  try { result = await fetch(request); }
  catch (_) {
    try {
      if(await enabled()) {
        const cache = await caches.open(CACHE);
        const hit=await cache.match(urlFor(path));
        if(hit) return hit;
      }
    } catch (_) { /* Storage denied: provide an honest offline fallback. */ }
    if(request.mode==='navigate'||path.endsWith('.html')) return offlinePage();
    return Response.error();
  }
  try {await writeIfEnabled(path,result);} catch (_) { /* Return the online response despite storage failures. */ }
  return result;
}
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET') return;
  const path=knownPath(event.request.url);
  if(path===null) return;
  // Networks are always authoritative, including access denial and auth redirects.
  event.respondWith(networkFirst(event.request,path));
});
let clearInFlight;
self.addEventListener('message',event=>{
  const type=event.data && event.data.type;
  const port=event.ports && event.ports[0];
  if(!port || !['TB_STATUS','TB_SAVE_OFFLINE','TB_CLEAR_OFFLINE'].includes(type)) return;
  event.waitUntil((async()=>{
    try {
      if(type==='TB_CLEAR_OFFLINE'){
        if(!clearInFlight) clearInFlight=(async()=>{
          const settings=await caches.open(SETTINGS);
          await settings.put(OPT_OUT,new Response('disabled'));
          // Let any concurrent precache finish before deleting its outputs.
          if(prefetchInFlight) await prefetchInFlight.catch(()=>{});
          await Promise.allSettled([...pendingWrites]);
          for(const key of await caches.keys()) if(key.startsWith(STATIC_PREFIX)) await caches.delete(key);
        })().finally(()=>{clearInFlight=null;});
        await clearInFlight;
      } else if(type==='TB_SAVE_OFFLINE') {
        if(clearInFlight) await clearInFlight;
        const settings=await caches.open(SETTINGS);
        await settings.delete(OPT_OUT);
        await save();
      }
      port.postMessage(await status(type==='TB_SAVE_OFFLINE'));
    } catch (_) {port.postMessage({error:'Offline storage is unavailable.'});}
  })());
});
