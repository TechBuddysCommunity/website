const assert=require('node:assert/strict');
const {chromium,firefox,webkit}=require('playwright');
const routes=['','about','spaces','events','projects','resources','journal','community','contact'];
const host=process.env.SITE_URL||'http://127.0.0.1:8080/';
(async()=>{
 const name=process.env.BROWSER||'chromium',engine=name==='firefox'?firefox:name==='webkit'?webkit:chromium;
 const options=name==='msedge'?{channel:'msedge'}:{};
 if(name==='chromium'&&process.env.CHROMIUM_EXECUTABLE)options.executablePath=process.env.CHROMIUM_EXECUTABLE;
 const browser=await engine.launch(options);
 try{
 for(const width of [320,390,768,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const route of routes){
   const request=await page.goto(new URL(route,host).href,{waitUntil:'load'});
   assert.equal(request.status(),200,route);
   await page.locator('main h1').waitFor();
   const s=await page.evaluate(()=>({class:document.body.className,scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth,head:document.querySelector('h1').textContent,brand:document.querySelector('.brand img').naturalWidth}));
   assert.ok(s.class.split(/\s+/).includes(route||'home'),JSON.stringify(s));
   assert.ok(s.scroll<=s.width+1,JSON.stringify({route,width,...s}));
   assert.ok(s.brand>0,JSON.stringify(s));
   assert.ok(s.head.trim());
   assert.deepEqual(errors,[],route);
   }
   if(width===1440){
    const motionCtx=await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
    const motionPage=await motionCtx.newPage();
    await motionPage.goto(new URL('',host).href,{waitUntil:'load'});
    const motion=motionPage.locator('.mosaic-motion');
    const capabilities=await motionPage.evaluate(()=>({
     desktop:matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches,
     motion:matchMedia('(prefers-reduced-motion: no-preference)').matches
    }));
    const shouldAnimate=capabilities.desktop&&capabilities.motion;
    console.log(name,width,'motion capabilities',JSON.stringify(capabilities),'expected animation',shouldAnimate);
    assert.equal(await motion.isVisible(),shouldAnimate);
    if(shouldAnimate){
     await motionPage.waitForFunction(()=>!document.querySelector('canvas').hidden,{},{timeout:10000});
     await motion.focus();
     assert.equal(await motionPage.evaluate(()=>document.activeElement?.classList.contains('mosaic-motion')),true);
     await motionPage.keyboard.press('Space');
     assert.equal(await motion.getAttribute('aria-pressed'),'true');
     assert.equal(await motion.getAttribute('aria-label'),'Enable artwork motion');
     assert.notEqual(await motionPage.locator('canvas').getAttribute('hidden'),null);
     await motionPage.keyboard.press('Enter');
     assert.equal(await motion.getAttribute('aria-pressed'),'false');
     assert.equal(await motion.getAttribute('aria-label'),'Reduce artwork motion');
    }else{
     assert.notEqual(await motionPage.locator('canvas').getAttribute('hidden'),null);
    }
    await motionCtx.close();
   }
   await ctx.close();
  console.log(name,width,'PASS 9 routes');
 }
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
