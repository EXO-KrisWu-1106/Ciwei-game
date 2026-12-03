import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/geometries/RoundedBoxGeometry.js';
const clayCache=new Map(),geometryCache=new Map();
const globe=new T.SphereGeometry(1,24,16);
export function clay(color){if(!clayCache.has(color))clayCache.set(color,new T.MeshStandardMaterial({color,roughness:.77}));return clayCache.get(color)}
export function group(parent,x=0,y=0,z=0){const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
export function mesh(parent,geometry,color,x=0,y=0,z=0){const m=new T.Mesh(geometry,color?.isMaterial?color:clay(color));parent.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
export function box(p,x,y,z,w,h,d,c,r=.035){const key=[w,h,d,r].join('/');if(!geometryCache.has(key))geometryCache.set(key,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.49,h*.49,d*.49)));return mesh(p,geometryCache.get(key),c,x,y,z)}
export function oval(p,x,y,z,a,b,d,c){const m=mesh(p,globe,c,x,y,z);m.scale.set(a,b,d);return m}
export function tube(p,points,r,c){const line=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));return mesh(p,new T.TubeGeometry(line,Math.max(16,points.length*4),r,7,false),c)}
export function lathe(p,x,y,z,profile,c){return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),40),c,x,y,z)}
export function ring(p,x,y,z,r,thick,c){const m=mesh(p,new T.TorusGeometry(r,thick,8,40),c,x,y,z);m.rotation.x=Math.PI/2;return m}
export function leaf(p,x,y,z,size,angle,c=0x7e996d){const m=oval(p,x,y,z,.078*size,.215*size,.049*size,c);m.rotation.set(.15,angle*.45,angle);return m}
export function flower(p,x,y,z,s,c){const f=group(p,x,y,z);f.scale.setScalar(s);tube(f,[[0,0,0],[.035,.18,.01],[0,.32,0]],.012,0x7c916f);leaf(f,-.055,.13,0,.48,.94);const head=group(f,0,.32,0);head.rotation.x=.57;for(let i=0;i<5;i++){const a=i*2*Math.PI/5;const petal=oval(head,Math.cos(a)*.078,Math.sin(a)*.078,0,.086,.055,.042,c);petal.rotation.z=a}oval(head,0,0,.036,.057,.052,.031,0xf2c374);return f}
let shadeMap;
export function shadow(p,x,z,w,d,y=.004,alpha=.35){
 if(!shadeMap){const canvas=document.createElement('canvas');canvas.width=canvas.height=96;const g=canvas.getContext('2d'),fill=g.createRadialGradient(48,48,0,48,48,48);fill.addColorStop(0,'rgba(64,34,38,.94)');fill.addColorStop(.37,'rgba(74,46,48,.55)');fill.addColorStop(1,'rgba(74,46,48,0)');g.fillStyle=fill;g.fillRect(0,0,96,96);shadeMap=new T.CanvasTexture(canvas);shadeMap.colorSpace=T.SRGBColorSpace}
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadeMap,transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);p.add(m);return m;
}
export function arch(width,height){
 const r=width/2,spring=height-r,p=new T.Shape();p.moveTo(-r,0);p.lineTo(r,0);p.lineTo(r,spring);p.absarc(0,spring,r,0,Math.PI,false);p.lineTo(-r,0);return p;
}
function archSolid(p,x,y,z,w,h,depth,c){return mesh(p,new T.ExtrudeGeometry(arch(w,h),{depth,bevelEnabled:true,bevelSize:.033,bevelThickness:.025,bevelSegments:2,curveSegments:36}),c,x,y,z)}
function paintedGlass(){
 const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d'),bg=g.createLinearGradient(0,0,0,512);bg.addColorStop(0,'#8988b4');bg.addColorStop(.5,'#e6b0ae');bg.addColorStop(1,'#ffcfa7');g.fillStyle=bg;g.fillRect(0,0,768,512);
 g.fillStyle='#ffe6b0';g.beginPath();g.arc(490,261,38,0,Math.PI*2);g.fill();
 for(let k=0;k<3;k++){g.fillStyle=['#b299b4','#948aa7','#7e8199'][k];g.beginPath();g.moveTo(0,512);for(let x=0;x<=768;x+=4)g.lineTo(x,340+k*38+25*Math.sin(x*.008+k*2)+14*Math.cos(x*.014-k));g.lineTo(768,512);g.fill()}
 for(let i=0;i<32;i++){const x=(i*167+23)%768,y=(i*81+51)%243;g.fillStyle='#fff0d2';g.fillRect(x,y,1.5+i%2,1.5+i%2)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t});
}
function shelves(p,x,z){
 const unit=group(p,x,0,z);box(unit,0,1.76,-.30,3.35,3.5,.16,0x706375,.06);
 for(const edge of [-1.68,1.68])box(unit,edge,1.75,0,.11,3.5,.56,0x98766f);
 const tones=[0x956779,0x849394,0xc49b80,0x9c8695,0xb9ad88,0x82917f];
 for(let row=0;row<2;row++){const h=.39+row*1.46;box(unit,0,h,0,3.5,.12,.74,0xb08a75,.045);
  for(let j=0;j<10;j++){const ht=.61+((j*3+row)%6)*.098,xx=-1.46+.30*j;const b=group(unit,xx,h+.08,.015);b.rotation.z=j===2?-.10:j===8?.12:0;
   box(b,0,ht/2,0,.205,ht,.39,tones[(j+row)%6],.024);
   for(const yy of [.13,ht-.12])box(b,0,yy,.202,.17,.016,.017,0xcab393,.005);
  }
 }
 box(unit,0,3.42,-.01,3.55,.12,.74,0xb18c79);
}
export function furnish(scene){
 const r=group(scene);
 box(r,0,-.29,-.23,16,.54,10.8,0x9c7468,.25);
 const grainCanvas=document.createElement('canvas');grainCanvas.width=1024;grainCanvas.height=512;
 const ink=grainCanvas.getContext('2d');ink.fillStyle='#c49a82';ink.fillRect(0,0,1024,512);
 for(let row=0;row<67;row++){ink.beginPath();ink.strokeStyle=row%4?'rgba(113,72,68,.043)':'rgba(255,227,190,.11)';ink.lineWidth=row%3+1;
  for(let x=0;x<=1024;x+=8){const yy=row*8+3.1*Math.sin(x*.008+row*.39)+1.9*Math.sin(x*.027+row*.47);if(x)ink.lineTo(x,yy);else ink.moveTo(x,yy)}ink.stroke()}
 const grain=new T.CanvasTexture(grainCanvas);grain.colorSpace=T.SRGBColorSpace;
 const deskTone=new T.MeshStandardMaterial({map:grain,roughness:.85});
 box(r,0,-.09,-.23,15.9,.18,10.7,deskTone,.15);
 const wall=new T.MeshStandardMaterial({color:0xaa91a1,roughness:.96});
 box(r,-6.77,2,-5.13,8.35,6,.28,wall);box(r,6.77,2,-5.13,9.0,6,.28,wall);
 box(r,0,2.0,-5.48,22,7.2,.18,0xb299a5);
 for(const side of [-1,1]){box(r,side*8.82,2.3,-.1,.24,6.5,10.9,0xaf99a8);box(r,side*8.64,.45,-.1,.14,.82,10.7,0xb39c90)}
 const frame=group(r,-.35,.30,-4.96);
 archSolid(frame,0,0,-.18,5.35,4.85,.20,0xb59a8c);
 archSolid(frame,0,.10,.05,5.04,4.60,.08,0x8b6a68);
 const glassShape=arch(4.82,4.42),glassGeo=new T.ShapeGeometry(glassShape,52),uv=glassGeo.attributes.uv,pos=glassGeo.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/4.82+.5,pos.getY(i)/4.42);
 mesh(frame,glassGeo,paintedGlass(),0,.16,.177).castShadow=false;
 box(frame,0,2.29,.236,.09,4.22,.09,0xb59786);
 box(frame,0,1.80,.236,4.82,.065,.095,0xb59786);
 box(frame,0,.19,.22,5.45,.16,.45,0xd0b39c,.06);
 shelves(r,-4.69,-4.15);shelves(r,4.22,-4.30);
 for(let side=0;side<2;side++){const sign=side?1:-1;
  for(let i=0;i<5;i++){
   const length=2.4+i*.16,curtain=oval(frame,sign*(2.40-i*.072),3.55,.31,.15,length*.54,.16,i%2?0xaf8697:0xc39aa7);
   curtain.rotation.z=-sign*.10;
  }
 }
 // Field of flowers at the ends of the sill, well behind the book.
 for(const [x,clr] of [[-2.35,0xa3797e],[2.15,0x82968a]]){
  const pot=group(r,x,.01,-3.01);lathe(pot,0,0,0,[[.17,0],[.25,.05],[.28,.40],[.30,.43],[.26,.46]],clr);
  for(let i=0;i<7;i++){const a=i*2.40;const l=leaf(pot,.17*Math.cos(a),.59+.08*(i%3),.17*Math.sin(a),1.3,.5*Math.cos(a),i%2?0x879d78:0xa4ac82);l.rotation.x=.65*Math.sin(a)}
 }
 // Two small brass drawer pulls and a curved apron mark the thickness of the tabletop.
 for(const x of [-2.35,2.35])oval(r,x,-.28,5.13,.10,.085,.08,0xd1a86a);
 return r;
}
export function lamp(p,x,y,z,s=1){
 const r=group(p,x,y,z);r.scale.setScalar(s);
 lathe(r,0,0,0,[[.13,0],[.15,.035],[.13,.068],[.057,.10],[.035,.16],[.034,.49],[.083,.52]],0x695a51);
 const pane=new T.MeshStandardMaterial({color:0xecca8a,roughness:.38,emissive:0xffb75c,emissiveIntensity:.26});box(r,0,.665,0,.18,.26,.18,pane,.035);
 for(const a of [-.095,.095])for(const b of [-.095,.095])box(r,a,.663,b,.017,.29,.017,0x715c50,.008);
 lathe(r,0,0,0,[[.15,.795],[.155,.82],[.08,.856],[.033,.92],[.018,.95],[0,.97]],0x6e6a62);return {root:r,pane};
}
export function berry(p,x,y,z,s=1,c=0xb65665){
 const r=group(p,x,y,z);r.scale.setScalar(s);oval(r,0,0,0,.18,.16,.18,c);const top=group(r,0,.14,0);for(let j=0;j<4;j++){const a=j*Math.PI/2;const petal=oval(top,.032*Math.cos(a),0,.032*Math.sin(a),.048,.013,.021,0x72846a);petal.rotation.y=-a}return r;
}
export function basket(p,x,y,z,s){
 const r=group(p,x,y,z);r.scale.setScalar(s);
 lathe(r,0,0,0,[[.38,0],[.47,.055],[.56,.36],[.53,.40],[.49,.35]],0xba8c69);
 for(let i=0;i<24;i++){const a=i*Math.PI/12;const b=oval(r,.48*Math.cos(a),.20,.48*Math.sin(a),.031,.183,.031,0xd2a47e);b.rotation.z=-.20*Math.cos(a);b.rotation.x=.2*Math.sin(a)}
 for(const h of [.10,.19,.28,.375])ring(r,0,h,0,.43+h*.32,.024,0xe4b58b);
 const pts=[];for(let i=0;i<=16;i++){const a=i*Math.PI/16;pts.push([Math.cos(a)*.51,.34+Math.sin(a)*.74,-.04])}tube(r,pts,.046,0xac7c60);
 for(let i=0;i<7;i++){const a=i*2.4,rad=i===0?0:.31;berry(r,rad*Math.cos(a),i===0?.51:.411,rad*Math.sin(a),1.15,i%2?0xc86d73:0xae5667)}
 return r;
}
export function potion(p,x,y,z,s){
 const r=group(p,x,y,z);r.scale.setScalar(s);
 const glass=new T.MeshPhysicalMaterial({color:0xc2e3d8,roughness:.13,metalness:.10,transparent:true,opacity:.32,depthWrite:false,clearcoat:1,side:T.FrontSide});
 const bottle=lathe(r,0,0,0,[[.25,0],[.39,.055],[.48,.19],[.51,.40],[.45,.62],[.33,.74],[.155,.84],[.15,1],[.21,1.03],[.21,1.10],[.14,1.12]],glass);bottle.castShadow=false;bottle.renderOrder=2;
 lathe(r,0,.013,0,[[.22,0],[.37,.05],[.43,.16],[.455,.29],[.445,.33],[0,.335]],0x8bbaa5);
 ring(r,0,1.05,0,.18,.027,0xd3c09b);lathe(r,0,1.08,0,[[.13,0],[.16,.01],[.18,.12],[.16,.16],[0,.17]],0xb98e6f);
 tube(r,[[0,.28,0],[.025,.49,0],[-.035,.64,-.02]],.019,0x738b66);leaf(r,.077,.51,0,.59,-1.0,0x94ad7c);leaf(r,-.09,.62,0,.53,.95,0xb0bb82);
 tube(r,[[-.36,.27,.25],[-.41,.40,.23],[-.35,.56,.23]],.014,0xe1f1df);return r;
}
