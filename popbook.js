import * as T from 'three';
import {group,mesh,clay,box,oval,ring,flower,leaf,tube,lathe,shadow,lamp,berry,basket,potion} from './clay.js';
const sat=t=>Math.min(1,Math.max(0,t));
export const ease=t=>{t=sat(t);return t*t*(3-2*t)};
export function coverProp(parent){
 const p=group(parent);const plum=0x81596e;
 box(p,0,.13,0,1.23,.14,1.56,plum,.07);box(p,0,.23,0,1.18,.16,1.51,0xe8d4b0,.045);
 box(p,0,.34,0,1.26,.105,1.58,plum,.055);box(p,-.59,.22,0,.13,.35,1.54,0x715368,.047);
 for(const x of [-.48,.49])box(p,x,.398,0,.018,.009,1.27,0xd9b789,.005);
 for(const z of [-.63,.63])box(p,0,.398,z,.99,.009,.018,0xd9b789,.005);
 const med=ring(p,0,.41,0,.31,.027,0xd8b483);med.scale.z=1.12;
 const seal=group(p,0,.46,0);seal.rotation.x=-Math.PI*.5;const little=lamp(seal,0,-.26,0,.59);little.pane.emissiveIntensity=.5;
 box(p,.35,.19,.83,.14,.025,.22,0xba7787,.009);return p;
}
function paperHalf(p,side){
 const hinge=group(p,side*.035,0,0),cx=side*1.35,w=2.70,depth=3.36;
 box(hinge,cx,.054,0,w+.11,.11,depth+.12,0x855469,.075);
 box(hinge,cx,.148,0,w,.13,depth,0xe0bf97,.055);
 for(let i=0;i<3;i++)box(hinge,cx,.115+i*.036,0,w+.018,.015,depth+.012,0xf1d8b0,.007);
 const geom=new T.PlaneGeometry(w,depth,32,12);geom.rotateX(-Math.PI/2);
 const pts=geom.attributes.position;
 for(let i=0;i<pts.count;i++){const x=pts.getX(i),z=pts.getZ(i),t=(side*x+w/2)/w;pts.setY(i,.210+.045*Math.sin(Math.PI*t)+.013*t*t*Math.cos(z*1.6));}
 geom.computeVertexNormals();
 mesh(hinge,geom,0xf7e6c1,cx,0,0);
 // Small corner caps, page ornament and a fabric bookmark are physical pieces.
 for(const z of [-1.57,1.57]){box(hinge,side*2.57,.108,z,.27,.018,.18,0xc09868,.015)}
 for(let j=0;j<3;j++)box(hinge,side*(2.17+j*.10),.23,1.44,.045,.008,.045,0xc5aa87,.012).rotation.y=Math.PI/4;
 return hinge;
}
function bed(p,x,z,r,color){oval(p,x,.026,z,r,.065,r*.58,0xb0b68a);for(let j=0;j<6;j++){const a=j*2.399;flower(p,x+r*.77*Math.cos(a),.048,z+r*.39*Math.sin(a),.48+.20*(j%3),color)}}
function tree(p,x,z,s){
 const t=group(p,x,0,z);t.scale.setScalar(s);
 tube(t,[[0,0,0],[.03,.24,0],[-.02,.48,0],[.02,.71,-.02]],.052,0x9c7a66);
 tube(t,[[0,.34,0],[-.14,.48,0],[-.24,.59,.01]],.029,0xa5846a);
 for(let i=0;i<8;i++){const a=i*2.4,r=i===0?0:.22;oval(t,r*Math.cos(a),.70+.12*Math.cos(i*1.7),r*Math.sin(a),.25,.20,.22,[0xd0a0a8,0xe2b8ba,0xdbc7b7][i%3])}
}
function modelHog(src,p,x,z,height){
 const h=group(p,x,0,z),m=src.clone(true),bounds=new T.Box3().setFromObject(m),size=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());
 m.scale.setScalar(height/size.y);m.position.set(-c.x*m.scale.x,-bounds.min.y*m.scale.x,-c.z*m.scale.x);
 m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});h.add(m);return h;
}
function castleRig(p,source){
 const base=group(p,-.70,0,-.26);base.scale.setScalar(2.10);const folds=[],windows=new Set();
 const strips=[{ids:['03','16'],start:.00,end:.64,z:-.13},{ids:['05'],start:.12,end:.72,z:-.20},{ids:['06'],start:.19,end:.79,z:-.21},{ids:['04','07'],start:.30,end:.83,z:.13}];
 const children=[...source.children];
 for(const piece of children)piece.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;
  const m=o.material;m.shadowSide=T.FrontSide;
  if(m.name==='ember'){m.emissive.setHex(0xffb364);windows.add(m)}
  if(/^(copper|gold|slate)/.test(m.name))m.roughness=.50;
 });
 for(const item of strips){
  const hinge=group(base,0,.020,item.z),inner=group(hinge,0,-.020,-item.z);
  for(const part of children)if(item.ids.includes(part.name.slice(0,2)))inner.add(part);
  folds.push({...item,hinge});
 }
 for(const o of children)if(o.name.startsWith('15'))base.add(o);
 return phase=>{
  for(const f of folds){
   const v=ease((phase-f.start)/(f.end-f.start));
   f.hinge.rotation.x=(1-v)*Math.PI*.476;
   f.hinge.scale.z=.065+.935*v;
   f.hinge.position.y=.028+.04*(1-v);
  }
  const light=ease((phase-.82)/.18);
  for(const m of windows)m.emissiveIntensity=.03+1.65*light;
 };
}
function foldedSupport(p){
 const pivot=group(p);const web=new T.Shape();web.moveTo(0,0);web.lineTo(.36,0);web.lineTo(0,.64);web.closePath();
 const geo=new T.ExtrudeGeometry(web,{depth:.023,bevelEnabled:false});
 const tab=mesh(pivot,geo,0xd4ab89);tab.rotation.y=Math.PI/2;return pivot;
}
export function catalog(parent){
 const objects=[];const b=group(parent,-1.96,0,-.06),support=group(b,0,.93,0);support.rotation.x=.98;
 const brass=0xbb9974;
 tube(b,[[-.50,.04,-.20],[-.47,.05,.30],[-.44,.16,.34]],.044,brass);
 tube(b,[[.50,.04,-.20],[.47,.05,.30],[.44,.16,.34]],.044,brass);
 tube(b,[[0,.045,-.48],[0,.92,-.28],[0,1.22,-.17]],.044,brass);
 const book=coverProp(support);book.scale.setScalar(1.13);book.position.y=-.16;
 shadow(b,0,.08,2.3,1.65,.012,.57);objects.push(b);
 const vial=potion(parent,0,.025,-.13,1.40);shadow(parent,0,-.10,2.0,1.50,.012,.46);objects.push(vial);
 const fruit=basket(parent,1.97,.028,.13,1.18);fruit.rotation.y=-.23;shadow(parent,1.98,.14,2.20,1.69,.012,.49);objects.push(fruit);
 return objects;
}
function daisyCamera(camera){
 const shell=0xdf786b,cream=0xffe7b9,brass=0xc09558,ink=0x42465c;
 box(camera,0,.53,0,1.48,.95,.62,shell,.16);
 box(camera,0,.58,.24,1.42,.36,.18,cream,.065);
 box(camera,-.35,1.02,0,.42,.22,.38,cream,.075);
 box(camera,-.37,1.04,.195,.25,.12,.023,ink,.03);
 oval(camera,.48,1.04,0,.115,.077,.104,brass);
 const lens=group(camera,.13,.53,.36);
 for(let i=0;i<9;i++){
  const angle=i*Math.PI*2/9;
  oval(lens,.285*Math.cos(angle),.285*Math.sin(angle),.025,.134,.082,.06,cream).rotation.z=angle;
 }
 oval(lens,0,0,.07,.258,.258,.082,brass);
 oval(lens,0,0,.13,.196,.196,.083,ink);
 oval(lens,-.055,.07,.192,.06,.033,.018,0xaac6c3).rotation.z=.55;
 tube(camera,[[-.71,.72,0],[-.85,.70,.02],[-.89,.33,.05],[-.81,.17,.06],[-.72,.32,.03]],.026,0x956363);
 camera.rotation.y=-.18;
}

function moonMusicBox(musicBox){
 const lavender=0xa59ac5,gold=0xd1a25d,cream=0xffdd91;
 lathe(musicBox,0,.015,0,[[0,0],[.52,0],[.62,.055],[.65,.14],[.62,.40],[.65,.445],[.63,.50],[.54,.54],[0,.54]],lavender);
 ring(musicBox,0,.11,0,.625,.025,gold);
 ring(musicBox,0,.46,0,.635,.026,gold);
 oval(musicBox,0,.55,0,.50,.045,.50,0xd6c5d8);
 for(let i=0;i<14;i++){
  const a=i*2*Math.PI/14;
  oval(musicBox,.628*Math.cos(a),.27,.628*Math.sin(a),.023,.048,.023,cream);
 }
 const moon=new T.Shape();
 moon.moveTo(.22,.43);
 moon.bezierCurveTo(-.23,.57,-.55,.23,-.47,-.09);
 moon.bezierCurveTo(-.41,-.45,.02,-.55,.32,-.24);
 moon.bezierCurveTo(.08,-.30,-.15,-.12,-.17,.09);
 moon.bezierCurveTo(-.17,.27,.02,.41,.22,.43);
 const profile=new T.ExtrudeGeometry(moon,{depth:.09,bevelEnabled:true,bevelSegments:3,bevelSize:.025,bevelThickness:.021,curveSegments:20});
 tube(musicBox,[[0,.56,0],[0,.73,0],[-.03,.84,0]],.042,gold);
 mesh(musicBox,profile,cream,0,1.19,-.065);
 tube(musicBox,[[.20,1.62,0],[.20,1.54,0],[.19,1.45,0]],.009,gold);
 const star=new T.Shape();
 for(let i=0;i<10;i++){
  const a=Math.PI/2+i*Math.PI/5,r=i%2?.047:.103;
  if(i===0)star.moveTo(Math.cos(a)*r,Math.sin(a)*r);else star.lineTo(Math.cos(a)*r,Math.sin(a)*r);
 }
 star.closePath();
 mesh(musicBox,new T.ExtrudeGeometry(star,{depth:.024,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2}),gold,.19,1.36,0);
 tube(musicBox,[[.60,.28,.04],[.74,.28,.05],[.81,.28,.05]],.025,gold);
 for(const y of [.22,.34])ring(musicBox,.84,y,.05,.065,.017,gold).rotation.x=0;
 musicBox.rotation.y=-.15;
}

function acornWateringCan(can){
 const teal=0x69a99c,darkTeal=0x4f897f,brass=0xd7b16e;
 lathe(can,0,.025,0,[[0,0],[.34,0],[.42,.07],[.46,.35],[.41,.77],[.33,.88],[.31,.83],[.32,.73],[0,.72]],teal);
 ring(can,0,.90,0,.33,.027,brass);
 ring(can,0,.11,0,.411,.025,darkTeal);
 tube(can,[[-.31,.79,-.02],[-.64,.94,-.03],[-.79,.70,-.02],[-.72,.40,0],[-.41,.28,.01]],.071,darkTeal);
 const spout=group(can,.32,.29,0);spout.rotation.z=-.72;
 lathe(spout,0,0,0,[[.145,0],[.143,.15],[.083,.65],[.087,.82],[.185,.855],[.196,.91],[0,.922]],teal);
 oval(spout,0,.916,0,.19,.034,.19,brass);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  oval(spout,.116*Math.cos(a),.945,.116*Math.sin(a),.017,.009,.017,darkTeal);
 }
 const emblem=group(can,0,.45,.414);emblem.rotation.z=-.18;
 oval(emblem,0,-.042,0,.117,.147,.046,0xe6b578);
 oval(emblem,0,.052,.013,.14,.075,.048,0x946e52);
 tube(emblem,[[.01,.11,0],[.012,.16,.005],[.052,.19,0]],.016,0x906a4d);
 can.scale.setScalar(1.14);can.rotation.y=-.24;
}

export function treasureCatalog(parent){
 return [daisyCamera,moonMusicBox,acornWateringCan].map((build,index)=>{
  const item=group(parent,(index-1)*1.96,0,0);
  build(item);
  shadow(item,0,.06,1.9,1.35,.01,.42);
  return item;
 });
}

export function createBook(parent,castleSrc,hogSrc){
 const root=group(parent,0,.019,0);const left=paperHalf(root,-1),right=paperHalf(root,1);
 const spine=box(root,0,.09,0,.18,.18,3.48,0x815166,.08);const bookmark=box(right,1.99,.128,1.77,.16,.027,.34,0xb97180,.014);bookmark.rotation.y=-.055;
 shadow(parent,0,.12,7.18,4.44,.014,.56);
 const clearing=group(root);oval(clearing,0,.035,0,2.51,.205,1.41,0x9fba8b);
 const pages=group(root,0,.246,0);const chapters={};
 const world=()=>group(pages);
 const garden=chapters.courage=world();const setCastle=castleRig(garden,castleSrc);
 const props=group(garden);const stays=[foldedSupport(garden),foldedSupport(garden)];stays[0].position.set(-1.67,0,-.48);stays[1].position.set(.03,0,-.46);
 const hedgehog=modelHog(hogSrc,props,-.14,.64,.62);hedgehog.position.y=.099;hedgehog.rotation.y=.36;
 for(const [i,[x,z]] of [[-.14,.64],[.75,.86],[1.53,.43],[1.80,-.30]].entries()){
  const stone=box(props,x,.046,z,.53,.096,.46,i===0?0xc6ab91:0xc6b6a2,.083);
  stone.rotation.y=i*.18-.15;
  for(let k=0;k<5;k++){const a=k*2*Math.PI/5;oval(stone,.074*Math.cos(a),.055,.074*Math.sin(a),.054,.012,.036,0xe4c7ab).rotation.y=-a}
 }
 lamp(props,1.62,.045,-.60,1.13);bed(props,1.62,-1.10,.45,0xcf9bb9);bed(props,-1.86,.48,.37,0xe5b4aa);bed(props,.56,-1.08,.42,0xd2b2d3);tree(props,-1.99,-1,.85);
 const smallTrees=group(props,2.08,0,-.89);tree(smallTrees,0,0,.70);
 const patience=chapters.patience=world();const soil=oval(patience,.53,.10,-.17,.76,.17,.55,0xb99270);
 for(let i=0;i<8;i++){const a=i*2.4;oval(patience,.50+.56*Math.cos(a),.18,-.17+.39*Math.sin(a),.056,.035,.04,0xc4a484)}
 bed(patience,-1.55,-.87,.69,0xc3a6c9);bed(patience,1.53,.76,.53,0xd9b9a2);
 const snail=group(patience,-.90,.11,.33);oval(snail,0,.08,0,.45,.12,.17,0x9da87c);oval(snail,.30,.21,0,.17,.14,.14,0xb3b486);
 for(const z of [-.075,.075]){tube(snail,[[.33,.27,z],[.37,.38,z],[.40,.45,1.35*z]],.021,0x909e74);oval(snail,.40,.45,z*1.35,.032,.039,.033,0x473e48)}
 oval(snail,-.09,.31,0,.28,.28,.21,0xcc99a1);
 const spiral=[];for(let j=0;j<55;j++){const a=j*.16,r=.016+.20*j/54;spiral.push([-.09+Math.cos(a)*r,.31+Math.sin(a)*r,.211-.06*(j/54)**2])}tube(snail,spiral,.015,0x9b687a);
 const sprout=group(patience,.51,.22,-.18);tube(sprout,[[0,0,0],[.07,.46,0],[-.03,.95,.03]],.042,0x8c9d69);leaf(sprout,-.15,.52,0,1.46,1.04,0xa0ac74);leaf(sprout,.17,.70,.01,1.40,-.99,0x91a779);
 const drop=oval(patience,.51,1.6,-.18,.075,.13,.075,0x9ed4d1);potion(patience,1.56,.04,-.80,.67);
 const sharing=chapters.sharing=world();bed(sharing,-1.81,-.75,.53,0xd2b1c5);bed(sharing,1.83,-.64,.43,0xf2c998);
 const cloth=box(sharing,0,.022,.06,2.65,.04,1.34,0xc78e94,.024);
 for(let j=0;j<6;j++)box(cloth,-1.14+j*.45,.024,0,.025,.012,1.26,0xe5b7b4,.004);
 basket(sharing,0,.065,-.47,.69);const h1=modelHog(hogSrc,sharing,-.86,.31,.80),h2=modelHog(hogSrc,sharing,.90,.25,.68);h1.rotation.y=.98;h2.rotation.y=-.93;
 const gift=berry(sharing,-.39,.22,.55,1.03);
 return {root,update(id,page,rise,move,inMini){
  clearing.visible=inMini;left.visible=right.visible=spine.visible=!inMini;
  for(const k in chapters)chapters[k].visible=k===id;
  // Each cover rotates around the common spine. A thin paper hinge holds each tower to the spread.
  left.rotation.z=-(1-page)*1.30-.008;right.rotation.z=(1-page)*1.38+.008;
  pages.visible=page>.94;
  if(id==='courage'){
   setCastle(rise);const appear=ease(rise/.29);
   props.scale.setScalar(.04+.96*appear);props.visible=rise>0;
   for(const o of stays){o.scale.y=.025+.975*rise;o.visible=rise>.04}
  }else if(id==='patience'){
   const k=ease((move-.32)/.68);sprout.scale.setScalar(.06+.94*k);drop.visible=move>0&&move<.40;drop.position.y=1.6-1.33*ease(move/.40);soil.rotation.z=.015;
   patience.scale.setScalar(.03+.97*ease(rise/.65));
  }else if(id==='sharing'){
   const k=ease(move);gift.position.set(-.39+.99*k,.22+.35*Math.sin(Math.PI*k),.55-.05*k);
   sharing.scale.setScalar(.03+.97*ease(rise/.65));
  }
 }};
}
