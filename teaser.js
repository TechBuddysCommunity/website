/* A decoded single-canvas textile surface. Animate only after the next artwork is ready.
   Static fallback is the approved original; no framework, fetch beacon or extra dependencies. */
(() => {
  const art = document.querySelector('#mosaic-art');
  const canvas = art.querySelector('canvas');
  const original = art.querySelector('img');
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return;
  const patterns = ['original','market-day','kente','story-tree','columns','talking-drum','orbit','courtyard','bloom','coastal-journeys','people','shared-threads','steps','many-voices','crossing','gold'];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const dwell = 4600, duration = 1050, cols = 4, rows = 6;
  const W=1248,H=1800; // Full-resolution 3x source pixels, capped regardless of devicePixelRatio.
  let current = null, index = 0, timer = null, warmTimer = null, warmed = null, raf = null, generation = 0, visible = true, paused = false, transitioning = false;
  try { paused = localStorage.getItem('tb-artwork-reduced') === 'true'; } catch (_) {}
  const canRun = () => motion.matches && !paused && visible && !document.hidden;
  const path = i => 'mosaic-' + patterns[i] + '.webp';
  function load(i) {
    const img = i === 0 ? original : new Image();
    img.decoding = 'async';
    return new Promise((resolve,reject) => {
      const ready=()=> {
        if(!img.naturalWidth){reject(new Error('Artwork unavailable'));return}
        if(typeof img.decode==='function')img.decode().then(()=>resolve(img),reject);
        else resolve(img);
      };
      if(i===0){
        if(img.complete)ready();
        else{
          img.addEventListener('load',ready,{once:true});
          img.addEventListener('error',reject,{once:true});
        }
      }else{
        img.fetchPriority='low';
        img.onload=ready;
        img.onerror=reject;
        img.src=path(i);
      }
    });
  }
  function paint(img){ctx.drawImage(img,0,0,W,H)}
  function controls(){
    if(!motion.matches){
      art.setAttribute('aria-hidden','true');
      for(const name of ['role','tabindex','aria-label','aria-pressed','title','data-motion-hint'])art.removeAttribute(name);
      return;
    }
    // No extra visible controls: the artwork itself is a pause/resume target.
    // A focus-only instruction is available for keyboard users; screen readers get a stable toggle name.
    art.removeAttribute('aria-hidden');
    art.setAttribute('role','button');
    art.setAttribute('tabindex','0');
    art.setAttribute('aria-label','Pause artwork animation');
    art.setAttribute('aria-pressed',String(paused));
    const hint=paused?'Resume artwork animation':'Pause artwork animation';
    art.setAttribute('title',hint);
    art.setAttribute('data-motion-hint',hint+' (Enter or Space)');
  }
  function clear(){
    generation++;
    if(timer!==null)clearTimeout(timer);timer=null;
    if(warmTimer!==null)clearTimeout(warmTimer);warmTimer=null;warmed=null;
    if(raf!==null)cancelAnimationFrame(raf);raf=null;
    transitioning=false;
    if(current&&!canvas.hidden)paint(current);
  }
  function prepare(){
    if(!canRun()||!current||transitioning)return;
    const token=generation, target=(index+1)%patterns.length;
    // Decode the next image during the period the current image holds; never clear the canvas.
    // First visible content takes priority: begin low-priority decoding after a 1.2s hold.
    const warm=()=>{warmTimer=null;if(token===generation&&canRun()&&!warmed)warmed=load(target).then(image=>({image,target})).catch(()=>null)};
    warmTimer=setTimeout(warm,1200);
    timer=setTimeout(async()=>{
      timer=null;
      if(warmTimer!==null){clearTimeout(warmTimer);warmTimer=null;warm()}
      const pending=warmed; warmed=null;
      const ready=await pending;
      if(token!==generation||!canRun())return;
      if(!ready){timer=setTimeout(()=>{timer=null;prepare()},9000);return}
      transition(ready.image,ready.target,token);
    },dwell);
  }
  function transition(next,target,token){
    transitioning=true;
    const mode=target%4,cells=[];
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const x=Math.round(col*W/cols),y=Math.round(row*H/rows),w=Math.round((col+1)*W/cols)-x,h=Math.round((row+1)*H/rows)-y;
      const step=mode===0?row+col:mode===1?Math.abs(row-2.5)+Math.abs(col-1.5):mode===2?Math.min(row,rows-1-row)+Math.min(col,cols-1-col):((rows-1-row)+(cols-1-col));
      cells.push({x,y,w,h,delay:step*58,direction:(row+col+target)%4});
    }
    let start=null;
    function frame(ts){
      if(token!==generation||!canRun()){raf=null;transitioning=false;if(current)paint(current);return}
      if(start===null)start=ts;
      const elapsed=ts-start;
      paint(current);
      for(const cell of cells){
        const q=Math.max(0,Math.min(1,(elapsed-cell.delay)/570));
        if(q<=0)continue;
        const p=1-Math.pow(1-q,3);
        let x=cell.x,y=cell.y,w=cell.w,h=cell.h;
        if(cell.direction<2){w=Math.ceil(cell.w*p);if(cell.direction===1)x+=cell.w-w}
        else{h=Math.ceil(cell.h*p);if(cell.direction===3)y+=cell.h-h}
        ctx.drawImage(next,x/W*next.naturalWidth,y/H*next.naturalHeight,w/W*next.naturalWidth,h/H*next.naturalHeight,x,y,w,h);
      }
      if(elapsed<duration)raf=requestAnimationFrame(frame);
      else{
        paint(next);current=next;index=target;art.dataset.pattern=patterns[index];
        raf=null;transitioning=false;prepare();
      }
    }
    raf=requestAnimationFrame(frame);
  }
  async function sync(){
    controls();clear();
    if(!motion.matches){canvas.hidden=true;current=null;index=0;art.dataset.pattern='original';return}
    if(current){paint(current);canvas.hidden=false;if(canRun())prepare();return}
    if(!canRun())return;
    const token=generation;
    try{
      const img=await load(0);
      if(token!==generation||!canRun())return;
      current=img;index=0;paint(img);canvas.hidden=false;art.dataset.pattern='original';prepare();
    }catch(_){canvas.hidden=true}
  }
  function toggle(){
    if(!motion.matches)return;
    paused=!paused;
    try{localStorage.setItem('tb-artwork-reduced',String(paused))}catch(_){}
    sync();
  }
  art.addEventListener('click',toggle);
  art.addEventListener('keydown',event=>{
    if(!motion.matches)return;
    if(event.key==='Enter'||event.key===' '){
      event.preventDefault();
      if(event.key==='Enter'&&!event.repeat)toggle();
    }
  });
  art.addEventListener('keyup',event=>{
    if(motion.matches&&event.key===' '){event.preventDefault();toggle()}
  });
  motion.addEventListener?.('change',sync);
  document.addEventListener('visibilitychange',sync);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting===visible)return;
      visible=entry.isIntersecting;sync();
    },{threshold:.05}).observe(art);
  }
  sync();
})();
