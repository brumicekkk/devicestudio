const mobile=()=>innerWidth<=735,short=()=>innerHeight<520,pi=Math.PI,stage=$('#scene'),masks=$$('.mask'),shadows=$$('.oval'),modal=$('dialog');
let gloss=1,choice=mobile()?0:2,mode='screens',view='front',zoom=1,yaw=pi,pitch=0,px=0,py=0,raf=0,urls=[],night=false,timer,measure=false;
const seg=(group,items,sel)=>items.map(([a,t,i])=>act(group+':'+a,(i?I(i):'')+t,'','aria-pressed="'+(a===sel)+'"')).join('');
function panel(t,body){
 modal.scrollTop=0;modal.innerHTML='<div class="dialogtitle"><h2>'+t+'</h2>'+btn('close','x','Close dialog')+'</div>'+body;
 if(!modal.open)modal.showModal()
}
function tip(txt){
 const el=$('#notice');el.hidden=false;el.textContent=txt;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)
}
function mini(id){
 return '<i class="mini m'+id+'" style="--finish:'+factory[id]+'"><i></i></i>'
}
function picker(i){
 panel('Choose phone '+(i?'B':'A'),catalog.map(c=>act('pickmodel:'+i+':'+c.id,mini(c.id)+'<span><b>'+c.name+'</b><small>'+c.finish+' · '+c.storage+'</small></span>'+(S[i].id===c.id?I('check'):S[1-i].id===c.id?I('arrow-right-left'):I('plus')),'option')).join('')+'<p>Choosing the other active phone swaps the pair. Each phone keeps its own apps and pictures until reload.</p>')
}
function selectModel(i,id){
 releaseLight();
 if(S[1-i].id===id)S.reverse();
 else if(S[i].id!==id){
  let old=S[i];old.playing=false;clearInterval(old.beat);old.torch=false;
  S[i]=devices[id]
 }
 updateSlots();S.forEach(render);if(choice!==2)choice=i;modal.close();reset(view)
}
function syncPower(){
 const mb=$('#mobilelamp');
 if(mb)mb.classList.toggle('on',S.some((s,i)=>s.torch&&(choice===2||choice===i)));
 for(let i of [0,1]){
  const s=S[i],c=catalog[s.id],el=$('#model'+i);
  el.innerHTML=act('pickslot:'+i,'<em>'+(i?'B':'A')+'</em><span><b>'+ (mobile()?c.short:c.name)+I('chevron-down')+'</b><small>'+(mode==='screens'?(mobile()&&s.id===0?'HyperOS 2 · Black':systems[i]+' · '+c.finish):mode==='compare'?c.storage:size[i])+'</small></span>','choosephone','aria-label="Choose phone '+(i?'B':'A')+', '+c.name+'"')+
   (mode==='screens'||mode==='orbit'?'<div class="modelbtn">'+btn('lamp:'+i,'flashlight','Toggle model flashlight',s.torch?'on':'')+(mode==='screens'?btn('power:'+i,'power',s.page==='off'?'Wake phone':'Lock phone',s.page==='off'?'on':''):'')+'</div>':'');
  el.classList.toggle('inactive',mode!=='compare'&&choice!==2&&choice!==i)
 }
}
const remote8=payload[0].startsWith('assets/');
const downloading8=new Map();
async function getPhone8(id){
 if(phones[id])return phones[id];
 if(downloading8.has(id))return downloading8.get(id);
 const pending=(async()=>{
  const r=await fetch(payload[id]);if(!r.ok||!r.body)throw Error('Missing model');
  const obj=await load(r.body);
  phones[id]=obj;requestDraw();return obj
 })();
 downloading8.set(id,pending);
 try{return await pending}finally{downloading8.delete(id)}
}
function visiblePhones8(){
 if(!ready||!remote8||!gl||mode==='compare')return;
 S.forEach((s,i)=>{
  if(choice===2||choice===i||view==='overlay')getPhone8(s.id).catch(()=>tip('3D download failed. Select this model to retry.'))
 })
}
function refresh(){
 visiblePhones8();
 saveStudio();
 const use=mode==='screens',comp=mode==='compare',inside=mode==='inside',over=view==='overlay',open=!use&&!comp;
 lab.classList.remove('immersive');if(!use)immersive=false;
 lab.className=(use?'use':'inspect')+(choice===2?' pair':'')+(comp?' comparing':'');
 lab.classList.toggle('immersive',immersive);
 document.body.classList.toggle('night',night);
 $('#modes').innerHTML=seg('mode',[['screens','Screens','smartphone'],['orbit','3D view','box'],['inside','Teardown','layers'],['compare','Compare','columns-2']],mode);
 $('.tools').innerHTML=act('duo',I('messages-square')+'Duo')+act('real','')+(use&&!immersive?btn('immerse','maximize-2','Enlarge screens'):'')+btn('theme',night?'sun':'moon','Switch studio theme')+btn('export','download','Download models')+btn('help','circle-help','Guide');
 lightStatus();$('#swap').innerHTML=I('arrow-right-left');
 stage.hidden=comp;$('#comparison').hidden=!comp;$('#foot').hidden=comp;
 $('#which').innerHTML=seg('choose',[[0,'A'],[2,'Both'],[1,'B']],over?2:choice);
 $('#which').hidden=over;
 $('#hints').innerHTML=use?'Swipe up for apps <i></i> Pull down left for alerts, right for controls':inside?'Illustrative internals · '+(view==='exploded'?'Drag to rotate':'Tap a numbered part'):over?'Aligned at the base · Slide to reveal':'Drag to rotate · Pinch or scroll to zoom';
 $('#actionset').innerHTML=use?act('jump7',I('grid-2x2')+'<span>Open</span>','','aria-label="Open an app or screen"')+btn('osMenu','layers-2','Choose OS version')+act('dualcam',I('camera')+'Cameras')+act('lockboth',I('lock-keyhole')+'Lock'):over?btn('fit','scan','Fit view'):btn('spin',spinning?'pause':'rotate-3d',spinning?'Pause rotation':'Spin model',spinning?'on':'')+(inside?'':btn('paintmenu','palette','Change finish')+btn('shine',gloss===1?'sun':gloss===0?'sun-dim':'sun-medium','Cycle reflections'))+((inside&&view!=='exploded'||view==='macro')?btn('pins',hidePins?'map-pin':'map-pin-off','Toggle part markers'):'')+btn('fit','scan','Reset position');
 if((use||mode==='orbit')&&!over)$('#actionset').insertAdjacentHTML('afterbegin',act('quickLight',I('flashlight'),'','id="mobilelamp" aria-label="Toggle flashlight on visible phones" title="Toggle simulated light"'));
 if(immersive)$('#actionset').innerHTML=btn('screenhome','house','Home')+btn('screenback','arrow-left','Back')+btn('screenpower','power','Power')+act('immerse',I('minimize-2')+'Exit');
 $('#viewtools').hidden=!open;
 $('#viewtools').innerHTML=seg('view',inside?[['board','Boards'],['shield','Shields'],['exploded','Exploded']]:[['back','Back'],['front','Front'],['side','Side'],['top','Top'],['ports','Base'],['macro','Lenses'],['overlay','Size']],view);
 if(inside&&view==='exploded'){
  $('#viewtools').innerHTML+='<input id="separation" title="Layer separation" aria-label="Layer separation" type="range" min="0" max="100" value="'+spread*100+'">';
  $('#separation').oninput=e=>{spread=e.target.value/100;requestDraw()}
 }
 $('.rail').hidden=!open||over||!!marked&&mobile();
 $('.rail').innerHTML=btn('plus','plus','Zoom in')+'<output></output>'+btn('minus','minus','Zoom out');
 $('#overlay').hidden=!over;if(over)overlayTool();
 mobileTools8();camButton8();duo.setMark();syncPower();buildPins();if(comp)compare();requestDraw()
}
function reset(v){
 inspectPart=false;view=v;zoom=1;px=py=0;marked=null;hidePins=false;spinning=false;
 [yaw,pitch]=({front:[pi,0],side:[pi/2,0],ports:[0,-pi/2],top:[0,pi/2],exploded:[1.28,-.16]})[v]||[0,0];
 refresh()
}
function requestDraw(){if(!raf)raf=requestAnimationFrame(t=>{raf=0;if(spinning){yaw+=Math.min(55,t-lastTick)*.00074;lastTick=t;requestDraw()}draw()})}
function draw(){
 if(!ready||mode==='compare')return;
 let w=C.clientWidth,h=C.clientHeight;if(!w||!h)return;
 let dp=Math.min(spinning?1.18:Math.max(1.7,devicePixelRatio),2.6,2950/Math.max(w,h)),W=Math.round(w*dp),H=Math.round(h*dp);
 if(C.width!==W||C.height!==H){C.width=W;C.height=H}
 if(gl){gl.viewport(0,0,W,H);gl.disable(gl.SCISSOR_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
 let use=mode==='screens',over=view==='overlay',pair=choice===2&&!over,ports=['ports','top'].includes(view),macro=view==='macro',exp=view==='exploded',narrow=mobile();
 let top=immersive?2:use?12:short()?38:56,bot=immersive?3:over?88:marked?(narrow?145:114):narrow&&!use?55:17;
 let height=Math.max(50,h-top-bot),cy=top+height/2,span=Math.min(w*.498,Math.max(440,Math.min(w*.41,h*.77)));
 let maxH=choice===2||over?Math.max(...S.map(o=>dimensions[o.id].h)):dimensions[S[choice].id].h;
 const crop=S.some((s,i)=>s.id===4&&(choice===2||i===choice))?74:55;let unit=Math.min(height/(macro?crop:ports?27:exp?183:maxH+1),(pair?span:w)/(macro?crop:exp?143:ports?92:86));
 if(!narrow&&!use&&pair)unit=Math.min(unit,(w-128)/2/(macro?crop:exp?146:90));
 if(immersive)unit=Math.min(height/maxH,(pair?span:w)/79);
 if(inspectPart&&marked){let target=macro?19:pinList(marked.i)[marked.j].name==='Battery'?74:32;unit=Math.min(height,(pair?span:w))*1/target}
 let c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch),U=unit*zoom;
 if(gl){
  gl.enable(gl.SCISSOR_TEST);gl.uniformMatrix3fv(loc.R,false,[c,b*s,-a*s,0,a,b,s,-b*c,a*c]);gl.uniform2f(loc.scale,U*2/w,U*2/h);
  gl.uniform1i(loc.studioNight,night?1:0)
 }
 const plan=layerPlan(),ruler=$('.ruler');
 ruler.hidden=!over;ruler.style.height=maxH*U+'px';ruler.style.top=cy-maxH*U/2+'px';ruler.style.setProperty('--step',U*5+'px');
 for(let i of [0,1]){
  let node=phone(i),mask=masks[i],shadow=shadows[i],active=choice===2||choice===i||over,st=S[i],id=st.id,d=dimensions[id];
  let x=w/2+(pair?span*(i-.5):0)+px,y=cy+py+(over?(maxH-d.h)*U/2:0);
  mask.hidden=inspectPart||!active||over||macro||a*c>-.05||mode==='inside'&&!exp;shadow.hidden=inspectPart||!active||over||macro||ports||exp||zoom>1.1||Math.abs(b)>.12;
  if(!active){$('#leg'+i).hidden=true;lamps[i].hidden=spills[i].hidden=$('#marks'+i).hidden=true;continue}
  shadow.style.cssText='left:'+x+'px;top:'+(y+U*d.h/2+3)+'px;width:'+U*(d.w*Math.abs(c)+10)+'px;--tall:'+U*(d.h-6)+'px';
  let cw=d.sw,ch=d.sh,dy=d.sy,z=-d.t/2+plan[2];
  let A=-c*cw*U/390,B=b*s*cw*U/390,D=a*ch*U/870,tx=x+U*s*z-A*195,ty=y-U*(a*dy-b*c*z)-B*195-D*435;
  node.style.transform='matrix('+[A,B,0,D,tx,ty].join(',')+')';
  node.style.borderRadius=(d.sr*390/d.sw)+'px';
  mask.style.clipPath=pair?(i?'inset(0 0 0 50%)':'inset(0 50% 0 0)'):'none';
  let focus=partAt(i),mid=focus?(focus.opticalCenter||focus.point):macro?d.macro:[0,0,0];
  const legend=$('#leg'+i);legend.hidden=!focus;
  if(focus){
   let mm=[.1,.2,.5,1,2,5,10,20,50].filter(q=>q*U<Math.min(96,(pair?span:w)*.4)).pop()||.1;
   legend.innerHTML='<b>'+focus.name+'</b><i style="width:'+mm*U+'px"></i>'+mm+' mm';
   legend.style.left=(pair?i? w*.75:w*.25:w*.5)+'px';legend.style.bottom=bot+'px'
  }
  const project=(X,Y,Z)=>[x+U*(c*(X-mid[0])+s*(Z-mid[2])),y-U*(b*s*(X-mid[0])+a*(Y-mid[1])-b*c*(Z-mid[2]))];
  positionPins(i,project,a*c,w,pair);
  showLight(i,st.torch,project(...d.flash),U,a*c,w,h,x,y,s,b*c,pair);
  if(!gl||!phones[id]){node.style.boxShadow='0 0 0 10px #08080b,0 0 0 13px #909295';continue}
  node.style.boxShadow='';
  let l=Math.round(over?W/2+(peel-.5)*Math.max(...S.map(ss=>dimensions[ss.id].w))*U*dp:W/2);l=Math.min(W,Math.max(0,l));
  if(pair||over)gl.scissor(i===0?0:l,0,i===0?l:W-l,H);else gl.scissor(0,0,W,H);
  gl.uniform3f(loc.move,(x-w/2)/U,(h/2-y)/U,0);
  gl.uniform1f(loc.gloss,gloss);gl.uniform1i(loc.model,id);gl.uniform1i(loc.torch,st.torch?1:0);
  gl.uniform4fv(loc['optics[0]'],d.lens.flatMap(q=>q.slice(0,4)));
  gl.uniform3fv(loc.limits,d.lens.map(q=>q[4]-(id>=2?.146:0)));gl.uniform4f(loc.led,...d.flash,id===4?3.08:id===2?2.62:2.27);
  let paint=finishes[st.finish][2],lastGroup=-1;
  for(let {vao,mat,acc,base,name,group,part,idx} of phones[id].displayList){
   let off=plan[group];if(off==null)continue;
   if(group!==lastGroup){lastGroup=group;gl.uniform3f(loc.center,mid[0],mid[1],mid[2]-off);gl.uniform1i(loc.piece,part)}
   const quad=id===4&&st.quad8&&mode==='orbit',badge=quad&&['ZEISS mark','ZEISS type','Coating'].includes(name);
   if(badge)gl.uniform3f(loc.center,mid[0]-(name==='Coating'?4.95:10.8),mid[1]-(name==='Coating'?0:10.90),mid[2]-off);
   gl.uniform3fv(loc.col,!paint?base:name==='Rear glass'?paint:name==='Main rail'?paint.map(t=>t*.58+.08):name==='Silver wordmark'?[.86,.86,.92]:base);gl.uniform1f(loc.rough,mat.roughnessFactor);gl.uniform1f(loc.metal,mat.metallicFactor);
   gl.uniform1i(loc.display,mat.baseColorTexture?1:0);gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,acc.count,acc.componentType,idx);
   if(quad&&name.startsWith('14 mm |')){
    gl.uniform3f(loc.center,mid[0]+21.6,mid[1],mid[2]-off);
    gl.drawElements(gl.TRIANGLES,acc.count,acc.componentType,idx);
    gl.uniform3f(loc.center,mid[0],mid[1],mid[2]-off)
   }else if(badge)gl.uniform3f(loc.center,mid[0],mid[1],mid[2]-off)
  }
 }
 if(gl)gl.disable(gl.SCISSOR_TEST);
 $('.rail output').textContent=Math.round(zoom*100)+'%';
}
function popup(a){
 if(a==='export'&&gl&&remote8&&catalog.some(p=>!phones[p.id])){
  panel('3D models','<p id="allModels8">Preparing all five downloads…</p>');
  const marker=$('#allModels8');
  Promise.all(catalog.map(p=>getPhone8(p.id))).then(()=>{
   if(modal.open&&marker.isConnected)popup('export')
  }).catch(()=>{marker.textContent='Cannot load every model. Check the connection and try again.'});
  return
 }
 if(a==='help')panel('Device Studio','<p>Tap the grid button to open the same app on both phones. On a keyboard use / for the app picker, Home for the launcher and F for focus. Device choices, OS versions and theme are remembered where browser storage is available. App data stays in memory.</p><p>Tap the diagonal arrows to enlarge the screens. Choose either model name to change phones. Use A, Both or B to focus the view. Tap the power icon twice to see a lock screen.</p><p><b>Screens</b> · Swipe up for apps or start at the very bottom for recents. Use the layers button to switch OS versions. Swipe an alert sideways to dismiss it. Tap the activity by the camera cutout to control music, timers and the model light. On HyperOS 4, tap the lock screen sliders to style the clock. Swipe sideways between home pages. Pull down left for alerts or right for controls. Tap the bottom edge to go home. Draw in Sketch and share to the other phone with Nearby.</p><p><b>3D view</b> · Drag to turn, pinch or scroll to zoom, Shift + drag to pan. Tap a numbered part, then use the magnifier to inspect it. The scale shows model millimetres. Use the arrows to step through the parts. Size lets you slide between models at one scale.</p><p><b>Teardown</b> · Choose Boards or Shields, then tap a numbered part. Drag the Exploded slider to separate the layers. Interiors and small hardware are approximate.</p><p><b>Compare</b> · Filter specs, save a CSV, compare framing and check the sources.</p><p>Stock-style screens use sample content. App shortcuts open local simulations. The OS, weather and camera scenes are simulations. Duo opens a private two-person room. The microphone is used only for calls. The LED feature requests camera access. On mobile, tap the active model to change it, or the centre button to display both. Reloading clears phone data.</p>');
 else if(!phones.length)panel('3D models','<p>Open in a browser with WebGL 2 and gzip decompression to load and export the models.</p>');else panel('3D models','<p>GLB files with grouped components, factory finishes and static displays. The interactive interfaces run in this HTML.</p>'+catalog.map((p,i)=>{
 if(!phones[i])return '';
 if(!urls[i])urls[i]=URL.createObjectURL(new Blob([phones[i].buffer],{type:'model/gltf-binary'}));
 return '<a class="option" download="'+p.name.replaceAll(' ','-')+'.glb" href="'+urls[i]+'">'+mini(i)+'<span><b>'+p.name+'</b><small>'+phones[i].faces.toLocaleString('en-US')+' triangles</small></span>'+I('download')+'</a>'
 }).join(''))
}
function dual(app){
 if(!mobile()||app!=='camera')choice=2;mode='screens';S.forEach(s=>{s.page=app;s.lock=app==='lock';render(s)});reset('front')
}
document.addEventListener('click',e=>{
 if(e.composedPath().some(el=>el.classList?.contains('phone')))return;
 if(e.target===modal){modal.close();return}
 const event=e.target.closest('button')?.dataset.do;if(!event)return;
 const menu8=e.target.closest('.mobileMenu8');if(menu8)modal.close();
 const [a,v,z]=event.split(':'),n=Number(v);
 switch(a){
 case 'close':modal.close();break;
 case 'pickslot':mobilePick8(n);break;
 case 'pickmodel':selectModel(n,+z);break;
 case 'duo':duo.show();break;
 case 'more8':mobileMenu8();break;
 case 'swap':if(mobile()&&!menu8){choice=choice===2?0:2;reset(view)}else selectModel(0,S[1].id);break;
 case 'choose':choice=n;reset(view);break;
 case 'white':modal.close();$('#whiteout').hidden=false;break;
 case 'shadeOff':$('#whiteout').hidden=true;break;
 case 'mode':if(['orbit','inside'].includes(v)&&!gl){tip('3D needs WebGL 2 and a supported browser');return}mode=v;reset(({screens:'front',orbit:'back',inside:'board',compare:'specs'})[v]);break;
 case 'view':if(v==='overlay')choice=2;reset(v);break;
 case 'theme':night=!night;refresh();break;
 case 'export':case 'help':popup(a);break;
 case 'offLED':releaseLight();break;
 case 'real':askLED();break;
 case 'enableLED':connectLED(n);break;
 case 'quickLight':{
 const lit=S.some((s,i)=>s.torch&&(choice===2||choice===i));
 S.forEach((s,i)=>{if((choice===2||choice===i)&&s.torch===lit)perform(s,'toggle:torch')});break
 }
 case 'lamp':perform(S[n],'toggle:torch');if(choice!==2&&choice!==n){choice=n;refresh()}break;
 case 'power':perform(S[n],'power');if(choice!==2&&choice!==n){choice=n;refresh()}break;
 case 'jump7':jumpMenu();break;
 case 'scope7':choice=n;refresh();jumpMenu();break;
 case 'open7':open7(v);break;
 case 'osMenu':profileMenu();break;
 case 'osPick':changeProfile(n,+z);break;
 case 'dualcam':if(S.every(s=>s.page==='camera'))paired8(choice===1?1:0);else dual('camera');break;
 case 'quad8':devices[4].quad8=!devices[4].quad8;modal.close();reset('macro');break;
 case 'lockboth':dual('lock');break;
 case 'paintmenu':showPaint();break;
 case 'paint':S.forEach((s,i)=>{if(choice===2||choice===i)s.finish=n});modal.close();requestDraw();break;
 case 'spin':spinning=!spinning;lastTick=performance.now();refresh();break;
 case 'immerse':immersive=!immersive;refresh();break;
 case 'screenhome':case 'screenback':case 'screenpower':S.forEach((s,i)=>{if((choice===2||choice===i)&&(s.page!=='off'||a==='screenpower')){if(a==='screenhome'&&s.page==='home')s.desk=0;perform(s,a.slice(6))}});break;
 case 'closer':focusPart(!inspectPart);refresh();break;
 case 'pins':if(inspectPart)focusPart(false);hidePins=!hidePins;marked=null;refresh();break;
 case 'shine':gloss=(gloss+1)%3;tip(['Matte','Natural reflections','Bright reflections'][gloss]);requestDraw();break;
 case 'fit':reset(view);break;
 case 'plus':case 'minus':magnify(a==='plus'?1.25:.8);break;
 case 'pin':marked={i:n,j:+z};spinning=false;refresh();break;
 case 'unpin':if(inspectPart)focusPart(false);marked=null;refresh();break;
 case 'nextpin':case 'prevpin':{if(inspectPart)focusPart(true);const len=pinList(marked.i).length;marked.j=(marked.j+(a==='nextpin'?1:-1)+len)%len;updateDetail();requestDraw();break}
 case 'ctab':compareTab=v;compare();break;
 case 'diff':diffOnly=!diffOnly;e.target.closest('button').setAttribute('aria-pressed',diffOnly);renderTable();break;
 case 'csv':csv();break;
 case 'allrows':specQuery='';compareGroup=-1;diffOnly=false;compare();break;
 case 'focal':zoomIndex=n;compare();break;
 case 'nextScene':setScene=1-setScene;compare();break
 }
});
function magnify(k){if(mode==='screens'||view==='overlay')return;let z=Math.max(.56,Math.min(6,zoom*k));px*=z/zoom;py*=z/zoom;zoom=z;requestDraw()}
function rotate(x,y){if(mode==='screens'||view==='overlay')return;yaw+=x*.009;pitch+=y*.009;requestDraw()}
let fingers=new Map();
C.onpointerdown=e=>{if(mode==='screens'||view==='overlay')return;if(spinning){spinning=false;refresh();requestDraw()}C.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])};
C.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return;
 const [ox,oy]=old,x=e.clientX,y=e.clientY,dx=x-ox,dy=y-oy;
 fingers.set(e.pointerId,[x,y]);
 if(fingers.size===1){if(e.shiftKey||e.buttons===2){px+=dx;py+=dy;requestDraw()}else rotate(dx,dy)}
 if(fingers.size===2){
  let [u,v]=Array.from(fingers).find(([id])=>id!==e.pointerId)[1];
  px+=dx/2;py+=dy/2;magnify(Math.hypot(u-x,v-y)/Math.max(1,Math.hypot(u-ox,v-oy)))
 }
};
C.onlostpointercapture=C.onpointerup=C.onpointercancel=e=>fingers.delete(e.pointerId);
C.oncontextmenu=e=>e.preventDefault();
C.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))};
C.onkeydown=e=>{let m={ArrowRight:[12,0],ArrowLeft:[-12,0],ArrowDown:[0,12],ArrowUp:[0,-12]}[e.key];if(m)rotate(...m);if(e.key==='+'||e.key==='=')magnify(1.2);if(e.key==='-')magnify(1/1.2)};
new ResizeObserver(requestDraw).observe(C);
let resizeKey=mobile();window.addEventListener('resize',()=>{if(resizeKey!==mobile()){resizeKey=mobile();refresh()}requestDraw()});
async function run(){
 restoreStudio();
 masks.forEach(e=>e.hidden=true);
 devices.forEach(prefInit);S.forEach(render);refresh();
 try{init();if(!remote8){phones=await Promise.all(payload.map(load));payload.length=0}}
 catch(e){console.error(e);gl=null;tip('3D unavailable · Screens and specifications still work')}
 ready=true;msg.hidden=true;reset('front');duo.boot()
}
run()

