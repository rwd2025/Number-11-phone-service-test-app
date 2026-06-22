/* SBA-A001-RWD-MASTER-015 - Build 012-015 Wire-Up Pack
   Adds invoice completion, signatures, photos, job status, dispatcher/Twilio test hooks,
   settings test center, and safer cross-module workflow wiring. */
(function(){
  const BUILD='SBA-A001-RWD-MASTER-015';
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const uid=p=>(p||'ID')+'-'+Date.now()+'-'+Math.random().toString(16).slice(2,6);
  const ok=t=>{try{ if(typeof toast==='function') toast(t); else console.log(t);}catch(e){console.log(t)}};
  const save=()=>{try{ if(typeof saveState==='function') saveState(); else localStorage.setItem('rwdAppState',JSON.stringify(window.state||{})); }catch(e){console.warn(e)}};
  const money=n=>{try{return (window.money?window.money(Number(n||0)):'$'+Number(n||0).toFixed(2));}catch(e){return '$'+Number(n||0).toFixed(2)}};
  const getState=()=>{window.state=window.state||{}; return window.state};
  const ensure=()=>{const s=getState(); s.workorders=Array.isArray(s.workorders)?s.workorders:[]; s.invoices=Array.isArray(s.invoices)?s.invoices:[]; s.customers=Array.isArray(s.customers)?s.customers:[]; s.schedule=Array.isArray(s.schedule)?s.schedule:[]; s.phoneLeads=Array.isArray(s.phoneLeads)?s.phoneLeads:[]; s.settings=s.settings||{}; s.settings.laborRate=Number(s.settings.laborRate||120); s.dispatcher=s.dispatcher||{}; s.auditLog=Array.isArray(s.auditLog)?s.auditLog:[]; return s;};
  function val(id){return $('#'+id)?.value||''}
  function setVal(id,v){const el=$('#'+id); if(el) el.value=v??'';}
  function activeWO(){const s=ensure(); let w=s.workorders.find(x=>x.id===s.activeWorkOrderId); if(!w && s.workorders.length){w=s.workorders[0]; s.activeWorkOrderId=w.id;} return w;}
  function woText(w){return [w?.complaint||w?.desc,w?.cause&&('Cause: '+w.cause),w?.correction&&('Correction: '+w.correction),w?.notes].filter(Boolean).join('\n');}
  function invoiceFromForm(extra={}){
    ensure();
    const hours=Number(val('invHours')||extra.hours||0), rate=Number(val('invRate')||val('invRateTop')||extra.rate||state.settings.laborRate||120);
    const total = (hours*rate)+Number(val('invCall')||0)+Number(val('invTravel')||0)+Number(val('invParts')||0)+Number(val('invSupplies')||0)+Number(val('invFees')||0)-Number(val('invDiscount')||0);
    return Object.assign({
      id: extra.id||uid('INV'), customer: val('invCustomer')||extra.customer||'', truck: val('invTruck')||extra.truck||'',
      work: val('invWork')||extra.work||'', parts: val('invPartsList')||extra.parts||'', notes: val('invNotes')||extra.notes||'',
      hours, rate, call:Number(val('invCall')||0), travel:Number(val('invTravel')||0), partsTotal:Number(val('invParts')||0),
      supplies:Number(val('invSupplies')||0), fees:Number(val('invFees')||0), discount:Number(val('invDiscount')||0),
      total, status: $('#rwd015InvStatus')?.value||extra.status||'Draft', date:new Date().toLocaleString(), workOrderId: state.pendingInvoiceFromWO?.woId||extra.workOrderId||state.activeWorkOrderId||''
    }, extra);
  }
  function addAudit(type, msg){const s=ensure(); s.auditLog.unshift({type,msg,build:BUILD,time:new Date().toLocaleString()}); s.auditLog=s.auditLog.slice(0,100); save();}
  function beep(kind='normal'){
    try{const AC=window.AudioContext||window.webkitAudioContext; const ctx=new AC(); const osc=ctx.createOscillator(); const gain=ctx.createGain(); osc.frequency.value=kind==='roadside'?880:520; gain.gain.value=.08; osc.connect(gain); gain.connect(ctx.destination); osc.start(); setTimeout(()=>{osc.stop();ctx.close()}, kind==='roadside'?700:250);}catch(e){ok('Sound test not supported until user taps screen');}
  }
  window.rwd015Beep=beep;
  window.rwd015SaveInvoiceComplete=function(){const s=ensure(); const inv=invoiceFromForm(); const sig=$('#rwd015SigPad'); if(sig && sig.dataset.signed==='yes') inv.signature={data:sig.toDataURL('image/png'), date:new Date().toLocaleString(), name:inv.customer||'Customer'}; if(window.rwd015InvoicePhotos) inv.photos=window.rwd015InvoicePhotos; const old=s.invoices.findIndex(x=>x.id===inv.id); if(old>=0) s.invoices[old]=inv; else s.invoices.unshift(inv); if(inv.workOrderId){const w=s.workorders.find(x=>x.id===inv.workOrderId); if(w) w.status=inv.status==='Paid'?'Paid':'Invoiced';} addAudit('invoice','Saved invoice '+(inv.customer||inv.id)); ok('Invoice saved and wired to work order'); if(typeof setRoute==='function') setRoute('invoices');};
  window.rwd015TextInvoice=function(){const inv=invoiceFromForm(); const msg=`Rolling Wrench Diesel invoice for ${inv.customer||'customer'} total ${money(inv.total)}. Reply with any questions. 260-502-6222`; location.href='sms:?&body='+encodeURIComponent(msg);};
  window.rwd015EmailInvoice=function(){const inv=invoiceFromForm(); const body=`Rolling Wrench Diesel\n\nCustomer: ${inv.customer}\nTruck: ${inv.truck}\nWork:\n${inv.work}\n\nTotal: ${money(inv.total)}\n\nThank you.`; location.href='mailto:?subject='+encodeURIComponent('Rolling Wrench Diesel Invoice')+'&body='+encodeURIComponent(body);};
  window.rwd015AddActiveWOPhotos=function(files){const w=activeWO(); if(!w){ok('Open or create a work order first');return;} w.photos=w.photos||[]; Array.from(files||[]).slice(0,8).forEach(f=>{const r=new FileReader(); r.onload=()=>{w.photos.push({name:f.name,data:r.result,time:new Date().toLocaleString()}); save(); ok('Photo added to work order'); if(typeof setRoute==='function') setRoute('workorders');}; r.readAsDataURL(f);});};
  window.rwd015CreateDemoFlow=function(){const s=ensure(); const id=uid('WO'); const c={id:uid('CUS'), name:'Test Customer', phone:'260-502-6222', company:'Rolling Wrench Diesel Test'}; s.customers.unshift(c); s.schedule.unshift({id:uid('SCH'), customer:c.name, title:'Test Scheduled Job', type:'Shop', status:'Scheduled', date:new Date().toLocaleDateString(), time:new Date().toLocaleTimeString()}); s.workorders.unshift({id,customer:c.name,truck:'Test Truck',complaint:'Demo workflow test',status:'Scheduled',date:new Date().toLocaleString()}); s.activeWorkOrderId=id; addAudit('test','Created demo Customer → Schedule → Work Order'); ok('Demo workflow created'); if(typeof setRoute==='function') setRoute('workorders');};
  window.rwd015TwilioPayload=function(){const s=ensure(); const payload={CallSid:'TEST-CALL-'+Date.now(), From:'+12605026222', To:s.dispatcher.twilioNumber||'Twilio test number', Body:'Customer needs roadside service. Truck no start. Albion Indiana.', created:new Date().toISOString()}; alert(JSON.stringify(payload,null,2)); addAudit('twilio','Generated Twilio test payload');};
  window.rwd015WireLead=function(lead){const s=ensure(); lead=lead||s.phoneLeads[0]||{}; const name=lead.customer||lead.name||'Phone Lead'; const phone=lead.phone||lead.from||''; let cust=s.customers.find(c=>(c.phone&&c.phone===phone)||(c.name===name)); if(!cust){cust={id:uid('CUS'),name,phone,company:lead.company||'',created:new Date().toLocaleString()}; s.customers.unshift(c);} const wo={id:uid('WO'),customer:name,truck:lead.truck||lead.unit||'',complaint:lead.problem||lead.issue||lead.notes||'Phone dispatcher call',status:lead.roadside?'Urgent':'Scheduled',date:new Date().toLocaleString(),source:'dispatcher'}; s.workorders.unshift(wo); s.activeWorkOrderId=wo.id; s.schedule.unshift({id:uid('SCH'),customer:name,title:(lead.roadside?'Roadside: ':'Shop: ')+(lead.problem||'Phone job'),type:lead.roadside?'Roadside':'Shop',status:'Scheduled',date:lead.requestedDate||new Date().toLocaleDateString(),time:lead.requestedTime||'',workOrderId:wo.id}); addAudit('dispatcher','Phone lead wired to customer, schedule, work order'); save(); ok('Lead sent to Customer → Schedule → Work Order'); if(lead.roadside) beep('roadside'); if(typeof setRoute==='function') setRoute('workorders');};

  function addInvoiceCompletionPanel(){
    const screen=$('#screen'); if(!screen || $('#rwd015InvoicePanel')) return;
    const panel=document.createElement('section'); panel.id='rwd015InvoicePanel'; panel.className='rwd015-panel';
    panel.innerHTML=`<h3>Build 012 Invoice Completion</h3><div class="two-col"><label>Status<select id="rwd015InvStatus"><option>Draft</option><option>Sent</option><option>Approved</option><option>Invoiced</option><option>Paid</option></select></label><label>Attach Invoice Photos<input id="rwd015InvPhotos" type="file" accept="image/*" multiple></label></div><div class="sig-wrap"><b>Customer Signature</b><canvas id="rwd015SigPad" width="620" height="180"></canvas><div class="smart-action-row"><button id="rwd015ClearSig">Clear Signature</button><button id="rwd015SaveInvoice">Save Completed Invoice</button><button onclick="window.print()">Print / Save PDF</button><button id="rwd015TextInv">Text Invoice</button><button id="rwd015EmailInv">Email Invoice</button></div></div><div id="rwd015InvPhotoList" class="thumb-row"></div>`;
    screen.appendChild(panel);
    const c=$('#rwd015SigPad'), ctx=c.getContext('2d'); let draw=false; ctx.lineWidth=3; ctx.lineCap='round';
    const pos=e=>{const r=c.getBoundingClientRect(); const t=e.touches&&e.touches[0]; return {x:(t?t.clientX:e.clientX)-r.left,y:(t?t.clientY:e.clientY)-r.top};};
    ['mousedown','touchstart'].forEach(ev=>c.addEventListener(ev,e=>{draw=true; const p=pos(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); e.preventDefault();}));
    ['mousemove','touchmove'].forEach(ev=>c.addEventListener(ev,e=>{if(!draw)return; const p=pos(e); ctx.lineTo(p.x,p.y); ctx.stroke(); c.dataset.signed='yes'; e.preventDefault();}));
    ['mouseup','mouseleave','touchend'].forEach(ev=>c.addEventListener(ev,()=>draw=false));
    $('#rwd015ClearSig').onclick=()=>{ctx.clearRect(0,0,c.width,c.height); c.dataset.signed='no';};
    $('#rwd015SaveInvoice').onclick=window.rwd015SaveInvoiceComplete; $('#rwd015TextInv').onclick=window.rwd015TextInvoice; $('#rwd015EmailInv').onclick=window.rwd015EmailInvoice;
    $('#rwd015InvPhotos').onchange=e=>{window.rwd015InvoicePhotos=[]; Array.from(e.target.files||[]).slice(0,8).forEach(f=>{const r=new FileReader(); r.onload=()=>{window.rwd015InvoicePhotos.push({name:f.name,data:r.result,time:new Date().toLocaleString()}); $('#rwd015InvPhotoList').insertAdjacentHTML('beforeend',`<img src="${r.result}" alt="${esc(f.name)}">`);}; r.readAsDataURL(f);});};
  }
  function addWorkOrderPanel(){
    const screen=$('#screen'); if(!screen || $('#rwd015WOPanel')) return; const w=activeWO();
    const photos=(w?.photos||[]).map(p=>`<img src="${p.data}" title="${esc(p.name)}">`).join('');
    const panel=document.createElement('section'); panel.id='rwd015WOPanel'; panel.className='rwd015-panel';
    panel.innerHTML=`<h3>Build 012 Work Order Attachments & Status</h3><p class="muted">Add photos, update job status, then push the selected work order straight to invoice.</p><div class="two-col"><label>Attach Work Order Photos<input id="rwd015WOPhotos" type="file" accept="image/*" multiple></label><label>Quick Status<select id="rwd015WOStatus"><option>New</option><option>Scheduled</option><option>In Progress</option><option>Waiting Parts</option><option>Completed</option><option>Invoiced</option><option>Paid</option><option>Urgent</option></select></label></div><div class="smart-action-row"><button id="rwd015SaveWOStatus">Save Status</button><button id="rwd015WOToInv">Create Invoice From This Work Order</button><button id="rwd015RoadAlert">Roadside Alert Test</button></div><div class="thumb-row">${photos}</div>`;
    screen.appendChild(panel); const sel=$('#rwd015WOStatus'); if(sel&&w) sel.value=w.status||'New';
    $('#rwd015WOPhotos').onchange=e=>window.rwd015AddActiveWOPhotos(e.target.files);
    $('#rwd015SaveWOStatus').onclick=()=>{const ww=activeWO(); if(ww){ww.status=$('#rwd015WOStatus').value; save(); ok('Work order status saved'); if(typeof setRoute==='function') setRoute('workorders');}};
    $('#rwd015WOToInv').onclick=()=>{const ww=activeWO(); if(window.rwd011AddWOToInvoice&&ww) window.rwd011AddWOToInvoice(ww.id,true); else ok('Select work order first');};
    $('#rwd015RoadAlert').onclick=()=>{document.body.classList.add('rwd-roadside-alert'); beep('roadside'); setTimeout(()=>document.body.classList.remove('rwd-roadside-alert'),2500);};
  }
  function addSettingsTestCenter(){
    const screen=$('#screen'); if(!screen || $('#rwd015SettingsPanel')) return; ensure();
    const panel=document.createElement('section'); panel.id='rwd015SettingsPanel'; panel.className='rwd015-panel';
    panel.innerHTML=`<h3>Build 015 Test Center & Twilio Wiring</h3><div class="two-col"><label>Twilio Test Number<input id="rwd015TwilioNum" value="${esc(state.dispatcher.twilioNumber||'')}"></label><label>Webhook URL<input id="rwd015Webhook" placeholder="https://your-backend/twilio/incoming-call" value="${esc(state.dispatcher.webhookUrl||'')}"></label></div><div class="smart-action-row"><button id="rwd015SaveTwilio">Save Twilio Settings</button><button id="rwd015TestSound">Test Sound</button><button id="rwd015TestStorage">Test Storage</button><button id="rwd015TestPayload">Test Twilio Payload</button><button id="rwd015DemoFlow">Create Demo Workflow</button></div><div class="output"><b>Locked baseline:</b> Build 011 working. Builds 012-015 are wired on top of it: signatures, photos, statuses, dispatcher workflow, Twilio test settings, and release checks.</div></section>`;
    screen.appendChild(panel);
    $('#rwd015SaveTwilio').onclick=()=>{ensure(); state.dispatcher.twilioNumber=val('rwd015TwilioNum'); state.dispatcher.webhookUrl=val('rwd015Webhook'); addAudit('settings','Saved Twilio dispatcher settings'); ok('Twilio settings saved');};
    $('#rwd015TestSound').onclick=()=>beep(); $('#rwd015TestStorage').onclick=()=>{localStorage.setItem('rwd015Test',String(Date.now())); ok(localStorage.getItem('rwd015Test')?'Storage OK':'Storage failed');};
    $('#rwd015TestPayload').onclick=window.rwd015TwilioPayload; $('#rwd015DemoFlow').onclick=window.rwd015CreateDemoFlow;
  }
  function addDispatcherPanel(){
    const screen=$('#screen'); if(!screen || $('#rwd015DispatcherPanel')) return; ensure();
    const panel=document.createElement('section'); panel.id='rwd015DispatcherPanel'; panel.className='rwd015-panel roadside-panel';
    panel.innerHTML=`<h3>Build 013 Dispatcher Wire-Up</h3><p class="muted">Create a call lead here or use Twilio later. One tap sends it to Customer → Schedule → Work Order.</p><div class="two-col"><label>Name<input id="leadName"></label><label>Phone<input id="leadPhone"></label><label>Truck / Unit<input id="leadTruck"></label><label>Requested Time<input id="leadTime"></label></div><label>Problem / Location<textarea id="leadProblem"></textarea></label><label class="toggle-line"><input id="leadRoadside" type="checkbox"> Roadside / urgent call</label><div class="smart-action-row"><button id="rwd015MakeLead">Send Lead To App</button><button id="rwd015RedAlert">Red Roadside Alert</button></div></section>`;
    screen.appendChild(panel);
    $('#rwd015MakeLead').onclick=()=>window.rwd015WireLead({name:val('leadName'),phone:val('leadPhone'),truck:val('leadTruck'),problem:val('leadProblem'),requestedTime:val('leadTime'),roadside:$('#leadRoadside')?.checked});
    $('#rwd015RedAlert').onclick=()=>{document.body.classList.add('rwd-roadside-alert'); beep('roadside'); setTimeout(()=>document.body.classList.remove('rwd-roadside-alert'),3000);};
  }
  function addSchedulePanel(){const screen=$('#screen'); if(!screen || $('#rwd015SchedulePanel')) return; ensure(); const items=state.schedule.slice(0,8).map(j=>`<button class="invoice-pick-card" onclick="setRoute&&setRoute('workorders')"><b>${esc(j.title||j.customer||'Scheduled Job')}</b><small>${esc((j.date||'')+' '+(j.time||'')+' '+(j.status||''))}</small></button>`).join('')||'<div class="output">No scheduled jobs yet.</div>'; const p=document.createElement('section'); p.id='rwd015SchedulePanel'; p.className='rwd015-panel'; p.innerHTML=`<h3>Build 014 Schedule Wire-Up</h3><p class="muted">Scheduled jobs now link into the work order workflow.</p>${items}`; screen.appendChild(p);}
  function patchRoute(name, injector){const s=ensure(); if(!window.routes || !routes[name]) return; if(routes[name]._rwd015) return; const base=routes[name]; routes[name]=function(){base.apply(this,arguments); setTimeout(injector,60);}; routes[name]._rwd015=true;}
  function boot(){ensure(); document.title=BUILD+' Rolling Wrench Diesel Command Center'; document.body.classList.add('rwd015'); patchRoute('invoices',addInvoiceCompletionPanel); patchRoute('workorders',addWorkOrderPanel); patchRoute('settings',addSettingsTestCenter); ['phoneai','phone','dispatcher','communications'].forEach(r=>patchRoute(r,addDispatcherPanel)); patchRoute('schedule',addSchedulePanel); addAudit('boot','Build 012-015 wire-up loaded'); if(location.hash){} }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,200)); else setTimeout(boot,200);
})();
