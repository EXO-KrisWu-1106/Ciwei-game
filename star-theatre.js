import * as T from 'three';

const TAU = 2*Math.PI;
const clamp = x => Math.max(0,Math.min(1,x));
const random = (low,high) => low+(high-low)*Math.random();
const sparkGold = new T.Color(0xffc05a);
const silver = new T.Color(0xd9eeff);
const white = new T.Color(0xfff2ce);

function lightInk(scene,capacity) {
  const geo=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(new Float32Array(capacity*3),3);
  const rgb=new T.Float32BufferAttribute(new Float32Array(capacity*3),3);
  const size=new T.Float32BufferAttribute(new Float32Array(capacity),1);
  const strength=new T.Float32BufferAttribute(new Float32Array(capacity),1);
  for(const [key,attr] of [['position',pos],['color',rgb],['radius',size],['strength',strength]])geo.setAttribute(key,attr.setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{density:{value:90}},
    vertexShader:`attribute vec3 color; attribute float radius,strength; uniform float density; varying vec3 tint; varying float opacity;
      void main(){tint=color;opacity=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(radius*density,1.,72.);}`,
    fragmentShader:`varying vec3 tint; varying float opacity;
      void main(){vec2 p=2.*gl_PointCoord-1.;float r=dot(p,p);if(r>1.) discard;
      float core=exp(-20.*r), glow=exp(-4.2*r);
      vec3 pearl=mix(tint*1.15,vec3(1.,.98,.94),.69*core*opacity);
      gl_FragColor=vec4(pearl,min(1.,core+.67*glow)*opacity);
      #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(geo,mat);points.frustumCulled=false;points.renderOrder=5;scene.add(points);
  const filaments=new T.BufferGeometry();
  const linePos=new T.Float32BufferAttribute(new Float32Array(capacity*6),3);
  const lineColor=new T.Float32BufferAttribute(new Float32Array(capacity*6),3);
  filaments.setAttribute('position',linePos.setUsage(T.DynamicDrawUsage));
  filaments.setAttribute('color',lineColor.setUsage(T.DynamicDrawUsage));
  const lines=new T.LineSegments(filaments,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false}));
  lines.frustumCulled=false;lines.renderOrder=4;scene.add(lines);
  let n=0,vertices=0;
  return {
    begin(density){n=0;vertices=0;mat.uniforms.density.value=density;},
    streak(ax,ay,az,bx,by,bz,color,alpha){
      if(vertices+2>linePos.count||alpha<.007)return;
      linePos.setXYZ(vertices,ax,ay,az);linePos.setXYZ(vertices+1,bx,by,bz);
      lineColor.setXYZ(vertices,color.r*alpha,color.g*alpha,color.b*alpha);
      lineColor.setXYZ(vertices+1,color.r*alpha*.87,color.g*alpha*.87,color.b*alpha*.87);vertices+=2;
    },
    dot(x,y,z,color,diameter,alpha=1){
      if(n>=capacity||alpha<=.003||diameter<=0)return;
      pos.setXYZ(n,x,y,z);rgb.setXYZ(n,color.r,color.g,color.b);strength.setX(n,Math.min(1,alpha));size.setX(n,diameter);n++;
    },
    end(){
      geo.setDrawRange(0,n);
      filaments.setDrawRange(0,vertices);
      for(const attr of [linePos,lineColor]){attr.clearUpdateRanges();attr.addUpdateRange(0,vertices*3);attr.needsUpdate=true;}
      for(const attr of [pos,rgb,size,strength]){attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;}
    }
  };
}

// Each row is a volley, with shell centres expressed in viewport coordinates.
// One family of light per shell, from coloured filament to pearl tips.
const shellPalettes = {
  champagne: [0xd38237, 0xffb542, 0xffd176, 0xfff3d8],
  frost:     [0x527dce, 0x79b1ff, 0xadddff, 0xf2f8ff],
  blush:     [0xb04e78, 0xe68099, 0xf4ac7c, 0xffe9d4],
  iris:      [0x7872c2, 0xaa96e4, 0xb0c6ff, 0xefecff],
  opal:      [0x9ccdc4, 0xdb99ac, 0xe6c675, 0xc2d9fd],
};
const scores = [
  ['champagne','champagne','blush','champagne'],
  ['frost','iris','frost','champagne'],
  ['blush','champagne','opal','frost'],
  ['champagne','frost','iris','champagne','blush','opal'],
];
const shapes=['chrysanthemum','peony','rings','willow'];
function makeShow(){
  const shells=[];
  function shell(time,x,y,radius,kind,family,count){
    const tones=shellPalettes[family].map(color=>new T.Color(color));
    const flight=random(.90,1.16);
    const life=kind==='final'?2.65:kind==='willow'?2.18:1.63;
    const tips=Array.from({length:count},(_,i)=>{
      let a=i*2.399963+random(-.045,.045),z=1-2*(i+.5)/count,h=Math.sqrt(1-z*z),dx=Math.cos(a)*h,dy=Math.sin(a)*h;
      if(kind==='rings'){a=(i%2?1:-1)*2*Math.PI*i/count;dx=Math.cos(a);dy=Math.sin(a)*(i%2?.49:.96);z=Math.sin(a)*(i%2?.80:-.19);}
      const inner=(kind==='final'||kind==='peony')&&i%3===0;
      const scale=radius*(inner?.48:1)*random(.87,1.12);
      return {dx:dx*scale*1.38,dy:dy*scale*.87,dz:z*scale*.76,life:life*random(.74,1.04),
        delay:inner?.17:0, glitter:i%5===0,
        color:inner ? tones[3] : tones[family==='opal' ? Math.floor((((a / TAU) % 1 + 1) % 1) * 4) : i%3],
        trail:random(.36,.52)*(kind==='willow'?1.50:1),phase:random(0,TAU)};
    });
    const echoes=[];
    if(radius>=1.35){
      for(let i=0;i<5;i++){
        const a=i*TAU/5+.22;
        const rays=Array.from({length:24},(_,j)=>{
          const angle=(j+random(-.20,.20))*TAU/24;
          return [Math.cos(angle)*random(.8,1.12),Math.sin(angle)*random(.76,1.08)];
        });
        echoes.push({x:Math.cos(a)*radius*1.30,y:Math.sin(a)*radius*.67,delay:.74+i*.08,rays,
          color:tones[(i+1)%4]});
      }
    }
    shells.push({time,x,y,kind,flight,life,tips,echoes,radius,color:tones[2]});
  }
  const volleys=[
    {start:0,interval:.30,count:6, size:.93},
    {start:2.26,interval:.24,count:9, size:1.02},
    {start:4.80,interval:.19,count:12,size:1.05},
    {start:7.25,interval:.15,count:16,size:.94}
  ];
  volleys.forEach(({start,interval,count,size},v)=>{
    for(let i=0;i<count;i++){
      const side=i%2===0?-1:1;
      const x=side*(.12+.62*((Math.floor(i/2)*.618+v*.19)%1));
      const y=.43+.20*((i*.382+v*.28)%1);
      shell(start+interval*i,x,y,size*random(.72,1.16),shapes[(i+v)%4],scores[v][i%scores[v].length],94+(i%3)*16);
    }
  });
  shell(10.15,-.54,.48,1.37,'willow','champagne',154);
  shell(10.42,.54,.53,1.37,'rings','frost',154);
  shell(11.02,0,.45,1.72,'final','champagne',236);
  return shells;
}

function drawFireworks(ink,show,elapsed,reduce,sparkScale){
  for(const burst of show){
    const age=elapsed-burst.time,air=age-burst.flight;
    if(age<0||air>burst.life*1.04+1)continue;
    const {x,y,z}=burst.destination, origin=burst.origin;
    let lastX,lastY,lastZ;
    for(let j=0;j<21;j++){
      const u=(age-j*.016)/burst.flight;
      if(u<0||u>1)continue;
      const ease=1-(1-u)**1.35;
      const px=origin.x+(x-origin.x)*ease,py=origin.y+(y-origin.y)*ease,pz=origin.z+(z-origin.z)*ease;
      const tail=1-j/22;
      if(lastX!==undefined)ink.streak(lastX,lastY,lastZ,px,py,pz,sparkGold,tail*.70);
      ink.dot(px,py,pz,j<3?white:sparkGold,(.103-j*.003)*sparkScale,tail);
      lastX=px;lastY=py;lastZ=pz;
    }
    if(air<0)continue;
    // A coloured halo opens around the ignition point before the branches separate.
    const ignition=Math.exp(-air*5.8);
    ink.dot(x,y,z,burst.color,(reduce?.33:.72)*sparkScale*ignition,.68*ignition);
    ink.dot(x,y,z,white,.24*sparkScale*ignition,ignition);
    for(const echo of burst.echoes){
      const t=air-echo.delay;
      if(t<=0 || t>.84)continue;
      const cx=x+echo.x*burst.spread,cy=y+echo.y*burst.spread;
      const reach=(1-Math.exp(-4*t))*.55*burst.spread, fade=clamp((.84-t)/.3);
      for(const [dx,dy] of echo.rays){
        const ex=cx+dx*reach,ey=cy+dy*reach-.25*t*t;
        ink.streak(cx+dx*reach*.72,cy+dy*reach*.72-.25*t*t,z,ex,ey,z,echo.color,fade*.8);
        ink.dot(ex,ey,z,echo.color,.145*sparkScale,fade);
      }
    }
    for(const s of burst.tips){
      const segments=reduce?5:10;
      let prevX,prevY,prevZ;
      for(let j=0;j<segments;j++){
        const lag=j/(segments-1),t=air-s.delay-lag*s.trail;
        if(t<=0||t>s.life)continue;
        const distance=1.62*(1-Math.exp(-1.64*t));
        const drop=(burst.kind==='willow'?.44:.26)*t*t;
        const fade=clamp((s.life-t)/.55)*(1-.87*lag);
        const shimmer=reduce||t<.60?1:.74+.26*Math.sin(t*12+s.phase);
        const px=x+s.dx*distance*burst.spread,py=y+(s.dy*distance-drop)*burst.spread,pz=z+s.dz*distance*burst.spread;
        if(prevX!==undefined)ink.streak(prevX,prevY,prevZ,px,py,pz,s.color,.76*fade*shimmer);
        prevX=px;prevY=py;prevZ=pz;
        if(j===0 || j%2===1){
          ink.dot(px,py,pz,s.color,(j===0?.183:.083)*sparkScale*(1-.46*lag),fade*shimmer);
        }
        // Late flecks of gold and silver linger along the curved trails.
        if(!reduce && s.glitter && j===3 && t>.62){
          const glint=Math.max(0,Math.sin(t*11+s.phase));
          const gleam=burst.kind==='willow'||burst.kind==='final' ? white : silver;
          ink.dot(px,py,pz,gleam,.16*sparkScale,fade*glint*glint);
        }
      }
    }
  }
}

export function createStarTheatre(renderer,garden,view,gardenCenter){
  const stage=new T.Group();
  const forward=view.getWorldDirection(new T.Vector3()).setY(0).normalize();
  const launchBaseline=gardenCenter.clone().addScaledVector(forward,6);
  launchBaseline.y=.42;
  const skyPlane=new T.Plane().setFromNormalAndCoplanarPoint(forward,launchBaseline);
  stage.position.copy(launchBaseline);
  stage.rotation.y=Math.atan2(-forward.x,-forward.z);
  garden.add(stage);
  stage.updateMatrixWorld(true);

  const ink=lightInk(stage,30000);
  let width=0,height=0,density=0,sparkScale=1;
  const show=makeShow();
  const ray=new T.Raycaster(),world=new T.Vector3(),screen=new T.Vector2();
  function layout(){
    const canvas=renderer.domElement;
    width=canvas.clientWidth;height=canvas.clientHeight;
    view.updateMatrixWorld();
    function at(x,y){
      ray.setFromCamera(screen.set(x,y),view);
      return stage.worldToLocal(ray.ray.intersectPlane(skyPlane,world).clone());
    }
    const span=at(.5,.55).x-at(-.5,.55).x;
    density=width/(2*span)*renderer.getPixelRatio();
    const shortSide=span*Math.min(1,height/width);
    sparkScale=shortSide/4.8;
    const launchScreenY = world.copy(launchBaseline).project(view).y;
    for(const burst of show){
      // Both endpoints share a screen column, even in the tilted panorama camera.
      burst.origin = at(burst.x, launchScreenY);
      burst.destination=at(burst.x,burst.y);
      // Give the larger crowns room to open while keeping their upper and side tips in frame.
      const headroom=at(burst.x,.97).y-burst.destination.y;
      const edge=at(burst.x<0?-.97:.97,burst.y);
      const sideRoom=Math.abs(edge.x-burst.destination.x);
      burst.spread=Math.min(shortSide*.33,headroom/(1.55*burst.radius),sideRoom/(2.5*burst.radius));
    }
  }
  function paint(elapsed,reduce){
    if(renderer.domElement.clientWidth!==width||renderer.domElement.clientHeight!==height)layout();
    ink.begin(density);
    drawFireworks(ink,show,elapsed,reduce,sparkScale);
    ink.end();
    renderer.render(garden,view);
  }
  const duration=Math.max(...show.map(b=>b.time+b.flight+b.life*1.04))+1;
  const firstBurst = Math.min(...show.map(b => b.time + b.flight));
  return {paint,duration,firstBurst,dispose(){
    garden.remove(stage);
    stage.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
    stage.clear();
  }};
}
