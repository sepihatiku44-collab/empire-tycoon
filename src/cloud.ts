
/* Cloud-only save system. Never write game progress into browser storage.
   Legacy browser copies may be READ on demand for a one-time verified Cloud import. */
const SUPA_URL = 'https://iiyzjmcytjpfivcppmle.supabase.co';
const SUPA_KEY = 'sb_publishable_KdsQrcrQdlEHDBTOc00YeA_uYN11_Mc';
const CLOUD = (() => {
  let sb:any=null,user:any=null,ready=false,clash:any=null,busy=false,last=0,status='',baseline=0;
  let inflight:Promise<boolean>|null=null,legacy:any=null,cloudRecord:any=null,blocked=false,wasPlaying=false;
  let saveTimer:any=null,dirty=false;
  /* a dropped connection is retried quietly this many times before play is paused */
  const QUIET=[2000,5000,10000],AUTO_RETRY=15000;
  let tries=0,retryTimer:any=null,offline=false;
  /* saves sent whose reply never came back: the server may have stored them all the same */
  let lost:{saved:number;data:string}[]=[];
  type Saved={ok:boolean;reason:string;net?:boolean;clash?:any};
  const table=()=>sb.from('saves');
  const must=(r:any)=>{if(r.error)throw r.error;return r.data};
  const parse=(c:any)=>{try{const d=JSON.parse(c.data);return d&&d.v===1&&d.started&&Number.isFinite(d.cash)&&Number.isFinite(d.saved)?d:null}catch{return null}};
  const equivalent=(a:any,b:any)=>!!a&&!!b&&a.saved===b.saved&&a.name===b.name&&a.cash===b.cash&&a.earned===b.earned;
  const readLegacy=()=>{
    if(!user)return null;
    let latest:any=null;
    for(const key of [KEY,'empire-tycoon-recovery-'+user.id,'empire-tycoon-before-restore-'+user.id]){
      try{const raw=localStorage.getItem(key),d=raw?JSON.parse(raw):null;
      if(d?.v===1&&d.started&&Number.isFinite(d.cash)&&Number.isFinite(d.saved)&&(!latest||d.saved>latest.saved))latest=d}
      catch{}
    }
    return latest;
  };
  const setStart=()=>{if(typeof showStart==='function')showStart()};
  function show(){
    const b=document.getElementById('csb');if(b)b.hidden=!sb||!!user;
    if(!playing&&!blocked)setStart(); // Never reopen the title screen during active play or a paused unsaved session.
    if(typeof ui!=='undefined'&&ui&&ui.v==='set')redraw();
  }
  const say=(s:string)=>{status=s;show()};
  const fail=(_:any)=>say('Cloud unavailable. Any new progress is NOT saved. Please retry.');
  const loadRemote=(d:any)=>!!d&&acceptCloudState(d);
  const fetchRow=async()=>must(await table().select('saved,data').eq('user_id',user.id).maybeSingle());
  const closeAsk=()=>document.getElementById('cloudask')?.remove();
  function ask(){
    if(!user||!clash)return;
    closeAsk();
    const cloud=parse(clash),mine=legacy;
    if(!cloud||!mine){say('Cloud conflict detected; game not overwritten.');return}
    const el=document.createElement('div');el.id='cloudask';document.body.append(el);
    el.style.cssText='position:fixed;inset:0;z-index:24;display:grid;place-items:center;padding:16px;background:#0f262cdd;overflow:auto';
    el.innerHTML='<div role="dialog" aria-modal="true" aria-label="Choose cloud or device save" style="width:min(420px,100%);padding:20px;border-radius:16px;background:var(--paper);color:var(--ink);display:grid;gap:12px">'
      +'<h3>Two versions of your company</h3><p>Cloud: '+esc(cloud.name)+' · '+fmt(cloud.cash)+'</p>'
      +'<p>Previous device copy: '+esc(mine.name)+' · '+fmt(mine.cash)+'</p>'
      +'<p class="note">Your older device copy will not be deleted. Cloud import requires server validation.</p>'
      +'<button type="button" class="b" data-cloud-choice="cloud">Use Cloud version</button>'
      +'<button type="button" class="b alt" data-cloud-choice="legacy">Import device version to Cloud</button></div>';
    el.querySelector<HTMLElement>('[data-cloud-choice="cloud"]').onclick=()=>{
      const c=clash;clash=null;legacy=null;closeAsk();
      if(loadRemote(parse(c))){baseline=c.saved;cloudRecord=c;ready=true;say('Cloud company loaded.')}
      else say('Cloud company could not be loaded.');
    };
    el.querySelector<HTMLElement>('[data-cloud-choice="legacy"]').onclick=()=>{closeAsk();void importLegacy()};
  }
  async function importLegacy(){
    const d=legacy||readLegacy();
    if(!user||!d)return;
    if(!confirm('Import older device company to Cloud? The server validates it first. Your old device copy will remain untouched.')){
      if(clash)ask();else if(!ready&&!playing)void sync(); // back to the choice, never a dead end
      return;
    }
    ready=false;say('Validating import with Cloud…');
    const res=await upload(d,true,baseline);
    if(res.ok){
      legacy=null;clash=null;ready=loadRemote(d);
      say(ready?'Legacy company imported and saved to Cloud.':'Cloud accepted import but failed to display it.');
    }else{
      clash=null;
      if(cloudRecord&&!playing){ready=loadRemote(parse(cloudRecord));baseline=cloudRecord.saved}
      else ready=true; // nothing stored yet, or a running company that must keep saving
      // Never discard an active in-memory company after failed import.
      say('Import was not accepted. Original Cloud company kept. '+res.reason);
    }
  }
  function recoveryPanel(){
    legacy=legacy||readLegacy();
    if(!legacy){toast('No older browser save was found. Progress uses Cloud only.','bad');return}
    document.getElementById('cloudlegacy')?.remove();
    const box=document.createElement('div');box.id='cloudlegacy';document.body.append(box);
    box.style.cssText='position:fixed;inset:0;z-index:25;display:grid;place-items:center;padding:16px;background:#0f262cdd';
    box.innerHTML='<div role="dialog" aria-modal="true" aria-label="Legacy company" style="width:min(420px,100%);padding:18px;border-radius:14px;background:var(--paper);display:grid;gap:12px">'
      +'<h3>Older device company</h3><p>'+esc(legacy.name)+' · '+fmt(legacy.cash)+'</p>'
      +'<p class="note">Read-only legacy copy. No new game data is saved in browser storage.</p>'
      +'<button type="button" class="b" data-legacy="import">Import to Cloud</button>'
      +'<button type="button" class="b alt" data-legacy="export">Download backup JSON</button>'
      +'<button type="button" class="b alt" data-legacy="close">Close</button></div>';
    box.querySelector<HTMLElement>('[data-legacy="close"]').onclick=()=>box.remove();
    box.querySelector<HTMLElement>('[data-legacy="import"]').onclick=()=>{box.remove();void importLegacy()};
    box.querySelector<HTMLElement>('[data-legacy="export"]').onclick=()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(legacy)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='empire-tycoon-legacy-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    };
  }
  async function sync(){
    const who=user;if(!who)return;
    ready=false;blocked=false;say('Loading verified Cloud company…');
    try{
      const c=await fetchRow();if(who!==user)return;
      cloudRecord=c;baseline=c?.saved||0;legacy=readLegacy();
      const remote=c?parse(c):null;
      if(c&&!remote){say('Cloud company is invalid. Contact support; server data unchanged.');return}
      if(remote){
        if(legacy&&legacy.saved>remote.saved&&!equivalent(legacy,remote)){
          clash=c;ask();say('Choose Cloud or newer device copy.');return;
        }
        if(!loadRemote(remote)){say('Cloud company failed to load.');return}
        ready=true;say('Cloud company loaded and ready.');return;
      }
      if(legacy){
        say('Older device company found; choose import or new Cloud company.');
        document.getElementById('cloudask')?.remove();
        const el=document.createElement('div');el.id='cloudask';document.body.append(el);
        el.style.cssText='position:fixed;inset:0;z-index:24;display:grid;place-items:center;padding:16px;background:#0f262cdd';
        el.innerHTML='<div role="dialog" aria-modal="true" style="background:var(--paper);padding:20px;border-radius:14px;display:grid;gap:12px"><h3>Older company found</h3><p>Import existing company to Cloud before playing?</p><button type="button" class="b" data-migrate="yes">Import to Cloud</button><button type="button" class="b alt" data-migrate="no">Start new Cloud company</button></div>';
        el.querySelector<HTMLElement>('[data-migrate="yes"]').onclick=()=>{el.remove();void importLegacy()};
        el.querySelector<HTMLElement>('[data-migrate="no"]').onclick=()=>{el.remove();legacy=null;ready=true;say('Ready for a new Cloud company.');};
        return;
      }
      ready=true;say('Signed in. New company will be saved to Cloud.');
    }catch(e){if(who===user)fail(e)}
  }
  async function upload(d:any,force=false,base=baseline):Promise<Saved>{
    if(!user||!sb)return{ok:false,reason:'Please sign in'};
    const sent=JSON.stringify(d);
    try{
      const {data:r,error}=await sb.functions.invoke('save',{body:{saved:d.saved,base,force,data:sent}});
      if(error)throw error;
      if(!r?.ok){
        if(r?.clash&&parse(r)){
          // Our own earlier save, stored although its reply was lost: carry on from it.
          if(lost.some(x=>x.saved===r.saved&&x.data===r.data)){lost=[];baseline=r.saved;return upload(d,force,r.saved)}
          return{ok:false,reason:'Cloud conflict; choose version',clash:r};
        }
        return{ok:false,reason:String(r?.refused||r?.error||'Server did not confirm save')};
      }
      baseline=d.saved;cloudRecord={saved:d.saved,data:sent};lost=[];
      return{ok:true,reason:''};
    }catch(e){lost=[...lost.slice(-4),{saved:d.saved,data:sent}];return{ok:false,reason:'Network or server error',net:true}}
  }
  const stopRetry=()=>{if(retryTimer){clearTimeout(retryTimer);retryTimer=null}};
  const retryIn=(ms:number,f:()=>void)=>{stopRetry();retryTimer=setTimeout(()=>{retryTimer=null;f()},ms)};
  const closeUnsaved=()=>{stopRetry();document.getElementById('cloud-unsaved')?.remove()};
  const resume=()=>{playing=wasPlaying;if(playing){document.getElementById('start').hidden=true;document.getElementById('play').hidden=false}};
  const backup=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='empire-tycoon-emergency.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  /* Another device saved first. Play stops until the player picks a version; nothing is overwritten before that. */
  function conflict(row:any){
    if(document.getElementById('cloud-unsaved'))closeUnsaved(); // already paused by it
    else if(!blocked){wasPlaying=playing;playing=false}
    blocked=true;ready=false;clash=row;cloudRecord=row;baseline=row.saved;legacy=null;stopRetry();closeAsk();
    const cloud=parse(row),el=document.createElement('div');el.id='cloudask';document.body.append(el);
    el.style.cssText='position:fixed;inset:0;z-index:27;display:grid;place-items:center;padding:16px;background:#0f262cdd;overflow:auto';
    el.innerHTML='<div role="alertdialog" aria-modal="true" aria-label="Choose which company to keep" style="width:min(420px,100%);padding:20px;border-radius:16px;background:var(--paper);color:var(--ink);display:grid;gap:12px">'
      +'<h3>Another device saved this company</h3><p>Cloud: '+esc(cloud.name)+' · '+fmt(cloud.cash)+'</p>'
      +'<p>This device: '+esc(S.name)+' · '+fmt(S.cash)+'</p>'
      +'<p class="note" role="alert">Choose which one to keep. The other one will be replaced.</p>'
      +'<button type="button" class="b" data-conflict="cloud">Use Cloud version</button>'
      +'<button type="button" class="b alt" data-conflict="mine">Keep this device’s version</button>'
      +'<button type="button" class="b alt" data-conflict="export">Download backup of this device</button></div>';
    const note=el.querySelector<HTMLElement>('[role="alert"]');
    el.querySelector<HTMLElement>('[data-conflict="export"]').onclick=backup;
    el.querySelector<HTMLElement>('[data-conflict="cloud"]').onclick=()=>{
      if(busy)return;
      clash=null;blocked=false;ready=true;
      if(!loadRemote(cloud)){clash=row;blocked=true;ready=false;note.textContent='The Cloud company could not be loaded.';return}
      closeAsk();if(typeof ui!=='undefined'&&ui)close();
      document.getElementById('play').hidden=true;tries=0;say('Cloud company loaded.');
    };
    el.querySelector<HTMLElement>('[data-conflict="mine"]').onclick=async()=>{
      if(busy)return;
      const who=user;busy=true;note.textContent='Saving this device’s version…';
      const d=JSON.parse(JSON.stringify(S));d.saved=Math.max(Date.now(),baseline+1,d.saved||0);S.saved=d.saved;
      const res=await upload(d,true,baseline);
      busy=false;if(who!==user)return;
      if(!res.ok){note.textContent='Not saved: '+res.reason+'. Try again, or use the Cloud version.';return}
      clash=null;blocked=false;ready=true;tries=0;closeAsk();say('This device’s company saved to Cloud.');resume();toast('Cloud save confirmed','good');
    };
  }
  async function retryUnsaved(){
    if(busy||clash||!document.getElementById('cloud-unsaved'))return;
    stopRetry();ready=true;blocked=false;
    const ok=await write(true);
    if(clash||!document.getElementById('cloud-unsaved'))return; // the conflict dialog has taken over
    if(ok){resume();closeUnsaved()}
    else{ready=false;blocked=true;say('Cloud still unavailable. Retry or export emergency copy.')}
  }
  addEventListener('online',()=>{if(offline)void retryUnsaved()});
  function warnUnsaved(reason:string){
    if(offline)retryIn(AUTO_RETRY,()=>void retryUnsaved()); // only a lost connection can mend itself
    blocked=true;ready=false;
    if(document.getElementById('cloud-unsaved'))return;
    wasPlaying=playing;playing=false;
    const box=document.createElement('div');box.id='cloud-unsaved';document.body.append(box);
    box.style.cssText='position:fixed;inset:0;z-index:27;display:grid;place-items:center;background:#0f262cdd;padding:16px;overflow:auto';
    box.innerHTML='<div role="alertdialog" aria-modal="true" aria-label="Cloud save unsuccessful" style="width:min(410px,100%);padding:20px;border-radius:16px;background:var(--paper);display:grid;gap:12px">'
      +'<h3>Cloud save NOT confirmed</h3><p>'+esc(reason)+'. Recent progress is only in memory. Do not close or reload this tab.</p>'
      +'<button type="button" class="b" data-cloud-unsaved="retry">Retry Cloud Save</button>'
      +'<button type="button" class="b alt" data-cloud-unsaved="export">Download emergency backup JSON</button></div>';
    box.querySelector<HTMLElement>('[data-cloud-unsaved="retry"]').onclick=()=>void retryUnsaved();
    box.querySelector<HTMLElement>('[data-cloud-unsaved="export"]').onclick=backup;
  }
  async function write(urgent=false):Promise<boolean>{
    if(!user||!ready||clash||!S.started)return false;
    if(inflight)return inflight;
    if(saveTimer){clearTimeout(saveTimer);saveTimer=null}
    stopRetry();dirty=false;
    const d=JSON.parse(JSON.stringify(S));
    d.saved=Math.max(Date.now(),baseline+1,d.saved||0);
    S.saved=d.saved;
    inflight=(async()=>{
      const who=user;busy=true;last=Date.now();
      const res=await upload(d,false,baseline);
      busy=false;if(who!==user)return false;
      offline=!!res.net;
      if(res.clash){conflict(res.clash);return false}
      if(res.net&&playing&&tries<QUIET.length){
        if(!tries)toast('Connection lost. Retrying the save…','bad');
        retryIn(QUIET[tries++],()=>void write(false));
        say('Connection lost. Retrying the save…');return false;
      }
      if(!res.ok){warnUnsaved('Cloud rejected save: '+res.reason);return false}
      if(tries&&playing&&!urgent)toast('Connection is back. Cloud save confirmed','good');
      tries=0;blocked=false;say('Cloud save confirmed at '+new Date().toLocaleTimeString());
      if(urgent)toast('Cloud save confirmed','good');
      if(dirty||S.saved!==d.saved)setTimeout(()=>{if(ready&&!blocked)void write(false)},1000);
      return true;
    })();
    try{return await inflight}finally{inflight=null}
  }
  function newPassword() {
    if (document.getElementById('cloudpw')) return;
    const el = document.createElement('div'); el.id = 'cloudpw';
    el.style.cssText = 'position:fixed;inset:0;z-index:21;display:grid;place-items:center;padding:16px;background:#0f262ccc';
    el.innerHTML = `<form style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(380px,100%);display:grid;gap:12px">
      <h3>Choose a new password</h3><label>New password<input name="password" type="password" required minlength="6" autocomplete="new-password" style="width:100%;box-sizing:border-box;padding:12px;font-size:16px"></label>
      <p class="note" role="alert" style="margin:0"></p><button type="submit" class="b">Save password</button></form>`;
    document.body.append(el);
    const form = el.querySelector('form');
    form.onsubmit = async (e: Event) => {
      e.preventDefault();
      const { error } = await sb.auth.updateUser({ password: String(new FormData(form).get('password')) });
      if (error) el.querySelector('p').textContent = error.message; else { el.remove(); toast('Password changed', 'good') }
    };
  }

  const closeLogin = () => document.getElementById('cloudin')?.remove();
  function signIn() {
    if (!sb || document.getElementById('cloudin')) return;
    const el = document.createElement('div'); el.id = 'cloudin';
    el.style.cssText = 'position:fixed;inset:0;z-index:19;display:grid;place-items:center;padding:16px;background:#0f262ccc;overflow:auto';
    const field = 'width:100%;box-sizing:border-box;margin-top:4px;padding:12px;font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)';
    el.innerHTML = `<form style="background:var(--paper);color:var(--ink);border-radius:18px;padding:18px;width:min(380px,100%);display:grid;gap:12px;text-align:left">
      <h3>Cloud save</h3>
      <label>Email<input name="email" type="email" required autocomplete="email" style="${field}"></label>
      <label>Password (6 characters or more)<input name="password" type="password" required minlength="6" autocomplete="current-password" style="${field}"></label>
      <p class="note" role="alert" style="margin:0"></p>
      <button type="submit" class="b" value="in">Sign in</button>
      <button type="submit" class="b alt" value="up">Create account</button>
      <button type="button" class="b alt" data-forgot>Forgot password?</button>
      <button type="button" class="b alt" data-cancel>Cancel</button></form>`;
    document.body.append(el);
    const form = el.querySelector('form'), note = el.querySelector('p');
    el.querySelector<HTMLElement>('[data-cancel]').onclick = closeLogin;
    el.querySelector<HTMLElement>('[data-forgot]').onclick = async () => {
      const email = String(new FormData(form).get('email')).trim();
      if (!email.includes('@')) { note.textContent = 'Type your email first.'; return }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      note.textContent = error ? error.message : 'If that address has an account, a reset email is on its way.';
    };
    form.onsubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      const create = (e.submitter as HTMLButtonElement)?.value === 'up', data = new FormData(form);
      const login = { email: String(data.get('email')).trim(), password: String(data.get('password')) };
      note.textContent = 'Please wait…';
      try {
        const { data: got, error } = create ? await sb.auth.signUp(login) : await sb.auth.signInWithPassword(login);
        if (error) note.textContent = error.message;
        else if (!got.session) note.textContent = 'Check your email to confirm the account, then sign in.';
        else closeLogin();
      } catch (err) { note.textContent = 'No connection. Try again.' }
    };
  }


  const script=(src:string)=>new Promise<void>((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ok();s.onerror=no;document.head.append(s)});
  async function start(){
    if(!/(\.github\.io|^localhost)$/.test(location.hostname))return;
    try{
      await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js');
      sb=(window as any).supabase.createClient(SUPA_URL,SUPA_KEY);
    }catch{sb=null;setStart();return}
    const b=document.createElement('button');b.type='button';b.id='csb';b.className='b alt';b.dataset.a='csign';b.textContent='Sign in to Cloud';
    document.getElementById('sf').append(b);
    sb.auth.onAuthStateChange((event:string,session:any)=>{
      if(event==='PASSWORD_RECOVERY')setTimeout(newPassword,0);
      const u=session?session.user:null;
      if((u&&u.id)===(user&&user.id))return show();
      const oldUser=user;
      user=u;ready=false;clash=null;baseline=0;cloudRecord=null;blocked=false;tries=0;offline=false;lost=[];closeUnsaved();closeAsk();
      if(oldUser&&oldUser.id!==u?.id)cloudAccountChanged();
      if(u)setTimeout(sync,0);
      else say('Sign in required: Cloud-only save.');
      show();setTimeout(()=>SHOP.signedChange(),0);
    });
    show();
  }
  void start();
  return{
    signIn,recoveryPanel,available:()=>!!sb,userId:()=>user?.id||'',db:():any=>user?sb:null,
    signedIn:()=>!!user&&ready&&!clash,canPlay:()=>!!user&&ready&&!clash&&!blocked,
    statusText:()=>status,
    retryLoad:()=>{if(!user||playing||blocked||busy||clash)return false;void sync();return true},
    async saveNow(){return write(true)},
    async players():Promise<any[]>{if(!user)throw Error('Sign in first');return must(await sb.from('players').select('user_id,name,worth,score,city,taxpayer').order('worth',{ascending:false}).limit(50))},
    publish:async()=>{if(!user||!playing)return;if(!S.set.share){must(await sb.from('players').delete().eq('user_id',user.id));return}save();await write(true)},
    signOut(){if(playing&&!confirm('Sign out? Only the last Cloud-confirmed save survives a reload.'))return;void sb?.auth.signOut()},
    async use(which:string){if(!clash)return;if(which==='local')return importLegacy();const c=clash;clash=null;legacy=null;closeAsk();const d=parse(c);if(d&&loadRemote(d)){baseline=c.saved;cloudRecord=c;ready=true;say('Cloud company selected.')}else say('Cloud company could not be loaded.')},
    push(urgent?:boolean){if(blocked||!ready||!user)return;dirty=true;
      if(urgent){if(saveTimer){clearTimeout(saveTimer);saveTimer=null}void write(true);return}
      if(!saveTimer&&!retryTimer)saveTimer=setTimeout(()=>{saveTimer=null;void write(false)},1000);
    },
    async wipe(){if(!user||!ready||busy)return false;try{
      must(await sb.from('players').delete().eq('user_id',user.id));must(await table().delete().eq('user_id',user.id));
      baseline=0;cloudRecord=null;return true;
    }catch(e){fail(e);return false}},
    panel(){if(!sb)return '<p class="note">Cloud unavailable. Sign in when connection returns.</p>';
      return '<h3 class="sec">Cloud-only save</h3>'+(user
      ?'<p class="note">'+esc(user.email||'Signed in')+' — '+esc(status)+'. No game progress is stored on this browser.</p>'
        +(readLegacy()?'<button type="button" class="b alt" data-a="crecovery">Older device save (import/export)</button>':'')
        +'<button type="button" class="b alt" data-a="csignout">Sign out</button>'
      :'<p class="note">Sign in to play. Progress is saved only after Cloud confirms it.</p><button type="button" class="b alt" data-a="csign">Sign in with email</button>');
    }
  };
})();
