/* A single decoded canvas surface. No SVG rasterisation during the transition. */
(() => {
  const art=document.querySelector('#mosaic-art');
  if(!art)return;
  const canvas=art.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  const preference=document.querySelector('.artwork-preference'), control=preference.querySelector('button');
  if(!ctx)return;
  const patterns=['original','market-day','kente','story-tree','columns','talking-drum','orbit','courtyard','bloom','coastal-journeys','people','shared-threads','steps','many-voices','crossing','gold'];
  const desktop=matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
  const motion=matchMedia('(prefers-reduced-motion: no-preference)');
  const dwell=4600, duration=1050;
  const W=canvas.width=624,H=canvas.height=900,cols=4,rows=6;
  let current=null,index=0,upcoming=null,timer=null,raf=null,generation=0,visible=true,paused=false,transitioning=false;
  try {paused=localStorage.getItem('tb-artwork-reduced')==='true'}catch(_){}
  const allowed=()=>desktop.matches&&motion.matches;
  const canRun=()=>allowed()&&!paused&&visible&&!document.hidden;
  const path=i=>'mosaic-'+patterns[i]+'.webp';
  function load(i){
    const img=new Image();
    img.decoding='async';
    return new Promise((resolve,reject)=>{
      img.onload=()=>{if(typeof img.decode==='function'){img.decode().then(()=>resolve(img),reject)}else resolve(img)};
      img.onerror=reject;
      img.src=path(i);
    });
  }
  function paint(img){ctx.drawImage(img,0,0,W,H)}
  function controls(){
    preference.hidden=!allowed();
    const label=paused?'Enable artwork motion':'Reduce artwork motion';
    control.setAttribute('aria-pressed',String(paused));
    control.setAttribute('aria-label',label);
    control.textContent=label;
  }
  function clear(){
    generation++;
    if(timer!==null)clearTimeout(timer);timer=null;
    if(raf!==null)cancelAnimationFrame(raf);raf=null;
    transitioning=false;upcoming=null;
    if(current&&!canvas.hidden)paint(current);
  }
  function prepare(){
    if(!canRun()||!current||transitioning)return;
    const token=generation,target=(index+1)%patterns.length;
    // Decode while the existing picture holds; never blank the art for a pending download.
    const next=load(target).then(image=>({image,target})).catch(()=>null);
    upcoming=next;
    timer=setTimeout(async()=>{
      timer=null;
      const ready=await next;
      if(token!==generation||!canRun()||upcoming!==next)return;
      if(!ready){upcoming=null;timer=setTimeout(()=>{timer=null;prepare()},9000);return}
      transition(ready.image,ready.target,token);
    },dwell);
  }
  function transition(next,target,token){
    transitioning=true;
    const mode=target%4;
    const cells=[];
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const x=Math.round(col*W/cols),y=Math.round(row*H/rows),w=Math.round((col+1)*W/cols)-x,h=Math.round((row+1)*H/rows)-y;
      // Different origins: diagonal, centre-out, opposing edges, reverse diagonal.
      const step=mode===0?row+col:mode===1?Math.abs(row-2.5)+Math.abs(col-1.5):mode===2?Math.min(row,rows-1-row)+Math.min(col,cols-1-col):((rows-1-row)+(cols-1-col));
      cells.push({x,y,w,h,delay:step*58,direction:(row+col+target)%4});
    }
    let start=null;
    function frame(ts){
      if(token!==generation||!canRun()){raf=null;transitioning=false;if(current)paint(current);return}
      if(start===null)start=ts;
      const elapsed=ts-start;
      // Paint an opaque current frame underneath every tile. No empty space or exposed panel.
      paint(current);
      for(const c of cells){
        const q=Math.max(0,Math.min(1,(elapsed-c.delay)/570));
        if(q<=0)continue;
        const p=1-Math.pow(1-q,3);
        let x=c.x,y=c.y,w=c.w,h=c.h;
        // Fully aligned integer pixel reveals, from alternating local directions.
        if(c.direction<2){w=Math.ceil(c.w*p);if(c.direction===1)x+=c.w-w}
        else{h=Math.ceil(c.h*p);if(c.direction===3)y+=c.h-h}
        // Source image and destination share the same opaque extent.
        ctx.drawImage(next,x/W*next.naturalWidth,y/H*next.naturalHeight,w/W*next.naturalWidth,h/H*next.naturalHeight,x,y,w,h);
      }
      if(elapsed<duration)raf=requestAnimationFrame(frame);
      else{
        paint(next);current=next;index=target;art.dataset.pattern=patterns[index];raf=null;transitioning=false;upcoming=null;
        prepare();
      }
    }
    raf=requestAnimationFrame(frame);
  }
  async function sync(){
    controls();
    clear();
    if(!allowed()||paused){canvas.hidden=true;current=null;index=0;art.dataset.pattern='original';return}
    if(!canRun())return;
    if(current){canvas.hidden=false;paint(current);prepare();return}
    const token=generation;
    try{
      const img=await load(0);
      if(token!==generation||!canRun())return;
      current=img;index=0;art.dataset.pattern='original';paint(img);canvas.hidden=false;prepare();
    }catch(_){canvas.hidden=true}
  }
  control.addEventListener('click',()=>{
    paused=!paused;try{localStorage.setItem('tb-artwork-reduced',String(paused))}catch(_){}
    sync();
  });
  desktop.addEventListener?.('change',sync);
  motion.addEventListener?.('change',sync);
  document.addEventListener('visibilitychange',sync);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      const next=entry.isIntersecting;
      if(next===visible)return;
      visible=next;sync();
    },{threshold:.05}).observe(art);
  }
  sync();
})();
