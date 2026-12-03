import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {group} from './clay.js';
import {createBook,catalog,treasureCatalog,ease} from './popbook.js?v=treasure-cabinet-1';

const by=id=>document.getElementById(id);
const view=by('view'),stage=by('stage'),loading=by('loading');
const messages={
 'zh-Hans':{brand:'魔法绘本屋',language:'语言',home:'回书架',shelf:'小刺猬的书架',choose:'挑一样宝物，翻开它的故事。',orbit:'转一转',replay:'再翻一次',again:'再试一次',look:'拖动可以看看书页的侧面。',error:'绘本屋暂时没有打开，请刷新再试。',courage:['勇气的魔法'],patience:['耐心的种子','蜗牛和种子都准备好了。滴一滴水，看看会发生什么。','浇一滴水','看，两片小叶子探出了头。'],sharing:['分享的甜果','小刺猬带来了莓果，她想给朋友也留一颗。','分一颗莓果','你一颗，我一颗。还有一颗，我们留给谁？']},
 'zh-Hant':{brand:'魔法繪本屋',language:'語言',home:'回書架',shelf:'小刺蝟的書架',choose:'挑一樣寶物，翻開它的故事。',orbit:'轉一轉',replay:'再翻一次',again:'再試一次',look:'拖動可以看看書頁的側面。',error:'繪本屋暫時沒有打開，請重新整理再試。',courage:['勇氣的魔法'],patience:['耐心的種子','蝸牛和種子都準備好了。滴一滴水，看看會發生什麼。','澆一滴水','看，兩片小葉子探出了頭。'],sharing:['分享的甜果','小刺蝟帶來了莓果，她想給朋友也留一顆。','分一顆莓果','你一顆，我一顆。還有一顆，我們留給誰？']},
 en:{brand:'The Magic Book Nook',language:'Language',home:'Bookshelf',shelf:'Hedgehog’s bookshelf',choose:'Pick a treasure and open its story.',orbit:'Turn the view',replay:'Open again',again:'Try again',look:'Drag to look around the book.',error:'The book nook could not open. Please reload to try again.',courage:['The Magic of Courage'],patience:['A Seed of Patience','Snail is watching the seed. Give it a drop of water and wait together.','Water the seed','Look! Two little leaves have peeked out.'],sharing:['Berries to Share','Hedgehog brought some berries. Shall we give one to her friend?','Share a berry','One for you, one for me. Who might like the last one?']}
};
const entries={
 'zh-Hans':{enter:'进入游戏',preface:{courage:'暮色降临了，小刺猬在落叶堡里等你。',patience:'玻璃瓶里，藏着蜗牛守护的一颗种子。',sharing:'树下的野餐开始了，来看看小刺猬带了什么。'}},
 'zh-Hant':{enter:'進入遊戲',preface:{courage:'暮色降臨了，小刺蝟在落葉堡裡等你。',patience:'玻璃瓶裡，藏著蝸牛守護的一顆種子。',sharing:'樹下的野餐開始了，來看看小刺蝟帶了什麼。'}},
 en:{enter:'Enter game',preface:{courage:'Dusk has fallen. Little Hedgehog is waiting in Leafkeep Castle.',patience:'Inside the bottle is a little seed, watched over by Snail.',sharing:'Hedgehog has brought a basket to the picnic. What’s inside?'}}
};
let inMini=false,opened=false,gardenFrame=null;
const stories=['courage','patience','sharing'];
const treasures=['camera','musicBox','wateringCan'];
const cabinetText={
 'zh-Hans':{stories:'故事书架',treasures:'宝物柜',back:'回宝物柜',locked:'待解锁',browse:'点一点，看看柜里的宝物。',inspect:'待解锁 · 拖动鼠标，看看它的另一面。',camera:'雏菊相机',musicBox:'月牙八音盒',wateringCan:'橡果水壶'},
 'zh-Hant':{stories:'故事書架',treasures:'寶物櫃',back:'回寶物櫃',locked:'待解鎖',browse:'點一點，看看櫃裡的寶物。',inspect:'待解鎖 · 拖曳滑鼠，看看它的另一面。',camera:'雛菊相機',musicBox:'月牙八音盒',wateringCan:'橡果水壺'},
 en:{stories:'Story shelf',treasures:'Treasure cabinet',back:'Back to cabinet',locked:'Locked',browse:'Pick a treasure for a closer look.',inspect:'Locked · Drag to see the other side.',camera:'Daisy Camera',musicBox:'Moon Music Box',wateringCan:'Acorn Watering Can'}
};
let shelfPage='stories',inspectedTreasure=null;
const pageButtons=[...document.querySelectorAll('#shelfSwitch button')];
const requested=new URLSearchParams(location.search);
let lang=Object.hasOwn(messages,requested.get('lang'))?requested.get('lang'):'zh-Hans';
let story=stories.includes(requested.get('story'))?requested.get('story'):null,ended=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const storyButtons=[...document.querySelectorAll('[data-story]')];
const sketches=[...document.querySelectorAll('.marginNote')];
const imprint={'zh-Hans':'落叶堡','zh-Hant':'落葉堡',en:'Leafkeep'};
function setHeading(m){
 const heading=by('title');
 if(inspectedTreasure){heading.textContent=cabinetText[lang][inspectedTreasure];return}
 if(shelfPage==='treasures'){heading.textContent=cabinetText[lang].treasures;return}
 if(story){heading.textContent=m[story][0];return}
 const red=document.createElement('em');
 const parts=lang==='en'?['The Magic ','Book Nook']:['魔法',m.brand.slice(2)];
 red.textContent=parts[1];
 heading.replaceChildren(document.createTextNode(parts[0]),red);
}
const cardText={
 'zh-Hans':['谁做了这本书？','一起种下这座花园的人','收好借书卡'],
 'zh-Hant':['誰做了這本書？','一起種下這座花園的人','收好借書卡'],
 en:['Who made this book?','The people who planted this garden','Put the card back']
};
const teamRoles=document.querySelectorAll('#teamMembers dd');
for(const role of teamRoles)role.dataset.hans=role.textContent;
by('teamTab').onclick=()=>by('teamCard').showModal();
function ui(){
 const m=messages[lang],w=m[story];document.documentElement.lang=lang;document.title=m.brand;by('lang').value=lang;
 const cabinet=cabinetText[lang],inCabinet=shelfPage==='treasures',inDetail=Boolean(story||inspectedTreasure);
 document.body.dataset.room=inDetail?'story':'shelf';
 by('brand').textContent=imprint[lang];by('stage').setAttribute('aria-label',m.brand);setHeading(m);by('line').textContent=w?(inMini?w[ended?3:1]:entries[lang].preface[story]):m.choose;
 by('langLabel').textContent=m.language;by('lang').setAttribute('aria-label',m.language);by('home').textContent=m.home;by('home').hidden=!story;
 by('angle').textContent=m.orbit;by('angle').title=inCabinet?m.orbit:m.look;view.setAttribute('aria-label',(w?w[0]:m.shelf)+' · '+m.look);
 if(inCabinet){
  by('line').textContent=inspectedTreasure?cabinet.inspect:cabinet.browse;
  by('stage').setAttribute('aria-label',cabinet.treasures);
  view.setAttribute('aria-label',inspectedTreasure?cabinet[inspectedTreasure]:cabinet.treasures);
  by('home').textContent=cabinet.back;
 }
 const [label,title,close]=cardText[lang];
 by('teamLabel').textContent=label;by('teamTitle').textContent=title;
 for(const role of teamRoles)role.textContent=lang==='en'?role.dataset.en:lang==='zh-Hant'?role.dataset.hant:role.dataset.hans;
 by('closeCard').textContent=close;
 by('teamTab').hidden=inDetail||inCabinet||!loading.hidden;
 by('home').hidden=!inDetail;
 by('shelf').hidden=inDetail;by('actions').hidden=!story;
 by('shelfSwitch').hidden=inDetail||!loading.hidden;
 by('shelfSwitch').setAttribute('aria-label',m.brand);
 for(const button of pageButtons){
  button.textContent=cabinet[button.dataset.page];
  button.setAttribute('aria-pressed',String(button.dataset.page===shelfPage));
 }
 sketches.forEach(sketch=>sketch.hidden=inCabinet);
 by('play').hidden=!opened;
 by('play').classList.toggle('story-entry',Boolean(story) && !inMini);
 by('play').textContent=w?(inMini?(ended?m.again:w[2]):entries[lang].enter):'';
 storyButtons.forEach((button,index)=>{
  const key=(inCabinet?treasures:stories)[index];
  button.dataset.story=key;
  button.classList.toggle('treasure-label',inCabinet);
  if(!inCabinet){button.textContent=m[key][0];return}
  const name=document.createElement('span'),status=document.createElement('small');
  name.className='treasure-name';name.textContent=cabinet[key];
  status.className='locked-caption';status.textContent=cabinet.locked;
  button.replaceChildren(name,status);
 });
}
ui();
// Measure the pop-up just once, so the camera stays still as the pages turn.
function measureCastleBook(book) {
 const slices = [new T.Box3(), new T.Box3(), new T.Box3()];
 const box = new T.Box3();
 for (const [page, rise] of [[0,0], [1,0], [1,.25], [1,.5], [1,.75], [1,1]]) {
  book.update('courage', page, rise, 0, false);
  book.root.updateWorldMatrix(true, true);
  book.root.traverseVisible(object => {
   if (!object.isMesh) return;
   const geometry = object.geometry;
   if (!geometry.boundingBox) geometry.computeBoundingBox();
   box.copy(geometry.boundingBox).applyMatrix4(object.matrixWorld);
   const band = box.min.y > 2 ? 2 : box.min.y > .45 ? 1 : 0;
   slices[band].union(box);
  });
 }
 const points = [];
 for (const bounds of slices) {
  if (bounds.isEmpty()) continue;
  for (const x of [bounds.min.x, bounds.max.x])
   for (const y of [bounds.min.y, bounds.max.y])
    for (const z of [bounds.min.z, bounds.max.z]) points.push(new T.Vector3(x,y,z));
 }
 return points;
}

function frameCastleBook(camera, points, yaw, pitch) {
 const back = new T.Vector3(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
 const right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
 const up = new T.Vector3().crossVectors(back, right);
 const vertical = Math.tan(T.MathUtils.degToRad(camera.fov/2)) * .90;
 const horizontal = vertical * camera.aspect;
 let left=Infinity, bottom=Infinity, top=-Infinity, farRight=-Infinity;
 for (const p of points) {
  const depth=p.dot(back), x=p.dot(right), y=p.dot(up);
  left=Math.min(left,x-horizontal*depth); farRight=Math.max(farRight,x+horizontal*depth);
  bottom=Math.min(bottom,y-vertical*depth); top=Math.max(top,y+vertical*depth);
 }
 const distance=Math.max((farRight-left)/(2*horizontal),(top-bottom)/(2*vertical));
 const target=right.multiplyScalar((left+farRight)/2).addScaledVector(up,(bottom+top)/2);
 camera.position.copy(target).addScaledVector(back,distance);
 camera.lookAt(target);
}

async function openRoom(){
 const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;
 const scene=new T.Scene();
 renderer.setClearColor(0xffffff,0);
 const camera=new T.PerspectiveCamera(30,1,.08,45);
 scene.add(new T.HemisphereLight(0xfff9ed,0xc6c4cf,1.34));
 const sun=new T.DirectionalLight(0xfff3e3,2.20);sun.position.set(-4,7,4.4);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:20});
 sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00022;sun.shadow.normalBias=.018;scene.add(sun);
 const rim=new T.DirectionalLight(0xf5faff,1.44);rim.position.set(3.2,4,-4);scene.add(rim);
 const floor=new T.Mesh(new T.PlaneGeometry(40,30),new T.ShadowMaterial({opacity:.16,depthWrite:false,toneMapped:false}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.015;floor.receiveShadow=true;scene.add(floor);
 const library=group(scene),objects=catalog(library),playArea=group(scene);
 const cabinetGroup=group(scene);
 let cabinetObjects=null;
 const visibleItems=()=>shelfPage==='treasures'?cabinetObjects:objects;
 const loader=new GLTFLoader();
 const [castle,hog]=await Promise.all(['leafkeep-book','hedgehog'].map(n=>loader.loadAsync('./assets/'+n+'.glb')));
 const book=createBook(playArea,castle.scene,hog.scene);
 const castleBookPoints=measureCastleBook(book);
 const ray=new T.Raycaster(),point=new T.Vector2();
 let start=performance.now(),action=null,frame=0,yaw=.12,pitch=.31,moving=null,drag=null,over=-1;
 const duration=()=>story==='patience'?2300:1000;
 const angles=[.12,.40,-.35];let angleIndex=0,focused=-1;
 const anchors=[{labelZ:.78,dx:-.91,dz:.35,size:.86},{labelZ:.77,dx:.81,dz:.08,size:.73},{labelZ:.70,dx:.86,dz:.33,size:1.02}];
 const projected=new T.Vector3();
 function at(x,y,z){
  projected.set(x,y,z).project(camera);
  return {x:(projected.x+1)*stage.clientWidth/2,y:(1-projected.y)*stage.clientHeight/2};
 }
 function layoutLabels(){
  const compact=stage.clientWidth<625;
  visibleItems().forEach((obj,i)=>{
   const {x,z}=obj.position,anchor=anchors[i],label=at(x,0,z+anchor.labelZ);
   const button=storyButtons[i],sketch=sketches[i],active=(focused>=0?focused:over)===i;
   const bottomLimit=stage.clientHeight-button.offsetHeight-8;
   const halfWidth=button.offsetWidth/2+6;
   button.style.left=T.MathUtils.clamp(label.x,halfWidth,stage.clientWidth-halfWidth)+'px';
   button.style.top=Math.min(label.y+(compact?13:17),bottomLimit)+'px';
   button.classList.toggle('pointed',active);sketch.classList.toggle('active',active);
   if(sketch.hidden)return;
   const side=at(x+anchor.dx,0,z+anchor.dz),edge=at(x+anchor.dx+anchor.size,0,z+anchor.dz);
   sketch.style.left=side.x+'px';sketch.style.top=(side.y+(i===2?9:3))+'px';
   sketch.style.width=Math.max(25,Math.abs(edge.x-side.x))+'px';
  });
 }
 storyButtons.forEach((b,i)=>{
  b.addEventListener('pointerenter',()=>{over=i;redraw()});
  b.addEventListener('pointerleave',()=>{over=-1;redraw()});
  b.addEventListener('focus',()=>{focused=i;redraw()});
  b.addEventListener('blur',()=>{focused=-1;redraw()});
 });
 function fit(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);redraw();
 }
 function draw(now){
  frame=0;
  let anim=false;
  if(moving){const u=ease((now-moving.start)/620);yaw=T.MathUtils.lerp(moving.from,moving.to,u);if(u===1)moving=null;else anim=true}
  library.visible=!story && shelfPage==='stories';playArea.visible=!!story;
  cabinetGroup.visible=shelfPage==='treasures';
  const inspected=inspectedTreasure && cabinetObjects[treasures.indexOf(inspectedTreasure)];
  const t=reduced.matches?10000:Math.max(0,now-start);
  const page=ease(t/920),rise=Math.min(1,Math.max(0,(t-840)/2250));
  let progress=0;
  if(action!==null){
   progress=reduced.matches?1:Math.min(1,Math.max(0,(now-action)/duration()));
   if(progress===1&&!ended){ended=true;ui()}else if(progress<1)anim=true;
  }
  if(story){
   book.update(story,page,rise,progress,inMini);
   if(!opened&&rise===1){opened=true;ui()}
   if(rise<1)anim=true;
  }else visibleItems().forEach((item,i)=>{
   item.visible=!inspected||item===inspected;
   const baseY=shelfPage==='stories'?[0,.025,.028][i]:0;
   item.position.y=baseY+(!inspected && (focused>=0?focused:over)===i?.045:0);
  });
  if(story==='courage'){
   frameCastleBook(camera,castleBookPoints,yaw,pitch);
  }else{
   const target=new T.Vector3(0,story?.88:.59,story?-.11:0);
   if(inspected)target.set(inspected.position.x,inspectedTreasure==='musicBox'?.80:.61,inspected.position.z);
   const height=inspected?Math.max(2.22,2.9/camera.aspect):Math.max(story?3.35:2.83,(story?6.9:7.95)/camera.aspect);
   const dist=height/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target);
   camera.lookAt(target);
  }
  renderer.render(scene,camera);
  if(!story&&!inspected)layoutLabels();
  if(anim)redraw();
 }
 function redraw(){if(!frame)frame=requestAnimationFrame(draw)}
 function reset(id){
  story=id;inspectedTreasure=null;opened=false;inMini=false;ended=false;action=null;over=-1;focused=-1;start=performance.now();ui();redraw();
 }
 for(const button of pageButtons){
  button.onclick=()=>{
   if(shelfPage===button.dataset.page)return;
   shelfPage=button.dataset.page;
   if(shelfPage==='treasures'&&!cabinetObjects)cabinetObjects=treasureCatalog(cabinetGroup);
   yaw=.12;pitch=.31;angleIndex=0;moving=null;reset(null);
  };
 }
 const shelfMusic=by('shelfMusic');
 const shelfVolume=.14;
 function stopShelfMusic(){
  shelfMusic.pause();
  shelfMusic.currentTime=0;
 }
 window.addEventListener('pagehide',stopShelfMusic);
 function selectItem(index){
  if(shelfPage==='stories'&&shelfMusic.paused){
   shelfMusic.volume=shelfVolume;
   shelfMusic.play().catch(()=>{});
  }
  if(shelfPage==='stories'){reset(stories[index]);return}
  inspectedTreasure=treasures[index];over=-1;focused=-1;
  ui();redraw();by('home').focus({preventScroll:true});
 }
 function hit(e){point.set(e.offsetX/view.clientWidth*2-1,1-e.offsetY/view.clientHeight*2);ray.setFromCamera(point,camera);
  const items=visibleItems(),root=items[0].parent;
  const obj=ray.intersectObjects(items,true).find(h=>h.object.geometry?.type!=='PlaneGeometry')?.object;if(!obj)return -1;
  let parent=obj;while(parent&&parent.parent!==root)parent=parent.parent;return items.indexOf(parent);
 }
 view.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;
  moving=null;focused=-1;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,travel:0};view.setPointerCapture(e.pointerId);
 });
 view.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.travel=Math.max(drag.travel,Math.hypot(dx,dy));
   if(drag.travel>4){const limit=story?.95:.42;yaw=inspectedTreasure?drag.yaw-dx*.006:T.MathUtils.clamp(drag.yaw-dx*.006,-limit,limit);pitch=T.MathUtils.clamp(drag.pitch+dy*.003,.24,.54);redraw()}
  }else if(!story&&!inspectedTreasure){const next=hit(e);if(next!==over){over=next;view.style.cursor=over<0?'grab':'pointer';redraw()}}
 });
 view.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;
  const tap=drag.travel<7;drag=null;if(tap&&!story&&!inspectedTreasure){const which=hit(e);if(which>=0)selectItem(which)}
 });
 view.addEventListener('lostpointercapture',()=>{drag=null});
 view.addEventListener('pointerleave',()=>{if(over>=0){over=-1;redraw()}});
 by('angle').onclick=()=>{
  angleIndex=(angleIndex+1)%angles.length;
  const nextYaw=inspectedTreasure?yaw+Math.PI/3:angles[angleIndex];
  if(reduced.matches){yaw=nextYaw;moving=null}else moving={start:performance.now(),from:yaw,to:nextYaw}
  redraw();
 };
 by('lang').onchange=e=>{lang=e.target.value;const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);ui();redraw()};
 by('home').onclick=()=>{
  const index=inspectedTreasure?treasures.indexOf(inspectedTreasure):stories.indexOf(story);
  if(inspectedTreasure){yaw=.12;pitch=.31;angleIndex=0;moving=null}
  reset(null);storyButtons[Math.max(0,index)].focus({preventScroll:true});
 };
 let gardenHandlesExit=false;
 function showGarden(){
  if(gardenFrame)return;
  const frame=document.createElement('iframe');
  frame.id='gardenGame';frame.title=messages[lang].courage[0];frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;
  frame.src='./winter-letter.html?from=book&lang='+encodeURIComponent(lang);
  gardenFrame=frame;
  for(const el of document.querySelectorAll('header,main'))el.inert=true;
  document.body.appendChild(frame);frame.focus();
 }
 function leaveGarden(){
  if(!gardenFrame)return;
  stopShelfMusic();
  gardenFrame.remove();gardenFrame=null;gardenHandlesExit=false;
  for(const el of document.querySelectorAll('header,main'))el.inert=false;
  if(window.gardenAudioContext){window.gardenAudioContext.close().catch(()=>{});window.gardenAudioContext=null}
  reset(null);storyButtons[0].focus({preventScroll:true});
 }
 window.addEventListener('hashchange',()=>{
  if(location.hash==='#garden')showGarden();
  else if(gardenHandlesExit)gardenFrame.contentWindow.postMessage('garden:request-exit',location.origin);
  else leaveGarden();
 });
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==gardenFrame?.contentWindow)return;
  if(event.data==='garden:exit-ready'){stopShelfMusic();gardenHandlesExit=true;return}
  if(event.data!=='garden:bookshelf')return;
  const url=new URL(location.href);url.hash='';url.searchParams.delete('story');url.searchParams.set('lang',lang);
  history.replaceState(null,'',url);leaveGarden();
 });
 by('play').onclick=()=>{
  if(!opened||gardenFrame)return;
  if(story==='courage'){
   const AudioEngine=window.AudioContext||window.webkitAudioContext;
   if(AudioEngine){try{window.gardenAudioContext=new AudioEngine();window.gardenAudioContext.resume().catch(()=>{})}catch{}}
   const url=new URL(location.href);url.hash='garden';url.searchParams.set('lang',lang);
   history.pushState(null,'',url);showGarden();return;
  }
  if(!inMini){inMini=true;ui();redraw();return}
  if(action!==null&&!ended)return;
  ended=false;action=performance.now();ui();redraw();
 };
 if(location.hash==='#garden')showGarden();
 storyButtons.forEach((button,index)=>button.onclick=()=>selectItem(index));
 reduced.addEventListener('change',redraw);
 document.fonts.ready.then(redraw);
 new ResizeObserver(fit).observe(stage);fit();loading.hidden=true;ui();by('angle').hidden=false;start=performance.now();redraw();
}
openRoom().catch(error=>{console.error(error);loading.textContent=messages[lang].error});
