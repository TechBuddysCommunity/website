const assert=require('node:assert/strict'),{test}=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require('node:path').join(__dirname,'./mosaic.js'),'utf8');
async function harness(desktop=true,motion=true){
 let seq=0;const timers=new Map(),frames=new Map(),loads=[],draws=[];
 const el=()=>({hidden:true,dataset:{},attrs:{},listeners:{},textContent:'',setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.listeners[k]=v}});
 const canvas=el(),art=el(),pref=el(),control=el();canvas.getContext=()=>({drawImage(...a){draws.push(a)}});
 art.querySelector=()=>canvas;pref.querySelector=()=>control;
 const doc={hidden:false,querySelector:s=>s==='#mosaic-art'?art:pref,addEventListener(k,v){this[k]=v}};
 const media=matches=>({matches,addEventListener(k,f){this.change=f}});
 const a=media(desktop),b=media(motion);
 class Image{constructor(){this.naturalWidth=832;this.naturalHeight=1200}set src(v){this.file=v;loads.push(v);queueMicrotask(()=>this.onload())}decode(){return Promise.resolve()}}
 vm.runInNewContext(src,{document:doc,matchMedia:q=>q.includes('min-width')?a:b,Image,localStorage:{getItem:()=>null,setItem(){}},setTimeout:(f,t)=>{timers.set(++seq,{f,t});return seq},clearTimeout:i=>timers.delete(i),requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:i=>frames.delete(i),window:{},console});
 const flush=async()=>{for(let n=0;n<8;n++)await Promise.resolve()};await flush();
 const tick=async(t)=>{const e=[...timers].find(([,v])=>v.t===t);assert.ok(e);timers.delete(e[0]);await e[1].f();await flush()};
 const frame=t=>{const e=[...frames][0];assert.ok(e);frames.delete(e[0]);e[1](t)};
 return {canvas,art,pref,control,loads,draws,timers,frames,a,b,doc,flush,tick,frame};
}
test('mobile and reduced motion load no desktop artwork and keep canvas hidden',async()=>{
 for(const [d,m] of [[false,true],[true,false]]){let x=await harness(d,m);assert.deepEqual(x.loads,[]);assert.equal(x.canvas.hidden,true);assert.equal(x.frames.size,0)}
});
test('original and successor decode before the first transition; every frame has a full opaque base',async()=>{
 const x=await harness();assert.equal(x.canvas.hidden,false);assert.deepEqual(x.loads,['mosaic-original.webp','mosaic-market-day.webp']);await x.tick(4600);x.frame(10);
 assert.equal(x.draws.at(-1)[0].file,'mosaic-original.webp');x.frame(510);
 assert.ok(x.draws.some(a=>a.length===9&&a[0].file==='mosaic-market-day.webp'));
 x.frame(1100);assert.equal(x.art.dataset.pattern,'market-day');assert.equal(x.draws.at(-1)[0].file,'mosaic-market-day.webp');assert.equal(x.loads.at(-1),'mosaic-kente.webp');
});
test('footer reduce-motion setting stops timer/frames and restores static original',async()=>{
 const x=await harness();assert.equal(x.control.textContent,'Reduce artwork motion');assert.equal(x.control.attrs['aria-label'],'Reduce artwork motion');await x.tick(4600);x.frame(50);x.control.listeners.click();await x.flush();assert.equal(x.canvas.hidden,true);assert.equal(x.control.attrs['aria-pressed'],'true');assert.equal(x.control.textContent,'Enable artwork motion');assert.equal(x.control.attrs['aria-label'],'Enable artwork motion');assert.equal(x.timers.size,0);assert.equal(x.frames.size,0);
});
test('system preference change stops desktop motion and restores original',async()=>{
 const x=await harness();x.b.matches=false;x.b.change();await x.flush();assert.equal(x.canvas.hidden,true);assert.equal(x.art.dataset.pattern,'original');assert.equal(x.pref.hidden,true);
});
