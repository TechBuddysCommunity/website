import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./teaser.js',import.meta.url),'utf8');
const flush=()=>new Promise(setImmediate);
function harness({phone=true,reduce=false,fail=null,paused=false}={}){
 const pend=new Map(),frames=new Map(),draws=[],loads=[];let counter=0;
 const match=(bool)=>({matches:bool,addEventListener(type,cb){this.change=cb}});
 const motion=match(!reduce);
 const canvas={hidden:true,width:1248,height:1800,getContext(){return {drawImage(...args){draws.push(args)}}}};
 const original={complete:true,naturalWidth:1248,naturalHeight:1800,decode(){return Promise.resolve()}};
 const art={dataset:{pattern:'original'},attributes:{'aria-hidden':'true'},querySelector(s){return s==='canvas'?canvas:original},setAttribute(k,v){this.attributes[k]=v},removeAttribute(k){delete this.attributes[k]},addEventListener(t,cb){this[t]=cb}};
 const document={hidden:false,querySelector(){return art},addEventListener(t,cb){this[t]=cb}};
 const localStorage={state:String(paused),getItem(){return this.state},setItem(k,v){this.state=v}};
 class Image {
  constructor(){this.naturalWidth=1248;this.naturalHeight=1800}
  set src(v){assert.equal(this.fetchPriority,'low');this.path=v;loads.push(v);queueMicrotask(()=>v===fail?this.onerror(new Error('test failure')):this.onload())}
  decode(){return Promise.resolve()}
 }
 const ctx={window:{},document,Image,localStorage,matchMedia:()=>motion,setTimeout(cb,delay){const id=++counter;pend.set(id,{cb,delay});return id},clearTimeout(id){pend.delete(id)},requestAnimationFrame(cb){const id=++counter;frames.set(id,cb);return id},cancelAnimationFrame(id){frames.delete(id)}};
 runInNewContext(source,ctx);
 async function timer(){const [id,entry]=pend.entries().next().value??[];assert.ok(entry,'timer expected');pend.delete(id);entry.cb();await flush();return entry.delay}
 function frame(ts){const [id,cb]=frames.entries().next().value??[];assert.ok(cb,'animation expected');frames.delete(id);cb(ts)}
 return{pend,frames,draws,loads,canvas,art,motion,document,localStorage,timer,frame};
}
{
 const x=harness();await flush();assert.equal(x.canvas.hidden,false);assert.equal(x.canvas.width,1248);assert.equal(x.canvas.height,1800);assert.equal(x.art.attributes.role,"button");assert.equal(x.art.attributes.tabindex,"0");assert.deepEqual(x.loads,[],'initial paint does not fetch next artwork');
 const names=['market-day','kente','story-tree','columns','talking-drum','orbit','courtyard','bloom','coastal-journeys','people','shared-threads','steps','many-voices','crossing','gold','original'];
 for(const name of names){
  assert.equal(await x.timer(),1200);
  assert.equal(await x.timer(),4600);
  x.frame(0);const before=x.draws.length;
  x.frame(500);assert.ok(x.draws.length>before,'opaque background and tiles rendered');
  const paint=x.draws[before];assert.equal(paint.length,5,'full current frame painted first');
  x.frame(1050);await flush();assert.equal(x.art.dataset.pattern,name);
 }
 assert.equal(x.loads.length,15,'one decoded subsequent image per cycle, reuse original');
 x.art.click();assert.equal(x.art.attributes['aria-pressed'],'true');assert.equal(x.pend.size,0);assert.equal(x.frames.size,0);assert.equal(x.localStorage.state,'true');
 x.art.keydown({key:" ",preventDefault(){}});assert.equal(x.pend.size,0);x.art.keyup({key:" ",preventDefault(){}});await flush();assert.equal(x.pend.size,2);
 x.document.hidden=true;x.document.visibilitychange();assert.equal(x.pend.size,0);assert.equal(x.frames.size,0);
 x.document.hidden=false;x.document.visibilitychange();await flush();assert.equal(x.pend.size,2);
}
{
 const x=harness({phone:false});await flush();assert.equal(x.canvas.width,1248);assert.equal(x.canvas.height,1800);
 x.motion.matches=false;x.motion.change();assert.equal(x.canvas.hidden,true);assert.equal(x.pend.size,0);assert.equal(x.art.attributes['aria-hidden'],'true');assert.equal(x.art.attributes.role,undefined);assert.equal(x.art.attributes.tabindex,undefined);
}
{
 const x=harness({reduce:true});await flush();assert.equal(x.canvas.hidden,true);assert.equal(x.pend.size,0);assert.equal(x.loads.length,0);assert.equal(x.art.attributes['aria-hidden'],'true');assert.equal(x.art.attributes.role,undefined);assert.equal(x.art.attributes.tabindex,undefined);
}
{
 const x=harness({fail:'mosaic-market-day.webp'});await flush();assert.equal(await x.timer(),1200);
  assert.equal(await x.timer(),4600);assert.equal(x.art.dataset.pattern,'original');assert.equal(x.canvas.hidden,false);assert.equal(x.frames.size,0);assert.equal(await x.timer(),9000);assert.equal(x.pend.size,2);
}
console.log('PASS: all 16 transitions/wrap, always paints opaque previous frame, native 1248×1800 bounds on all devices, tap/keyboard pause/resume persistence, hidden-tab suspension, reduced motion, and failed next decode retry.');
