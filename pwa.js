'use strict';
(() => {
  // Starts immediately so the draft controls can always use this shared status.
  let online = navigator.onLine !== false;
  let checking = null;
  let retryTimer=null;
  const broadcast = value => {
    if (online === value) { scheduleRetry(); return value; }
    online=value;
    window.dispatchEvent(new CustomEvent('tb-connectivity-change',{detail:{online}}));
    scheduleRetry();
    return online;
  };
  function check(){
    if(navigator.onLine===false) return Promise.resolve(broadcast(false));
    if(checking) return checking;
    checking=(async()=>{
      const abort=new AbortController();
      const timeout=setTimeout(()=>abort.abort(),4500);
      try{
        // This is deliberately not a service worker cache route. HTTP responses
        // (including auth errors) prove a network response: do not call those offline.
        await fetch(new URL('connectivity.txt',document.baseURI),{
          credentials:'same-origin',cache:'no-store',redirect:'manual',signal:abort.signal
        });
        return broadcast(navigator.onLine!==false);
      }catch(_){return broadcast(false);}
      finally{clearTimeout(timeout);}
    })().finally(()=>{checking=null;});
    return checking;
  }
  function scheduleRetry(){
    clearTimeout(retryTimer);retryTimer=null;
    // Some mobile networks leave navigator.onLine true without usable data.
    // Probe only while disconnected and visible, never during normal reading.
    if(!online && navigator.onLine!==false && document.visibilityState==='visible') retryTimer=setTimeout(()=>void check(),15000);
  }
  window.TechBuddysConnectivity={isOnline:()=>online,check};
  window.addEventListener('offline',()=>broadcast(false));
  window.addEventListener('online',()=>{void check();});
  window.addEventListener('pageshow',()=>{void check();});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible') void check(); else {clearTimeout(retryTimer);retryTimer=null;}
  });

  let installPrompt=null;
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const installEvent=event=>{
    event.preventDefault();
    installPrompt=event;
    renderInstall();
  };
  window.addEventListener('beforeinstallprompt',installEvent);
  window.addEventListener('appinstalled',()=>{installPrompt=null;renderInstall();});

  let ui;
  let state=null;
  let busy=false;
  let worker=null;
  let errorText='';
  let isSupported=('serviceWorker' in navigator && window.isSecureContext);
  let timer=null;

  function renderInstall(){
    if(!ui) return;
    const installed=standalone();
    ui.install.hidden=!installPrompt||installed;
    if(installed) ui.installText.textContent='You’re using the installed app.';
    else if(installPrompt) ui.installText.textContent='Add Tech Buddys to your home screen or desktop.';
    else ui.installText.textContent='On iPhone or iPad, open Safari, tap Share, then Add to Home Screen. On a desktop, use your browser’s install or Add to Dock menu if available.';
  }
  function render(){
    if(!ui) return;
    ui.banner.hidden=online;
    document.body.classList.toggle('tb-offline',!online);
    const hasCopies=state && state.pages>0;
    ui.bannerText.textContent=hasCopies
      ? 'You’re offline. Saved pages and local drafts are still available.'
      : 'You’re offline. This open page stays here; unsaved pages need a connection.';
    ui.save.disabled=busy||!online||!worker;
    ui.clear.disabled=busy||!worker||!state||!state.enabled;
    ui.save.textContent=(state&&state.enabled&&!state.ready)?'Retry saving pages':'Save for offline';
    if(!isSupported) ui.ready.textContent='Offline reading is not supported in this browser. Local drafts may still work.';
    else if(errorText) ui.ready.textContent=errorText;
    else if(busy) ui.ready.textContent='Saving or clearing local pages…';
    else if(!state) ui.ready.textContent='Preparing offline reading after your first visit…';
    else if(!state.enabled) ui.ready.textContent='Saved pages were cleared. Saving is paused until you choose to save again.';
    else if(state.ready) {
      const stamp=state.savedAt&&new Date(state.savedAt);
      let date='';
      try {if(stamp&&Number.isFinite(stamp.getTime())) date=' Last saved '+new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(stamp)+'.';}catch(_){}
      ui.ready.textContent='All 9 pages and their assets are saved on this browser.'+date;
    }
    else ui.ready.textContent=state.pages+' of '+state.totalPages+' pages and '+state.assets+' of '+state.totalAssets+' assets saved. Reconnect and retry to finish.';
    ui.save.hidden=Boolean(state&&state.ready);
    renderInstall();
  }
  function message(type,ms=7000){
    return new Promise((resolve,reject)=>{
      if(!worker){reject(new Error('Offline setup is not ready.'));return;}
      const ch=new MessageChannel();
      let settled=false;
      const finish=(ok,data)=>{
        if(settled)return;settled=true;clearTimeout(timeout);ch.port1.close();
        ok?resolve(data):reject(new Error(data));
      };
      const timeout=setTimeout(()=>finish(false,'Offline storage response timed out; check again when connected.'),ms);
      ch.port1.onmessage=e=>{
        const data=e.data;
        if(!data||data.error) finish(false,data?.error||'Offline storage is unavailable.');
        else finish(true,data);
      };
      try{worker.postMessage({type},[ch.port2]);}catch(_){finish(false,'Offline setup is not ready.');}
    });
  }
  async function refresh(){
    if(!worker||busy)return;
    try{state=await message('TB_STATUS');errorText='';}
    catch(e){errorText=e.message;}
    render();
  }
  async function change(type){
    if(busy||!worker)return;
    // Save only after a fresh network probe. Clearing is local and works offline.
    if(type==='TB_SAVE_OFFLINE' && !(await check())) return;
    busy=true;errorText='';render();
    try{state=await message(type,120000);}
    catch(e){errorText=e.message;}
    finally{busy=false;render();}
  }
  function setupUi(){
    const banner=document.createElement('aside');
    banner.className='tb-offline-banner';banner.hidden=true;
    banner.setAttribute('role','status');banner.setAttribute('aria-live','polite');
    const bannerLabel=document.createElement('strong');bannerLabel.textContent='Offline mode';
    const bannerText=document.createElement('span');
    const retryButton=document.createElement('button');retryButton.type='button';retryButton.className='tb-retry-connection';retryButton.textContent='Check connection';
    retryButton.addEventListener('click',()=>void check());
    banner.append(bannerLabel,bannerText,retryButton);document.body.append(banner);

    const panel=document.createElement('section');
    panel.className='tb-pwa-panel';
    panel.setAttribute('aria-label','Offline reading and install');
    const details=document.createElement('details');
    const summary=document.createElement('summary');summary.textContent='Take Tech Buddys with you';
    const content=document.createElement('div');content.className='tb-pwa-content';
    const copy=document.createElement('p');
    copy.textContent='Read saved community pages without data. Saved pages and drafts stay on this browser; they can remain accessible offline even after signing out. Avoid confidential details on shared devices.';
    const ready=document.createElement('p');ready.className='tb-pwa-state';ready.setAttribute('role','status');ready.setAttribute('aria-live','polite');
    const controls=document.createElement('div');controls.className='tb-pwa-actions';
    const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent='Save for offline';
    const clearButton=document.createElement('button');clearButton.type='button';clearButton.textContent='Clear saved pages';clearButton.className='tb-pwa-secondary';
    controls.append(saveButton,clearButton);
    const installText=document.createElement('p');
    const install=document.createElement('button');install.type='button';install.hidden=true;install.textContent='Install app';
    const fine=document.createElement('p');fine.className='tb-pwa-note';
    fine.textContent='GitHub reviews, X Spaces and other external links need an internet connection. Clearing pages does not remove local drafts: use each draft’s clear control.';
    content.append(copy,ready,controls,installText,install,fine);
    details.append(summary,content);panel.append(details);
    const footer=document.querySelector('footer');
    if(footer) footer.before(panel);else document.body.append(panel);
    ui={banner,bannerText,details,ready,save:saveButton,clear:clearButton,install,installText};
    saveButton.addEventListener('click',()=>void change('TB_SAVE_OFFLINE'));
    clearButton.addEventListener('click',()=>void change('TB_CLEAR_OFFLINE'));
    details.addEventListener('toggle',()=>{if(details.open) void refresh();});
    install.addEventListener('click',async()=>{
      if(!installPrompt)return;
      const prompt=installPrompt;installPrompt=null;renderInstall();
      try{await prompt.prompt();await prompt.userChoice;}catch(_){/* Browser owns install outcome. */}
      renderInstall();
    });
    render();
  }
  async function initialise(){
    setupUi();
    void check();
    if(!isSupported)return;
    try{
      const registration=await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});
      const sync=()=>{worker=registration.active||navigator.serviceWorker.controller;if(worker&&timer)clearTimeout(timer);void refresh();};
      navigator.serviceWorker.addEventListener('controllerchange',sync);
      sync();
      navigator.serviceWorker.ready.then(reg=>{worker=reg.active;if(timer)clearTimeout(timer);void refresh();}).catch(()=>{});
      // Never promise availability while the worker is still installing.
      timer=setTimeout(()=>{
        if(!worker){errorText='Offline pages are not ready yet. Reopen this page while connected to retry.';render();}
      },120000);
    }catch(_){
      errorText='Offline reading could not be prepared in this browser.';
      render();
    }
  }
  window.addEventListener('tb-connectivity-change',()=>{render();if(online) void refresh();});
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>void initialise(),{once:true});
  else void initialise();
})();
