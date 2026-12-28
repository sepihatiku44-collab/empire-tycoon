(function(){
/* Legacy device-only awards are not server-verified. */
const names=["Harbor Rush","Tourism Boom","Food Festival","Green Energy","Manufacturing","Logistics Race","Startup Season","Retail Expo","Airport Upgrade","Construction Drive","Space Trade","City Arts","Global Commerce"];
const transport=[["Truck",9,12,1],["Train",30,32,2],["Ship",66,60,4]];
let quantities=[0,0,0],notice="",pending=false,verifiedWeek=null,cloudReady=false,active=false;
const db=()=>typeof CLOUD!=="undefined"&&CLOUD.userId()&&CLOUD.db()?CLOUD.db():null;
function scenario(){const clockOK=typeof CLOCK!=="undefined"&&CLOCK.ready;const d=new Date((clockOK?CLOCK.now():0)+28800000),day=Math.floor(d.getTime()/86400000),monday=day-(d.getUTCDay()+6)%7,w=((Math.floor(monday/7)%52)+52)%52;
const base=[1+w%3,Math.floor(w/3)%3,1+w%2],capacity=base.reduce((a,n,i)=>a+n*transport[i][1],0),budget=base.reduce((a,n,i)=>a+n*transport[i][2],0)+24;
return {id:monday,week:w,theme:names[Math.floor(w/4)],part:w%4+1,target:Math.floor(capacity*.76),budget,clockOK};}
const style=document.createElement("style");
style.textContent="#et-weekly{position:fixed;left:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:4;background:#086576;color:white;border:2px solid #ffe295;padding:10px 13px;border-radius:14px;box-shadow:0 5px 16px #0005;font-weight:800;max-width:52vw}#et-log-overlay{display:none;position:fixed;inset:0;z-index:100;background:#08232caa;align-items:flex-end;justify-content:center}#et-log-overlay.active{display:flex}#et-log-dialog{width:min(100%,520px);max-height:92dvh;overflow:auto;overscroll-behavior:contain;background:#fffdf7;padding:18px 18px calc(25px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;color:#16343c}#et-log-dialog h2{font-size:24px;margin:8px 0}#et-log-dialog p{margin:8px 0;line-height:1.5}#et-log-dialog button{background:#e4eee9;color:#183d3e;border-radius:10px;min-height:44px;padding:8px 14px;font-weight:750}#et-log-dialog .et-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #d1dfd8}#et-log-dialog .et-info{flex:1}#et-log-dialog .et-sub{font-size:13px;color:#557078}#et-log-dialog .et-counters{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0}#et-log-dialog .et-counters span{background:#e6f3f0;border-radius:10px;padding:9px 5px;text-align:center;font-size:12px}#et-log-dialog .et-counters b{display:block;font-size:19px}#et-log-dialog .et-submit{display:block;width:100%;background:#0b7d47;color:white;margin-top:12px}#et-log-dialog .et-submit:disabled{opacity:.5}#et-log-dialog button:focus-visible,#et-weekly:focus-visible{outline:3px solid #ffc347;outline-offset:2px}";
document.head.appendChild(style);
const button=document.createElement("button");button.id="et-weekly";button.textContent="🚢 Weekly Challenge";
const overlay=document.createElement("div");overlay.id="et-log-overlay";
const dialog=document.createElement("section");dialog.id="et-log-dialog";dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");dialog.setAttribute("aria-label","Weekly logistics challenge");
overlay.appendChild(dialog);document.body.append(button,overlay);
function close(){active=false;overlay.classList.remove("active");button.focus()}
function render(){const c=scenario(),cargo=quantities.reduce((a,n,i)=>a+n*transport[i][1],0),cost=quantities.reduce((a,n,i)=>a+n*transport[i][2],0),valid=cargo>=c.target&&cost<=c.budget,done=c.clockOK&&verifiedWeek===c.id;
dialog.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b>🚢 SEASONAL DISPATCH</b><button data-do="close" aria-label="Close">✕</button></div><h2>'+(c.clockOK?c.theme:'Offline practice')+'</h2><p class="et-sub">'+(c.clockOK?'Week '+(c.week+1)+' of 52 · Stage '+c.part+'/4 · verified Malaysia time':'Server time unavailable; medals cannot be claimed.')+'</p><p>Choose transport to deliver enough cargo within your budget. This practice puzzle does not spend your company money.</p><div class="et-counters"><span>Needed<b>'+c.target+'</b></span><span>Budget<b>$'+c.budget+'</b></span><span>Deadline<b>4h</b></span></div>'+
transport.map((t,i)=>'<div class="et-row"><div class="et-info"><b>'+t[0]+'</b><div class="et-sub">'+t[1]+' cargo · $'+t[2]+' · '+t[3]+'h</div></div><button data-do="minus" data-i="'+i+'" aria-label="Remove '+t[0]+'">−</button><b>'+quantities[i]+'</b><button data-do="plus" data-i="'+i+'" aria-label="Add '+t[0]+'">+</button></div>').join("")+
'<div class="et-counters"><span>Your cargo<b>'+cargo+'</b></span><span>Your cost<b>$'+cost+'</b></span><span>Plan<b>'+(valid?'READY':cost>c.budget?'OVER':'SHORT')+'</b></span></div>'+
(done?'<p role="status">🏅 This week’s medal was verified by the server.</p>':'')+(notice?'<p role="status">'+notice+'</p>':'')+
'<button class="et-submit" data-do="send" '+(!valid||done||pending?'disabled':'')+'>'+(pending?'Verifying…':done?'Medal earned':db()?'Verify dispatch':'Practice dispatch')+'</button><p class="et-sub">Only server-verified account medals count. No company money or materials are spent; unavailable server means practice only.</p>';
}

async function refreshMedal(){
 const c=scenario(),client=db(),user=typeof CLOUD!=="undefined"?CLOUD.userId():null;
 if(!c.clockOK||!client||!user)return;
 try{
  const {data,error}=await client.from('weekly_dispatch_medals').select('week_id').eq('user_id',user).eq('week_id',c.id).maybeSingle();
  if(error)throw error;
  if(!active||CLOUD.userId()!==user)return;
  cloudReady=true;verifiedWeek=data?c.id:null;render();
 }catch{cloudReady=false;if(active){notice='Medal server unavailable; practice only, no reward issued.';render()}}
}
async function claim(){
 const c=scenario(),cargo=quantities.reduce((a,n,j)=>a+n*transport[j][1],0),cost=quantities.reduce((a,n,j)=>a+n*transport[j][2],0);
 if(!c.clockOK){notice='Practice dispatch complete. Server time is unavailable, so no medal was awarded.';return render()}
 if(cargo<c.target||cost>c.budget){notice='Plan does not meet the contract.';return render()}
 const client=db(),user=typeof CLOUD!=="undefined"?CLOUD.userId():null;
 if(!client||!user||!cloudReady){notice='Practice complete. No verified medal: you are signed out or the server feature is unavailable.';return render()}
 if(pending)return;
 pending=true;notice='';render();
 try{
  const q=quantities.slice();
  const {data,error}=await client.rpc('claim_weekly_dispatch',{p_trucks:q[0],p_trains:q[1],p_ships:q[2]});
  if(error)throw error;
  if(!active||CLOUD.userId()!==user)return;
  if(data&&data.ok&&Number(data.week_id)===c.id){verifiedWeek=c.id;notice=data.already?'This week was already completed.':'🏅 Server-verified medal earned!'}
  else notice='Server did not approve the dispatch. No medal was granted.';
 }catch{if(active)notice='Unable to verify with the server. No medal was granted.'}
 finally{pending=false;if(active)render()}
}

button.addEventListener("click",()=>{active=true;notice="";verifiedWeek=null;cloudReady=false;render();overlay.classList.add("active");dialog.querySelector("button").focus();void refreshMedal()});
overlay.addEventListener("click",e=>{if(e.target===overlay)close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&overlay.classList.contains("active"))close()});
dialog.addEventListener("click",e=>{const b=e.target.closest("button[data-do]");if(!b)return;const act=b.dataset.do,i=Number(b.dataset.i);
if(act==="close"){close();return}if(act==="plus")quantities[i]=Math.min(25,quantities[i]+1);if(act==="minus")quantities[i]=Math.max(0,quantities[i]-1);
if(act==="send"){void claim();return}
render()});
})();