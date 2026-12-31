const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const workerPath=[path.join(__dirname,'sw.js'),path.join(__dirname,'dist','sw.js'),path.join(__dirname,'..','dist','sw.js')].find(p=>fs.existsSync(p));
const src=fs.readFileSync(workerPath,'utf8');
const scope='https://test.example/';
const listeners={};
const stores=new Map();
let online=true, missing=new Set(), override=null, failStorage=false;
const mime=p=>p.endsWith('.html')?'text/html':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':p.endsWith('.woff')?'font/woff':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.webmanifest')?'application/manifest+json':'image/png';
function response(url,p,status=200,body,redirected=false){
  const data=body??(p.endsWith('.html')?'<html><head><title>Tech Buddys test</title><link href="style.css"></head><body class="'+(p==='index.html'?'home':p.slice(0,-5))+'"><main id="main">public reading</main></body></html>':'asset '+p);
  const r=new Response(data,{status,headers:{'content-type':mime(p)}});
  Object.defineProperties(r,{url:{value:url},redirected:{value:redirected}});
  return r;
}
const caches={
 async open(name){
  if(failStorage)throw new Error('storage unavailable');
  if(!stores.has(name)) stores.set(name,new Map());
  const cache=stores.get(name);
  return {async match(k){return cache.get(k)?.clone()},async put(k,r){cache.set(k,r.clone())},async delete(k){return cache.delete(k)}};
 },
 async keys(){return [...stores.keys()]},
 async delete(name){return stores.delete(name)}
};
const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(type,fn)=>listeners[type]=fn};
const fetch=async input=>{
  if(!online) throw Error('offline');
  const url=typeof input==='string'?input:input.url;
  let p=new URL(url).pathname.slice(1)||'index.html';
  if(!p.includes('.'))p+='.html';
  if(override){const r=override(p,url);if(r)return r;}
  if(missing.has(p))return response(url,p,404,'missing');
  return response(url,p);
};
const ctx={self,caches,fetch,URL,Response,Headers,Promise,Set,console};
vm.createContext(ctx);vm.runInContext(src,ctx);
let testCount=0;
function check(name,fn){return Promise.resolve().then(fn).then(()=>{testCount++;console.log('PASS',name);});}
async function action(type){
 let wait; listeners[type]({waitUntil:p=>wait=p});await wait;
}
async function msg(type){
 let wait, value;
 listeners.message({data:{type},ports:[{postMessage:r=>value=r}],waitUntil:p=>wait=p});await wait;return value;
}
function req(url,method='GET'){
 let result;listeners.fetch({request:{url,method,mode:'navigate'},respondWith:p=>result=p});return result;
}
(async()=>{
 const previous=await caches.open('totally-unrelated-cache');await previous.put('keep',new Response('safe'));
 await check('complete precache: all pages and assets',async()=>{
  await action('install');await action('activate');
  const s=await msg('TB_STATUS');assert.equal(s.pages,9);assert.equal(s.assets,s.totalAssets);assert.equal(s.ready,true);assert.ok(Number.isFinite(Date.parse(s.savedAt)));assert.equal((await msg('TB_STATUS')).savedAt,s.savedAt);
 });
 await check('Cloudflare HTML aliases cache successfully and offline extensionless paths open',async()=>{
  override=(p,u)=>p.endsWith('.html')?response(p==='index.html'?scope:scope+p.slice(0,-5),p,200,undefined,true):null;
  await msg('TB_SAVE_OFFLINE');const s=await msg('TB_STATUS');assert.equal(s.pages,9);assert.equal(s.ready,true);
  online=false;for(const p of ['','about','spaces','events','projects','resources','journal','community','contact'])assert.equal((await req(scope+p)).status,200);online=true;override=null;
 });
 await check('same-origin wrong-route HTML cannot poison another cached page',async()=>{
  override=(p,u)=>response(u,'index.html',200,undefined,false);
  await req(scope+'spaces');override=null;online=false;
  assert.match(await(await req(scope+'spaces')).text(),/class="spaces"/);online=true;
 });
 await check('desktop-only patterns are not precached, but visited art is saved',async()=>{
  const optional='mosaic-kente.webp';const current=await caches.open((await caches.keys()).find(n=>n.startsWith('tech-buddys-static-')));
  assert.equal(await current.match(scope+optional),undefined);
  await req(scope+optional);
  assert.ok(await current.match(scope+optional));
  const s=await msg('TB_STATUS');assert.equal(s.ready,true);assert.equal(s.assets,s.totalAssets);
  online=false;assert.equal((await req(scope+optional)).status,200);online=true;
 });
 await check('offline saved navigation uses cached page',async()=>{
  online=false;const r=await req(scope+'spaces.html');assert.equal(r.status,200);assert.match(await r.text(),/public reading/);online=true;
 });
 await check('HTTP 403 survives cached route; no bypass',async()=>{
  override=(p,u)=>response(u,p,403,'not authorized');
  const r=await req(scope+'spaces.html');assert.equal(r.status,403);assert.equal(await r.text(),'not authorized');override=null;
 });
 await check('auth redirect does not replace valid cache',async()=>{
  override=(p,u)=>response('https://auth.example/login',p,200,'auth content',true);
  const r=await req(scope+'spaces.html');assert.equal(r.redirected,true);override=null;
  online=false;assert.match(await (await req(scope+'spaces.html')).text(),/public reading/);online=true;
 });
 await check('invalid HTML does not replace valid cache',async()=>{
  override=(p,u)=>response(u,p,200,'sign in');
  await req(scope+'spaces.html');override=null;online=false;
  assert.match(await (await req(scope+'spaces.html')).text(),/public reading/);online=true;
 });
 await check('exact root URL, query and scope handling',async()=>{
  assert.equal((await req(scope)).status,200);
  assert.equal(req(scope+'spaces.html?body=private'),undefined);
  assert.equal(req(scope+'connectivity.txt'),undefined);
  assert.equal(req(scope+'contact.html','POST'),undefined);
  assert.equal(req('https://github.com/TechBuddysCommunity/community/issues/new'),undefined);
  assert.equal(req(scope+'api/private'),undefined);
 });
 await check('clear disables reads and preserves unrelated cache',async()=>{
  const s=await msg('TB_CLEAR_OFFLINE');assert.equal(s.enabled,false);assert.equal(s.pages,0);assert.equal(await(await previous.match('keep')).text(),'safe');
  await req(scope+'about.html');online=false;
  assert.equal((await req(scope+'about.html')).status,503);online=true;
  assert.equal((await msg('TB_STATUS')).pages,0);
 });
 await check('retry partial save correctly reports incompleteness',async()=>{
  missing.add('events.html');const s=await msg('TB_SAVE_OFFLINE');assert.equal(s.enabled,true);assert.equal(s.pages,8);assert.equal(s.ready,false);assert.equal(s.savedAt,null);
  online=false;assert.equal((await req(scope+'events.html')).status,503);online=true;
  missing.clear();const r=await msg('TB_SAVE_OFFLINE');assert.equal(r.ready,true);assert.equal(r.pages,9);
 });
 await check('storage failure never blocks normal online reading',async()=>{
  failStorage=true;assert.equal((await req(scope+'index.html')).status,200);failStorage=false;
 });
 console.log(testCount+' service-worker behavior suites passed.');
})().catch(e=>{console.error(e);process.exit(1)});
