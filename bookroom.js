import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {furnish,group} from './clay.js';
import {createBook,catalog,ease} from './popbook.js?v=full-game-1';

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
const requested=new URLSearchParams(location.search);
let lang=Object.hasOwn(messages,requested.get('lang'))?requested.get('lang'):'zh-Hans';
let story=stories.includes(requested.get('story'))?requested.get('story'):null,ended=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const storyButtons=[...document.querySelectorAll('[data-story]')];
function renderBrand(label) {
 const accessibleName = by('brand');
 const letters = by('brandLetters');
 if (accessibleName.textContent === label && letters.firstElementChild) return;
 accessibleName.textContent = label;
 const parts = lang === 'en' ? label.split(' ') : Array.from(label);
 letters.replaceChildren(...parts.map(part => {
  const piece = document.createElement('span');
  piece.textContent = part;
  return piece;
 }));
}
function ui(){
 const m=messages[lang],w=m[story];document.documentElement.lang=lang;document.title=m.brand;by('lang').value=lang;
 renderBrand(m.brand);by('title').textContent=w?w[0]:m.shelf;by('line').textContent=w?(inMini?w[ended?3:1]:entries[lang].preface[story]):m.choose;
 by('langLabel').textContent=m.language;by('lang').setAttribute('aria-label',m.language);by('homeLabel').textContent=m.home;by('home').title=m.home;by('home').hidden=!story;
 by('angle').textContent=m.orbit;by('angle').title=m.look;view.setAttribute('aria-label',(w?w[0]:m.shelf)+' · '+m.look);
 by('shelf').hidden=!!story;by('actions').hidden=!story;
 by('play').hidden=!opened;
 by('play').classList.toggle('story-entry', Boolean(story) && !inMini);
 by('play').textContent=w?(inMini?(ended?m.again:w[2]):entries[lang].enter):'';storyButtons.forEach(b=>b.textContent=m[b.dataset.story][0]);
}
ui();
async function openRoom(){
 const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;
 const scene=new T.Scene();scene.background=new T.Color(0x9c859b);scene.fog=new T.Fog(0xb29bab,12,38);
 const camera=new T.PerspectiveCamera(30,1,.08,45);
 scene.add(new T.HemisphereLight(0xfff1df,0xa98da9,1.20));
 const sun=new T.DirectionalLight(0xffdeb2,2.44);sun.position.set(-4,7,4.4);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-4.9,right:4.9,top:4.5,bottom:-4.5,near:1,far:19});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00021;sun.shadow.normalBias=.008;scene.add(sun);
 const rim=new T.DirectionalLight(0xffdbbe,1.25);rim.position.set(1.2,3.8,-4);scene.add(rim);
 const fill=new T.DirectionalLight(0xd6dfff,.55);fill.position.set(3.8,2.5,3.5);scene.add(fill);
 const room=furnish(scene),library=group(scene),objects=catalog(library),playArea=group(scene);
 // Batch repeated, static desk props; the articulated book and story actors keep their own transforms.
 function instanceFurniture(root){
  root.updateMatrixWorld(true);
  const buckets=new Map();
  root.traverse(o=>{if(!o.isMesh||o.material.transparent)return;
   const key=o.geometry.uuid+o.material.uuid;const list=buckets.get(key)||[];list.push(o);buckets.set(key,list);
  });
  for(const items of buckets.values()){if(items.length<4)continue;
   const first=items[0],batch=new T.InstancedMesh(first.geometry,first.material,items.length);
   items.forEach((item,i)=>{batch.setMatrixAt(i,item.matrixWorld);item.removeFromParent()});
   batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.computeBoundingSphere();root.add(batch);
  }
 }
 instanceFurniture(room);
 const loader=new GLTFLoader();
 const [castle,hog]=await Promise.all(['leafkeep-book','hedgehog'].map(n=>loader.loadAsync('./assets/'+n+'.glb')));
 const book=createBook(playArea,castle.scene,hog.scene);
 const ray=new T.Raycaster(),point=new T.Vector2();
 let start=performance.now(),action=null,frame=0,yaw=.30,pitch=.35,moving=null,drag=null,over=-1;
 const duration=()=>story==='patience'?2300:1000;
 const defaultYaw=.30,angles=[defaultYaw,.79,-.57];let angleIndex=0;
 function fit(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);redraw();
 }
 function draw(now){
  frame=0;
  let anim=false;
  if(moving){const u=ease((now-moving.start)/620);yaw=T.MathUtils.lerp(moving.from,moving.to,u);if(u===1)moving=null;else anim=true}
  library.visible=!story;playArea.visible=!!story;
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
  }else for(let i=0;i<objects.length;i++)objects[i].position.y=(i===1?.025:i===2?.028:0)+(over===i?.065:0);
  const target=new T.Vector3(0,story?1.02:.69,story?-.11:0);
  const height=Math.max(story?3.44:2.79,(story?6.58:6.55)/camera.aspect);
  const dist=height/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target);
  scene.fog.near=dist+1.3;scene.fog.far=dist+16;
  camera.lookAt(target);renderer.render(scene,camera);if(anim)redraw();
 }
 function redraw(){if(!frame)frame=requestAnimationFrame(draw)}
 function reset(id){
  story=id;opened=false;inMini=false;ended=false;action=null;over=-1;start=performance.now();ui();redraw();
 }
 function hit(e){point.set(e.offsetX/view.clientWidth*2-1,1-e.offsetY/view.clientHeight*2);ray.setFromCamera(point,camera);
  const obj=ray.intersectObjects(objects,true)[0]?.object;if(!obj)return -1;
  let parent=obj;while(parent&&parent.parent!==library)parent=parent.parent;return objects.indexOf(parent);
 }
 view.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;
  moving=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,travel:0};view.setPointerCapture(e.pointerId);
 });
 view.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.travel=Math.max(drag.travel,Math.hypot(dx,dy));
   if(drag.travel>4){yaw=T.MathUtils.clamp(drag.yaw-dx*.006,-.95,.95);pitch=T.MathUtils.clamp(drag.pitch+dy*.003,.27,.57);redraw()}
  }else if(!story){const next=hit(e);if(next!==over){over=next;view.style.cursor=over<0?'grab':'pointer';redraw()}}
 });
 view.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;
  const tap=drag.travel<7;drag=null;if(tap&&!story){const which=hit(e);if(which>=0)reset(stories[which])}
 });
 view.addEventListener('lostpointercapture',()=>{drag=null});
 view.addEventListener('pointerleave',()=>{if(over>=0){over=-1;redraw()}});
 by('angle').onclick=()=>{angleIndex=(angleIndex+1)%angles.length;
  if(reduced.matches){yaw=angles[angleIndex];moving=null}else moving={start:performance.now(),from:yaw,to:angles[angleIndex]};redraw()};
 by('lang').onchange=e=>{lang=e.target.value;const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);ui()};
 by('home').onclick=()=>{reset(null);storyButtons[0].focus({preventScroll:true})};
 let gardenHandlesExit=false;
 function showGarden(){
  if(gardenFrame)return;
  const frame=document.createElement('iframe');
  frame.id='gardenGame';frame.title=messages[lang].courage[0];frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;
  frame.src='./garden.html?intro=1&from=book&lang='+encodeURIComponent(lang);
  gardenFrame=frame;
  for(const el of document.querySelectorAll('header,main,footer'))el.inert=true;
  document.body.appendChild(frame);frame.focus();
 }
 function leaveGarden(){
  if(!gardenFrame)return;
  gardenFrame.remove();gardenFrame=null;gardenHandlesExit=false;
  for(const el of document.querySelectorAll('header,main,footer'))el.inert=false;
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
  if(event.data==='garden:exit-ready'){gardenHandlesExit=true;return}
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
 storyButtons.forEach(b=>b.onclick=()=>reset(b.dataset.story));
 reduced.addEventListener('change',redraw);
 new ResizeObserver(fit).observe(stage);fit();loading.hidden=true;by('angle').hidden=false;start=performance.now();redraw();
}
openRoom().catch(error=>{console.error(error);loading.textContent=messages[lang].error});
