import * as THREE from 'three';

const TAU = Math.PI * 2;

// A raised heart and a scalloped rim give each floret a cupped, five-petalled profile.
function corolla() {
  const positions=[0,.10,0], colors=[1,.79,.48], indices=[];
  const steps=15;
  for (let row=0;row<2;row++) for (let i=0;i<steps;i++) {
    const a=TAU*i/steps, lobe=Math.cos(a*5), radius=row ? .98+.24*lobe : .42;
    positions.push(radius*Math.cos(a),row ? .12+.18*lobe : -.11,radius*Math.sin(a));
    const tint=row ? 1 : .83;
    colors.push(tint,tint,tint);
    const k=1+row*steps+i, next=1+row*steps+(i+1)%steps;
    if(row)indices.push(k-steps,next,k,next-steps,next,k-steps);
    else indices.push(0,next,k);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function scallopedBall(isCrown = false) {
  const shape=new THREE.IcosahedronGeometry(1,isCrown ? 2 : 1), points=shape.attributes.position;
  const shades=[];
  for (let i=0;i<points.count;i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    const ridge=Math.cos(x*7+z*3)*Math.sin(z*9+y*6);
    const r=1+(isCrown ? .20 : .12)*ridge;
    points.setXYZ(i,x*r,y*r,z*r);
    const light=.83+.12*y+.05*ridge;
    if(isCrown) {
      const shade=THREE.MathUtils.clamp(.74+.21*y+.15*ridge,0,1);
      shades.push(.80+.20*shade,.37+.63*shade,.48+.52*shade);
    } else shades.push(light,light,light);
  }
  shape.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  return shape;
}

const geometry={
  bough:new THREE.CylinderGeometry(.72,1,1,7), foliage:scallopedBall(), crown:scallopedBall(true),
  leaf:new THREE.SphereGeometry(1,7,4), bloom:corolla(),
  tuft:new THREE.ConeGeometry(1,1,5),
};
const finishes={bough:.98,foliage:.92,crown:.98,leaf:.69,bloom:.56,tuft:1};

function batch(parent, lighting, visit) {
  const root=new THREE.Group();parent.add(root);
  const parts=new Map(), pose=new THREE.Object3D(), tint=new THREE.Color();
  function put(kind,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);pose.rotation.set(rx,ry,rz);pose.updateMatrix();
    if (!parts.has(kind)) parts.set(kind,[]);
    parts.get(kind).push([pose.matrix.clone(),color]);
  }
  function twig(x,y,z,ex,ey,ez,r,color) {
    const axis=new THREE.Vector3(ex-x,ey-y,ez-z), len=axis.length();
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.divideScalar(len));
    const e=new THREE.Euler().setFromQuaternion(q);
    put('bough',color,(x+ex)/2,(y+ey)/2,(z+ez)/2,r,len,r,e.x,e.y,e.z);
  }
  function finish() {
    for (const [kind,items] of parts) {
      const g=geometry[kind];
      const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:finishes[kind],vertexColors:!!g.attributes.color});
      const mesh=new THREE.InstancedMesh(g,material,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.setHex(c));});
      mesh.computeBoundingSphere();root.add(mesh);
    }
    const light={value:0};lighting.shadeTree(root,light);
    return ()=>{light.value=Math.max(lighting.visits.value[visit-1].z*.87,lighting.finale.value);};
  }
  return {put,twig,finish};
}

const crowns=[
  [0xb96884,0xd68aa3,0xf0acc1,0xffced5],
  [0xc09ca0,0xdfc1bd,0xf2dbd1,0xfff0df],
  [0xaa677b,0xc88393,0xe99ca8,0xfac0b5],
];
const greens=[0x496b5d,0x70885f,0x77946e,0x8fa178];
function tree(b,x,z,h,w,palette,spin) {
  const {put,twig}=b, c=crowns[palette];
  const lean=.16*Math.cos(spin)*w, y0=.043;
  twig(x,y0,z,x+lean,h*.39,z+.06,h*.050,0x76594e);
  twig(x+lean,h*.39,z+.06,x-.04,h*.72,z-.06,h*.039,0x886452);
  for (let j=0;j<7;j++) {
    const a=spin+j*2.4, outer=j>1, radius=(outer?.74:.34)*w;
    const bx=x+Math.cos(a)*radius, bz=z+Math.sin(a)*radius;
    const by=h*(outer ? .69+.105*(.5+.5*Math.sin(j*3.8+spin)) : .89+.035*j);
    const kx=x+(bx-x)*.42, kz=z+(bz-z)*.42;
    twig(x+lean*.6,h*(j%2?.44:.54),z,kx,by-.25*h,kz,h*.030,0x895e52);
    twig(kx,by-.25*h,kz,bx,by,bz,h*.019,0x9b7461);
    for (let k=0;k<4;k++) {
      const ang=a+k*2.2;
      const px=bx+Math.cos(ang)*w*.25, pz=bz+Math.sin(ang)*w*.24;
      const py=by+(.09+.085*Math.sin(k*2.4+j))*h;
      put('crown',c[(k+j)%3],px,py,pz,w*.40,h*.111,w*.33,.13,ang,.13*Math.sin(ang));
      if(k===1)put('leaf',greens[j%4],px,py-.075*h,pz,w*.32,h*.065,w*.24,0,ang,0);
      // Pale sprays sit on the sunlit edges of a darker, thicker canopy.
      for(let f=0;f<6;f++) {
        const az=ang+f*2.4, elevation=.14+.82*((f+.5)/6);
        const radius=Math.sqrt(1-elevation*elevation);
        const fx=px+Math.cos(az)*w*.413*radius, fz=pz+Math.sin(az)*w*.369*radius;
        const fy=py+h*.122*elevation;
        put('bloom',c[(j+f)%4===0?2:3],fx,fy,fz,w*.104,w*.10,w*.107,
          .92*radius*Math.sin(az),az,-.92*radius*Math.cos(az));
      }
    }
  }
}

const palettes=[
  [0x9f5f8c,0xc785ab,0xe1a8be,0xf2c7ca], // pink hydrangeas
  [0x7064a9,0x9685c6,0xb39ad7,0xd0b8e7], // lavender
  [0xb59450,0xe4b866,0xf0d391,0xffe1ac], // buttercups
  [0x778dbc,0x94b2d5,0xb0cbdc,0xe2dfed], // blue hydrangeas
  [0xb66c69,0xd68a78,0xeba68d,0xffc6a4], // coral
  [0xc5b6a0,0xe9d9c3,0xffefd8,0xffe6d3], // ivory daisies
];
function randomSequence(seed) {
  let state=seed;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}

// A drift is one continuous mass: leafy cushions underneath, one dominant flower on top.
function meadow(b,walk,patch,seed) {
  const [cx,cz,rx,rz,angle,palette,form]=patch, colors=palettes[palette];
  const {put}=b, random=randomSequence(seed), ca=Math.cos(angle), sa=Math.sin(angle);
  const n=Math.ceil(rx*rz*8);
  for(let i=0;i<n;i++) {
    const r=Math.sqrt((i+.35)/n), a=i*2.39996+(random()-.5)*.21;
    const u=rx*r*Math.cos(a), v=rz*r*Math.sin(a);
    const x=cx+u*ca-v*sa, z=cz+u*sa+v*ca;
    if(!walk.roomFor(x,z,.35))continue;
    const size=(.69+.38*random())*(1-.24*r*r), base=.045;
    put('foliage',greens[i%4],x,base+.13*size,z,.52*size,.25*size,.46*size,.08,a,0);
    for(let j=0;j<3;j++) {
      const az=a+j*2.1;
      put('leaf',greens[(i+j+1)%4],x+.22*size*Math.cos(az),base+.17*size,z+.22*size*Math.sin(az),
        .28*size,.053*size,.105*size,0,-az,.32);
    }
    const color=colors[Math.floor(random()*4)], top=base+size*(.28+random()*.10);
    if(form===0) {
      // Hydrangea heads: many small florets sitting on a single round volume.
      put('foliage',color,x,top,z,.25*size,.21*size,.23*size,.07,a,.1);
      for(let f=0;f<7;f++) {
        const ay=(f+.5)/7, rr=Math.sqrt(1-ay*ay), spin=a+f*2.4;
        put('bloom',colors[(i+f)%4],x+.228*size*rr*Math.cos(spin),top+.16*size*ay,z+.214*size*rr*Math.sin(spin),
          .093*size,.083*size,.092*size,.65*rr*Math.sin(spin),spin,.65*rr*Math.cos(spin));
      }
    } else if(form===1) {
      for(let s=0;s<3;s++) {
        const spin=a+s*2.1, px=x+Math.cos(spin)*.14, pz=z+Math.sin(spin)*.13;
        for(let k=0;k<4;k++){
          const width=(.102-k*.015)*size;
          put('leaf',colors[(i+k)%4],px+k*.012*Math.cos(spin),top+(.02+s*.04+k*.085)*size,pz,
            width,.106*size,width,.09,spin,.12);
        }
      }
    } else {
      for(let f=0;f<5;f++){
        const spin=a+f*2.4, px=x+Math.cos(spin)*.27*size,pz=z+Math.sin(spin)*.22*size;
        const y=top+.075*size*Math.sin(f+.7);
        put('leaf',greens[0],px,y-.09,pz,.018,.12,.018);
        put('bloom',colors[(i+f)%4],px,y,pz,.132*size,.11*size,.135*size,.16*Math.cos(spin),spin,.18*Math.sin(spin));
        put('leaf',0xd6a45c,px,y+.016,pz,.031*size,.024*size,.031*size);
      }
    }
  }
}

function shrub(b,x,z,size,seed) {
  for(let n=0;n<7;n++){
    const a=n*2.4+seed, r=n===0?0:size*(.28+.15*Math.sin(n));
    b.put('foliage',greens[(n+seed)%4],x+Math.cos(a)*r,.10+size*(.23+.05*Math.sin(n)),z+Math.sin(a)*r,
      size*(.53-.018*n),size*(.35-.018*n),size*.43,.06,a,.09);
  }
  for(let i=0;i<13;i++){
    const a=i*2.4+seed, p=size*(.50+.13*Math.sin(i*3));
    b.put('tuft',greens[(i+1)%4],x+Math.cos(a)*p,.16*size+.05,z+Math.sin(a)*p,
      .059*size,(.31+.17*(i%3))*size,.035*size,.32*Math.cos(a),a,.41*Math.sin(a));
  }
}

function perimeterWalk(root,outline) {
  const pos=[],idx=[],centers=[];
  const segments=192;
  for(let i=0;i<segments;i++){
    const t=i/segments, p=outline.getPointAt(t);
    const tangent=outline.getPointAt((t+.001)%1).sub(outline.getPointAt((t+.999)%1)).normalize();
    const nx=-tangent.y,nz=tangent.x;
    const inset=1.95+.39*Math.sin(t*TAU*3+.8)+.24*Math.cos(t*TAU*5);
    const x=p.x+nx*inset,z=p.y+nz*inset;
    centers.push({x,z,bx:p.x,bz:p.y,nx,nz});
    const width=.25+.04*Math.cos(t*TAU*6);
    pos.push(x-nx*width,.055,z-nz*width,x+nx*width,.055,z+nz*width);
    const k=i*2,n=(k+2)%(segments*2);idx.push(k,k+1,n,k+1,n+1,n);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  root.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xb8ac93,roughness:1,side:THREE.DoubleSide})));
  return {roomFor(x,z,margin){
    let nearest=Infinity, inside=0;
    for(const c of centers){
      if((x-c.x)**2+(z-c.z)**2 < (.27+margin*.7)**2)return false;
      const dx=x-c.bx,dz=z-c.bz, dd=dx*dx+dz*dz;
      if(dd<nearest){nearest=dd;inside=dx*c.nx+dz*c.nz;}
    }
    return inside>margin;
  }};
}

export function plantExpandedGarden(scene,outline,lighting) {
  const paths=new THREE.Group();scene.add(paths);
  const walk=perimeterWalk(paths,outline);lighting.shadeTree(paths);
  // Each grove belongs to the nearby part of the player's route.
  const areas=[
    {tile:4,trees:[[-8.8,-7.9,3.6,1.52,1],[-11.4,-6.6,2.85,1.14,0],[-6.0,-8.55,2.55,1.13,0],[-3.7,-6.9,3.15,1.32,2],[-1.3,-8.45,2.44,1.12,1],[1.7,-6.65,3.52,1.43,0],[4.7,-6.30,2.85,1.18,1]],
     beds:[[-10,-5.8,2.6,1.22,-.23,3,0],[-7,-5.4,2.30,1.04,.23,5,2],[-4,-5.9,2.45,1.13,-.25,0,0],[-.6,-5.1,2.60,1.24,.28,1,1],[2.5,-4.3,2.5,1.13,.5,4,2],[-5.35,-8.65,3.55,1.0,.1,1,0],[1.1,-8.7,2.85,.89,-.15,5,2],[-9.8,-9.15,2.1,.65,-.1,0,0]]},
    {tile:8,trees:[[7.92,-3.95,3.35,1.34,1],[8.12,-1.45,2.32,.96,0],[8.40,3.28,3.25,1.24,2],[8.53,9.45,2.8,1.12,1]],
     beds:[[5.45,-3.1,2.7,1.22,.94,5,2],[6.05,.14,2.60,1.21,1.18,0,0],[6.22,3.76,2.45,1.11,1.6,3,0],[5.80,7.17,2.7,1.07,1.4,2,2],[6.15,10.35,2.24,1.04,1.0,1,1],[8.53,6.35,2.48,.69,1.50,4,2]]},
    {tile:12,trees:[[5.9,13.73,3.15,1.34,0],[3.4,15.32,2.67,1.2,1],[-.65,15.42,3.05,1.22,0],[-6.15,15.48,3.0,1.27,1],[-9.45,14.93,2.68,1.08,2]],
     beds:[[4.5,12.5,2.7,1.15,.38,4,0],[1.40,12.0,2.80,1.0,-.16,5,2],[-2.05,12.32,2.55,1.15,.19,3,0],[-5.45,12.60,2.75,1.21,-.16,1,1],[-8.55,12.44,2.15,1.22,.27,0,0],[-3.35,15.47,2.7,.65,.12,2,2],[6.1,15.20,1.78,.82,-.45,1,1]]},
    {tile:16,trees:[[-12.2,11.95,3.3,1.4,1],[-13.0,8.45,2.5,1.05,0],[-12.84,.05,3.25,1.19,0],[-11.4,-3.25,2.65,1.09,1]],
     beds:[[-10.27,10.01,2.30,1.00,1.12,5,2],[-10.35,7.15,2.30,.97,1.71,0,0],[-10.52,3.90,2.32,1.02,1.38,4,2],[-10.23,.76,2.47,1.05,1.72,1,1],[-9.65,-2.52,2.5,1.13,1.93,3,0],[-12.89,5.05,2.45,.64,1.54,2,2]]},
  ];
  const updates=[], canopyBounds=[];
  for(const [i,area] of areas.entries()){
    const b=batch(scene,lighting,area.tile);
    for(const [j,[x,z,h,w,p]] of area.trees.entries()){
      tree(b,x,z,h,w,p,i*1.3+j*2.18);
      canopyBounds.push(new THREE.Vector3(x,h*1.16,z));
      for(let tip=0;tip<8;tip++){
        const a=tip*TAU/8;
        canopyBounds.push(new THREE.Vector3(x+1.47*w*Math.cos(a),h*.99,z+1.47*w*Math.sin(a)));
      }
      for(let s=0;s<4;s++){
        const a=s*2.4+j;
        const sx=x+Math.cos(a)*(.77+.19*s),sz=z+Math.sin(a)*(.72+.16*s);
        if(walk.roomFor(sx,sz,.48))shrub(b,sx,sz,.69+.12*(s%3),j+2*s);
      }
    }
    area.beds.forEach((bed,j)=>meadow(b,walk,bed,301+i*79+j*13));
    updates.push(b.finish());
  }
  return {canopyBounds, update() { for(const update of updates)update(); }};
}
