const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright');
const base=process.env.TEASER_TEST_URL||'http://127.0.0.1:8080/';
(async()=>{
 const name=process.env.BROWSER||'chromium',engine=name==='firefox'?firefox:name==='webkit'?webkit:chromium;
 const options=name==='msedge'?{channel:'msedge'}:{};
 if(name==='chromium'&&process.env.CHROMIUM_EXECUTABLE)options.executablePath=process.env.CHROMIUM_EXECUTABLE;
 const browser=await engine.launch(options);
 try{
  for(const width of [320,390,1440]){
   const mobile=width<500;
   const c=await browser.newContext({viewport:{width,height:844},hasTouch:mobile,deviceScaleFactor:mobile?3:2,reducedMotion:'no-preference',...(name!=='firefox'&&mobile?{isMobile:true}:{})});
   const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'load'});
   await page.waitForFunction(()=>!document.querySelector('canvas').hidden&&document.querySelector('#mosaic-art').dataset.pattern==='market-day',{},{timeout:18000});
   const state=await page.evaluate(()=>{
    const art=document.querySelector('#mosaic-art'),rect=art.getBoundingClientRect(),canvas=art.querySelector('canvas'),img=art.querySelector('img');
    return {
     w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth,mark:document.querySelector('.wordmark img').naturalWidth,
     canvasW:canvas.width,canvasH:canvas.height,artW:rect.width,artH:rect.height,
     canvasFit:getComputedStyle(canvas).objectFit,imgFit:getComputedStyle(img).objectFit,
     separateButtons:document.querySelectorAll('button').length,focusHint:getComputedStyle(art,'::after').content,
     role:art.getAttribute('role'),tabIndex:art.tabIndex,heading:document.querySelector('h1').textContent.replace(/\s+/g,' ').trim()
    };
   });
   assert.ok(state.s<=state.w+1);assert.equal(state.mark,520);
   assert.equal(state.canvasW,1248);assert.equal(state.canvasH,1800);
   if(mobile){
    assert.ok(Math.abs(state.artH-state.artW*1200/832)<=1,JSON.stringify(state));assert.ok(Math.abs(state.artW-width)<=1);
    assert.equal(state.canvasFit,'contain');assert.equal(state.imgFit,'contain');
   }
   assert.equal(state.separateButtons,0);assert.ok(['none','normal',''].includes(state.focusHint),state.focusHint);
   assert.equal(state.role,'button');assert.equal(state.tabIndex,0);assert.equal(state.heading,'Something better is coming.');
   const art=page.locator('#mosaic-art');
   if(mobile&&name!=='firefox')await art.tap();else await art.click();
   assert.equal(await art.getAttribute('aria-pressed'),'true');
   await art.focus();await page.keyboard.press('Space');
   assert.equal(await art.getAttribute('aria-pressed'),'false');
   await page.keyboard.press('Enter');
   assert.equal(await art.getAttribute('aria-pressed'),'true');
   await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('canvas').hidden);
   assert.equal(await art.getAttribute('role'),null);assert.equal(await art.getAttribute('tabindex'),null);assert.equal(await art.getAttribute('aria-hidden'),'true');
   assert.deepEqual(errors,[]);await c.close();console.log(name,width,'PASS',Math.round(state.artW)+'×'+Math.round(state.artH),'canvas',state.canvasW+'×'+state.canvasH);
  }
  const c=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});const page=await c.newPage();await page.goto(base);
  assert.equal(await page.locator('.mosaic-base').evaluate(e=>e.complete&&e.naturalWidth===1248),true);
  assert.equal(await page.locator('canvas').evaluate(e=>e.hidden),true);assert.equal(await page.locator('#mosaic-art').getAttribute('role'),null);
  await c.close();console.log(name,'no-JS fallback PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
