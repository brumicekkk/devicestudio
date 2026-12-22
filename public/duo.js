/* Each participant owns one seat. The invite is passed only in the URL fragment. */
const duo=(()=>{
 const layer=document.createElement('dialog');layer.id='duo';document.body.append(layer);
 const callbar=document.createElement('div');callbar.id='callbar8';callbar.hidden=true;document.body.append(callbar);
 const audio=new Audio();audio.autoplay=true;audio.setAttribute('playsinline','');
 const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
 const bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
 const b64=x=>btoa(String.fromCharCode(...x));
 const safe=prefEscape;
 const pick=k=>catalog[k]?.name||'Čekám na připojení';
 const errors={expired:'Platnost místnosti skončila nebo ji někdo ukončil.',denied:'Tuto pozvánku už někdo využil nebo není platná.',setup:'Na Vercelu ještě chybí připojení k Upstash Redis. Po přidání proměnných znovu nasaď projekt.',slow:'Příliš mnoho požadavků. Zkus to za chvíli.',service:'Server je nedostupný. Ověř připojení a nastavení Redis.',network:'Spojení se serverem selhalo. Zkus to znovu.',bad:'Neplatná data místnosti.',offline:'Online místnost potřebuje nasazený projekt s API přes HTTPS. Samostatný HTML soubor umí jen místní chat.',crypto:'Zprávu se nepodařilo otevřít. Zkontroluj pozvánku.'};
 let room=null,incoming=null,model=1,lines=[],unread=0,timer=0,last='',draft='',busy=false,active=null,wait=false,loadFirst=false;
 const q=x=>layer.querySelector(x);
 const btn8=(k,t,icon='',cls='')=>'<button aria-label="'+safe(t)+'" type="button" class="'+cls+'" data-d8="'+k+'">'+(icon?I(icon):'')+'<span>'+t+'</span></button>';
 const local=()=>!isSecureContext||!/^https?:$/.test(location.protocol)||!crypto.subtle;
 const keyStore='ds8session';
 function persist(){
  try{if(room){const {id,secret,token,invite,model,seat}=room;sessionStorage.setItem(keyStore,JSON.stringify({id,secret,token,invite,model,seat}))}
  else sessionStorage.removeItem(keyStore)}catch{}
 }
 const head=t=>'<header>'+I('messages-square')+'<b>'+t+'</b>'+btn8('hide','Zavřít','x','icon8')+'</header>';
 function open(){if(!layer.open)layer.showModal()}
 function choose(){
  if(room)return roomView();
  layer.innerHTML=head('Duo')+'<section class="setup8"><h2>'+(incoming?'Připojit se ke kamarádovi':'Místnost pro dva')+'</h2><p>Vyber si svůj telefon pro zprávy a hlasové hovory.</p><div class="picks8">'+catalog.map(c=>'<button data-d8="model:'+c.id+'" aria-pressed="'+(c.id===model)+'">'+mini(c.id)+'<span>'+c.name+'<small>'+osVersion(c.id)+'</small></span>'+I(c.id===model?'circle-check':'circle')+'</button>').join('')+'</div><p class="err8" role="status">'+safe(last)+'</p>'+
  (local()?'<p>'+errors.offline+'</p>':btn8('start',incoming?'Připojit se':'Vytvořit pozvánku',incoming?'log-in':'link','primary8'))+
  '<p class="fine8">První člověk s odkazem získá druhé místo. Místnost zanikne za 24 hodin. Přístup si pamatuje tato karta prohlížeče. Mikrofon se vyžádá až při hovoru.</p></section>';
  open()
 }
 function rememberModel(id){
  const found=S.findIndex(x=>x.id===id);
  if(found<0)selectModel(choice===1?1:0,id);
  choice=S.findIndex(x=>x.id===id);mode='screens';immersive=false;reset('front')
 }
 function setMark(){
  const b=$('[data-do="duo"]');if(b){b.classList.toggle('joined8',!!room);b.dataset.unread=unread?String(Math.min(unread,99)):''}
 }
 function paint(){
  if(!room)return;
  const r=room,peer=pick(r.peer),title=last||(!r.seat?'Připojování…':r.peer==null?'Pozvi kamaráda':r.online?'Připojeno':'Druhý telefon je offline');
  const box=q('.d8log');
  if(box){
   const scroll=box.scrollHeight-box.scrollTop-box.clientHeight<85,old=box.scrollTop;
   q('.d8name').textContent=peer;q('.d8state').textContent=title;q('.d8state').classList.toggle('yes8',r.online&&!last);
   q('.d8invite').hidden=r.peer!=null||!r.invite;
   q('[data-d8=options]').disabled=!!active;
   q('.d8call').disabled=r.peer==null||!r.online||!!active;
   q('.d8send').disabled=!r.seat||busy;
   q('.d8who').textContent='Ty · '+pick(r.model);
   const seq=r.cursor+'-'+r.peer+'-'+lines.length;
   if(box.dataset.seq!==seq){
   box.dataset.seq=seq;box.innerHTML=lines.length?lines.map(x=>'<div class="'+(x.seat===r.seat?'sent8':'received8')+'"><b>'+safe(x.seat===r.seat?'Ty':pick(x.model))+'</b>'+safe(x.text)+'<small>'+x.time+'</small></div>').join(''):'<p>'+(!r.invite||r.peer!=null?'Tady začíná vaše konverzace.':'Pošli pozvánku jen svému kamarádovi. Zprávu můžeš napsat už teď.')+'</p>';
   box.scrollTop=scroll?box.scrollHeight:old;}
  }
  setMark()
 }
 function roomView(){
  if(!room)return choose();
  unread=0;
  layer.innerHTML=head('Duo')+'<div class="d8peer"><i>'+I('smartphone')+'</i><div><b class="d8name"></b><small class="d8state"></small></div>'+btn8('call','Volat','phone','d8call icon8')+btn8('options','Možnosti','ellipsis','icon8')+'</div><section class="d8invite">'+btn8('copy','Kopírovat odkaz','copy','primary8')+(navigator.share?btn8('share','Sdílet','share-2'):'')+'</section><div class="d8log" role="log" aria-live="polite"></div><small class="d8who"></small><form class="compose8"><input autocomplete="off" placeholder="Napsat zprávu…" aria-label="Zpráva" maxlength="700"><button class="d8send" aria-label="Odeslat">'+I('arrow-up')+'</button></form>';
  const inp=q('input');inp.value=draft;inp.oninput=()=>draft=inp.value;
  q('form').onsubmit=e=>{e.preventDefault();send()};open();paint();q('.d8log').scrollTop=q('.d8log').scrollHeight;presentCall()
 }
 function options(){
  if(!room)return;
  layer.innerHTML=head('Nastavení místnosti')+'<section class="setup8"><h2>'+pick(room.model)+'</h2><p>Změna modelu zachová tvoji stranu konverzace.</p><div class="picks8">'+catalog.map(c=>'<button data-d8="switch:'+c.id+'" aria-pressed="'+(c.id===room.model)+'">'+mini(c.id)+'<span>'+c.name+'</span>'+I(c.id===room.model?'circle-check':'circle')+'</button>').join('')+'</div><p>Posledních 100 událostí se ukládá zašifrovaně. Místnost vyprší '+new Date(room.expires).toLocaleString('cs-CZ')+'. Přístup zůstává v této kartě. Při hovoru může druhý účastník zjistit tvoji síťovou adresu.</p>'+btn8('back','Zpět ke zprávám','message-circle','primary8')+btn8('endroom','Ukončit místnost pro oba','trash-2','danger8')+'</section>'
 }
 async function request(r,op,data={}){
  if(local())throw Error('offline');
  let res,body;
  try{
   res=await fetch('/api/room',{method:'POST',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},body:JSON.stringify({op,room:r.id,token:r.token,model:r.model,since:r.cursor||0,...data})});
   body=await res.json()
  }catch{throw Error('network')}
  if(!res.ok||!['ok','closed'].includes(body.code))throw Error(body.code||'service');
  return body
 }
 async function importKey(r){
  const raw=Uint8Array.from(r.secret.match(/../g),v=>parseInt(v,16));
  r.key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 }
 const extra=(r,seat)=>new TextEncoder().encode(r.id+seat);
 async function post(data){
  const r=room;if(!r?.seat)throw Error('network');
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const body=new TextEncoder().encode(JSON.stringify({...data,model:r.model}));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:extra(r,r.seat)},r.key,body);
  const mid=hex(),packet=b64(new Uint8Array([...iv,...new Uint8Array(encrypted)]));
  for(let n=0;n<3;n++)try{
   if(room!==r)throw Error('expired');
   await request(r,'post',{packet,mid,since:2147483647});break
  }catch(e){if(n===2||!['slow','network'].includes(e.message))throw e;await torchPause(320+n*300)}
  schedule(0)
 }
 async function send(){
  if(!draft.trim()||busy)return;
  const text=draft;busy=true;paint();
  try{await post({type:'text',text:text.trim()});if(draft===text){draft='';if(q('.compose8 input'))q('.compose8 input').value=''}last=''}
  catch(e){last=errors[e.message]||errors.network}
  finally{busy=false;paint()}
 }
 function schedule(delay){clearTimeout(timer);if(room)timer=setTimeout(sync,delay)}
 let polling=false;
 async function sync(){
  if(!room)return;
  if(polling){schedule(200);return}
  if(document.hidden&&!active){schedule(8000);return}
  polling=true;const r=room;
  try{
   const res=await request(r,'sync');
   if(room!==r)return;
   await accept(r,res);last='';paint()
  }catch(e){if(r===room)fail(e)}
  finally{polling=false;schedule(active?1050:last?6500:layer.open?1900:5000)}
 }
 function fail(e){
  last=errors[e.message]||errors.network;
  if(['denied','expired'].includes(e.message)){clear();choose()}else paint()
 }
 async function accept(r,res){
  r.seat=res.seat;r.peer=res.peer;r.online=res.online;r.expires=res.expires;
  if(r.peer!=null&&r.invite){delete r.invite;persist()}
  const rows=res.rows||[];let seq=res.count-rows.length;
  for(const raw of rows){
   seq++;if(seq<=r.cursor)continue;
   const seat=raw[0],time=+raw.slice(1,14),data=bytes(raw.slice(14));let m;
   try{m=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:extra(r,seat)},r.key,data.slice(12))))}
   catch{r.cursor=seq;last=errors.crypto;continue}
   if(r!==room)return;
   r.cursor=seq;
   if(m?.type==='text'&&typeof m.text==='string'){
    lines.push({text:m.text.slice(0,700),model:Number(m.model),seat,time:new Date(time).toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})});if(lines.length>100)lines.shift();
    if(seat!==r.seat&&!loadFirst&&(!layer.open||!q('.d8log'))){unread++;tip('Duo · Nová zpráva od '+pick(r.peer));chime(devices[r.model],610)}
   }else if(!loadFirst&&seat!==r.seat&&res.now-time<45000)handleSignal(m)
  }
  r.cursor=Math.max(r.cursor,res.count);loadFirst=false
 }
 function clear(){
  stopMedia();clearTimeout(timer);room=null;draft='';unread=0;loadFirst=false;lines=[];incoming=null;persist();setMark();
  if(layer.open)layer.close();layer.replaceChildren()
 }
 async function start(){
  if(wait)return;wait=true;last='';loadFirst=false;
  const r={id:incoming?.id||hex(),secret:incoming?.secret||hex()+hex().slice(0,16),token:incoming?.token||hex(),invite:incoming?.invite||hex(),model,cursor:0};
  if(incoming)incoming.token=r.token;
  q('[data-d8=start]').disabled=true;
  try{
   await importKey(r);const res=await request(r,incoming?'join':'create',{invite:r.invite});
   room=r;incoming=null;last='';rememberModel(model);await accept(r,res);persist();roomView();schedule(1200)
  }catch(e){console.error(e.message);last=errors[e.message]||errors.network;choose()}
  finally{wait=false}
 }
 function inviteURL(){return location.origin+location.pathname+'#duo='+room.id+'.'+room.invite+'.'+room.secret}
 async function boot(){
  const m=location.hash.match(/^#duo=([a-f0-9]{48})\.([a-f0-9]{48})\.([a-f0-9]{64})$/);
  model=S[choice===1?1:0].id;
  if(m){incoming={id:m[1],invite:m[2],secret:m[3]};history.replaceState(null,'',location.pathname+location.search);choose();return}
  try{
   const r=JSON.parse(sessionStorage.getItem(keyStore));if(!r?.seat||local())return;
   await importKey(r);room=r;loadFirst=true;setMark();schedule(0)
  }catch{}
 }
 function show(s){
  if(!room){model=s?.id??S[choice===1?1:0].id;choose()}else roomView()
 }
 function presentCall(){
  if(!active){callbar.remove();return}
  const a=active,inc=a.state==='incoming',s={incoming:'Příchozí hovor',mic:'Čekám na mikrofon',ring:'Vyzvánění…',connecting:'Připojování…',live:'Hovor',retry:'Obnovuji spojení…'};
  const host=layer.open?layer:document.body;
  if(q('.d8call')){q('.d8call').disabled=true;q('[data-d8=options]').disabled=true}
  if(callbar.parentElement!==host)host.append(callbar);
  callbar.hidden=false;
  callbar.innerHTML='<div><b>'+safe(pick(room.peer))+'</b><small>'+s[a.state]+' <span id="seconds8"></span></small></div>'+
   (inc?btn8('answer','Přijmout','phone','accept8 icon8'):a.stream?btn8('mute',a.mute?'Zapnout zvuk':'Ztlumit',a.mute?'mic-off':'mic','icon8'):'')+
   (a.paused?btn8('play','Přehrát','volume-2','icon8'):'')+btn8('hang','Zavěsit','phone-off','hang8 icon8');
 }
 function stopMedia(){
  const a=active;active=null;
  if(a){clearTimeout(a.timeout);clearTimeout(a.retry);clearInterval(a.ticker);a.stream?.getTracks().forEach(t=>t.stop());a.pc?.close()}
  audio.pause();audio.srcObject=null;callbar.remove()
 }
 function hang(reason='Hovor ukončen',signal=true){
  if(!active)return;
  const id=active.id;stopMedia();paint();if(signal&&room)post({type:'hang',id}).catch(()=>{});
  last=reason;paint();tip(reason);
  if(q('.d8log')){let m=document.createElement('p');m.className='callResult8';m.textContent=reason;q('.d8log').after(m);setTimeout(()=>m.remove(),7500)}
 }
 function state(a,v){if(active!==a)return;a.state=v;presentCall();paint()}
 function callSession(id,state){
  const a=active={id,state,mute:false};
  a.timeout=setTimeout(()=>{if(active===a)hang('Čas pro připojení vypršel. Na některých sítích potřebuješ TURN.')},45000);presentCall();schedule(0);return a
 }
 async function startMic(a,caller){
  state(a,'mic');
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error('mic');
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(active!==a){stream.getTracks().forEach(t=>t.stop());return}
   a.stream=stream;
   const {ice}=await request(room,'ice',{since:2147483647});
   if(active!==a)return;
   const pc=a.pc=new RTCPeerConnection({iceServers:ice});
   for(const t of stream.getAudioTracks()){pc.addTrack(t,stream);t.onended=()=>{if(active===a)hang('Mikrofon se odpojil.')}}
   pc.ontrack=({track,streams})=>{
    if(active!==a)return;
    audio.srcObject=streams[0]||new MediaStream([track]);
    audio.play().catch(()=>{if(active===a){a.paused=true;presentCall()}})
   };
   pc.onconnectionstatechange=()=>{
    if(active!==a)return;
    if(pc.connectionState==='connected'){
     clearTimeout(a.timeout);clearTimeout(a.retry);state(a,'live');a.begin??=Date.now();
     a.ticker??=setInterval(()=>{let e=$('#seconds8');if(e)e.textContent=spanTime(Date.now()-a.begin)},500)
    }else if(pc.connectionState==='failed')hang('Hovor nelze spojit. Zkontroluj síť nebo přidej server TURN.');
    else if(pc.connectionState==='disconnected'){state(a,'retry');clearTimeout(a.retry);a.retry=setTimeout(()=>{if(active===a)hang('Spojení vypadlo.')},13000)}
   };
   state(a,caller?'ring':'connecting');
   await post({type:caller?'ring':'answerRing',id:a.id})
  }catch(e){if(active===a)hang(e.message==='network'?'Server je nedostupný.':'Mikrofon není dostupný. Zkontroluj oprávnění a HTTPS.')}
 }
 async function description(a,type){
  const pc=a.pc;
  await pc.setLocalDescription(type==='offer'?await pc.createOffer():await pc.createAnswer());
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()};
   const check=()=>{if(pc.iceGatheringState==='complete')done()};
   const timer=setTimeout(done,4500);pc.addEventListener('icegatheringstatechange',check);check()
  });
  if(active===a)await post({type,id:a.id,sdp:pc.localDescription.sdp})
 }
 async function handleSignal(m){
  if(!m||typeof m.id!=='string'||!/^[a-f0-9]{48}$/.test(m.id))return;
  if(m.type==='ring'){
   if(active){if(active.id!==m.id)post({type:'hang',id:m.id}).catch(()=>{});return}
   callSession(m.id,'incoming');chime(devices[room.model],660);return
  }
  const a=active;if(!a||m.id!==a.id)return;
  try{
   if(m.type==='hang'){hang('Druhý účastník zavěsil.',false);return}
   if(m.type==='answerRing'&&a.state==='ring'){state(a,'connecting');await description(a,'offer');return}
   if(['offer','answer'].includes(m.type)&&a.state==='connecting'&&a.pc&&typeof m.sdp==='string'){
    if(!/^m=audio /m.test(m.sdp)||/^m=(?!audio )/m.test(m.sdp))throw Error('audio');
    await a.pc.setRemoteDescription({type:m.type,sdp:m.sdp});
    if(m.type==='offer')await description(a,'answer')
   }
  }catch{if(active===a)hang('Hlasové spojení se nepodařilo sestavit.')}
 }
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-d8]');if(!button)return;
  const [k,v]=button.dataset.d8.split(':');
  try{
   if(k==='hide'){layer.close();return}
   if(k==='model'){model=+v;choose();return}
   if(k==='start')return await start();
   if(!room)return;
   if(k==='switch'&&!active){const r=room;await request(r,'model',{model:+v,since:2147483647});if(r!==room)return;r.model=+v;rememberModel(r.model);persist();roomView()}
   if(k==='back')roomView();
   if(k==='options'){if(!active)options();else tip('Nejdřív ukonči hovor.');return}
   if(k==='endroom'){button.dataset.d8='confirmend';button.querySelector('span').textContent='Opravdu smazat místnost?';return}
   if(k==='confirmend'){await request(room,'close');last='';clear();tip('Místnost smazána');return}
   if(k==='copy'){
    try{await navigator.clipboard.writeText(inviteURL());button.querySelector('span').textContent='Zkopírováno'}
    catch{const input=document.createElement('input');input.readOnly=true;input.value=inviteURL();input.className='link8';q('.d8invite').after(input);input.select()}
   }
   if(k==='share')await navigator.share({title:'Device Studio · Duo',url:inviteURL()});
   if(k==='call'&&!active&&room.online)await startMic(callSession(hex(),'mic'),true);
   if(k==='answer'&&active?.state==='incoming')await startMic(active,false);
   if(k==='hang')hang();
   if(k==='mute'&&active?.stream){active.mute=!active.mute;active.stream.getAudioTracks().forEach(t=>t.enabled=!active.mute);presentCall()}
   if(k==='play'&&active){await audio.play();if(active)active.paused=false;presentCall()}
  }catch(err){if(err.name!=='AbortError'){last=errors[err.message]||errors.network;paint();tip(last)}}
 });
 layer.onclose=()=>{presentCall();setMark()};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(20)});
 window.addEventListener('pagehide',()=>{stopMedia();clearTimeout(timer)});
 window.addEventListener('pageshow',()=>{if(room)schedule(0)});
 return {boot,show,setMark,bound:s=>room?.model===s.id,has:()=>!!room};
})();

