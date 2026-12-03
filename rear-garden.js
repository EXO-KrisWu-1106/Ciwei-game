import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { stepHedgehog } from './opening-room.js';

const sphere = new THREE.SphereGeometry(1, 12, 9);
const pebble = new THREE.IcosahedronGeometry(1, 1);
const slab = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
const stem = new THREE.CylinderGeometry(0.76, 1, 1, 8);
const circle = new THREE.TorusGeometry(1, 0.1, 6, 20);
const clay = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
const leafColors = [0x657f6b, 0x849a79, 0x9dac82];
const flowers = [0x8075b9, 0x9b87cd, 0xb09cde, 0xcfb7ed, 0x927fbd];
const plumColors = [0x804369, 0xa05878, 0x654768, 0xbd7484];
const nuts = [0xb07845, 0xb98752, 0xc59363, 0xa67550];
const wood = 0x86614e;
const turn = Math.PI * 2;

function group(parent, x, y, z, angle = 0, size = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = angle;
  g.scale.setScalar(size);
  parent.add(g);
  return g;
}

// Repeated petals, nuts and leaves share geometry and a draw call.
function clayParts(root) {
  const layers = new Map();
  const stamp = new THREE.Object3D();
  function put(parent, geometry, color, position, scale, rotation = [0, 0, 0]) {
    stamp.position.set(...position);
    stamp.scale.set(...scale);
    stamp.rotation.set(...rotation);
    stamp.updateMatrix();
    if (!layers.has(geometry)) layers.set(geometry, []);
    layers.get(geometry).push([parent, stamp.matrix.clone(), color]);
  }
  function branch(parent, a, b, radius, color) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
    const e = new THREE.Euler().setFromQuaternion(rotation);
    put(parent, stem, color, start.lerp(end, 0.5).toArray(), [radius, axis.length(), radius], [e.x, e.y, e.z]);
  }
  function finish() {
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    const m = new THREE.Matrix4();
    for (const [geometry, entries] of layers) {
      const mesh = new THREE.InstancedMesh(geometry, clay, entries.length);
      for (const [i, [parent, local, color]] of entries.entries()) {
        m.multiplyMatrices(inverse, parent.matrixWorld).multiply(local);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new THREE.Color(color));
      }
      root.add(mesh);
    }
  }
  return { put, branch, finish };
}

// A flared five-lobed blossom with an open throat, seen from beneath the crown.
function trumpetGeometry() {
  const vertices = [], indices = [];
  const rings = [[0, 0.20], [-0.34, 0.32], [-0.72, 0.52], [-0.93, 0.77], [-0.85, 0.96], [-0.74, 0.80], [-0.56, 0.39]];
  for (const [r, [y, radius]] of rings.entries()) {
    for (let i = 0; i < 15; i++) {
      const a = i * turn / 15, scallop = Math.cos(a * 5);
      const lip = r >= 3 ? 0.12 * scallop : 0;
      vertices.push(Math.cos(a) * radius * (1 + lip), y + lip, Math.sin(a) * radius * (1 + lip));
      if (r === 0) continue;
      const p = r * 15 + i, q = r * 15 + (i + 1) % 15;
      indices.push(p - 15, q - 15, p, q - 15, q, p);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
const trumpet = trumpetGeometry();

// A panicle crown has distinct scalloped rims instead of a smooth spherical outline.
const panicle = new THREE.IcosahedronGeometry(1, 2);
const points = panicle.attributes.position;
for (let i = 0; i < points.count; i++) {
  const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
  const ripple = 1 + .105 * Math.sin(11*x + 2*z) * Math.cos(12*z + 4*y)
    + .055 * Math.sin(14*y - 3*x);
  points.setXYZ(i, x*ripple, y*ripple, z*ripple);
}
panicle.computeVertexNormals();

function plantJacaranda(parts, tree, seed) {
  const { put, branch } = parts;
  const bark = [0x79594f, 0x8e675c, 0xa27a66];
  const trunk = [[0, 0, 0], [0.13, 0.72, 0.02], [-0.16, 1.34, 0.04], [0.04, 1.91, 0]];
  for (let i = 0; i < 3; i++) {
    branch(tree, trunk[i], trunk[i + 1], 0.20 - i * 0.038, bark[i]);
    put(tree, sphere, bark[i], trunk[i + 1], [0.145 - i * .03, .12, .14 - i * .03]);
  }
  for (let i = 0; i < 5; i++) {
    const a = 1.257 * i;
    branch(tree, [.045, .23, .012], [Math.cos(a) * .38, -.005, Math.sin(a) * .37], .055, bark[0]);
  }
  for (let b = 0; b < 9; b++) {
    const a = b * 2.4 + seed;
    const reach = 0.87 + 0.41 * (0.5 + 0.5 * Math.sin(b * 8.1 + seed));
    const y = 1.88 + b % 3 * .27;
    const direction = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const fork = [direction.x * reach * .53, y - .24, direction.z * reach * .53];
    branch(tree, trunk[b % 3 === 0 ? 1 : 2], fork, .076 - b % 3 * .01, bark[1]);
    for (const side of [-1, 1]) {
      const angle = a + side * .24;
      const x = Math.cos(angle) * reach, z = Math.sin(angle) * reach, h = y + side * .075;
      branch(tree, fork, [x, h, z], .047, bark[2]);
      put(tree, pebble, leafColors[b % 3], [x, h + .065, z], [.47, .18, .34], [0, -a, side * .12]);
      for (let j = 0; j < 6; j++) {
        const spin = j * 2.40 + a, r = .16 + .14 * (j % 2);
        const px = x + Math.cos(spin) * r, pz = z + Math.sin(spin) * r;
        const top = h + .14 + .075 * Math.sin(j * 3.1 + b);
        put(tree, panicle, flowers[(b + j) % 5], [px, top, pz], [.22, .106 + j % 2 * .03, .17], [.06, spin, side * .21]);
        for (let tip = 0; tip < 3; tip++) {
          const whorl = spin + tip * turn / 3;
          put(tree, trumpet, flowers[(b + j + tip + 2) % 5],
            [px + .15 * Math.cos(whorl), top + .062, pz + .13 * Math.sin(whorl)],
            [.070,.090,.067], [2.15 + .48 * Math.cos(whorl), whorl, Math.sin(whorl)]);
        }
        // Panicles hang in tapered bunches around the irregular canopy edge.
        for (let k = 0; k < 4; k++) {
          const tilt = spin + k * 2.25;
          const spread = .070 - k * .013;
          put(tree, trumpet, flowers[(b + j + k) % 5],
            [px + Math.cos(tilt) * spread, top - .12 - k * .061, pz + Math.sin(tilt) * spread],
            [.074 - k * .009, .094 - k * .009, .071 - k * .008], [.34 * Math.cos(tilt), tilt, .35 * Math.sin(tilt)]);
        }
      }
      const spray = group(tree, x + direction.x * .26, h - .1, z + direction.z * .26, -a);
      branch(spray, [0, 0, 0], [.39, -.09, 0], .015, leafColors[0]);
      for (let j = 0; j < 4; j++) for (const sign of [-1, 1]) {
        put(spray, sphere, leafColors[(b + j) % 3], [j * .083, -.018 * j, sign * .062],
          [.104 - j * .011, .018, .040], [0, -sign * .65, -.16]);
      }
    }
  }
  // A few fallen corollas connect the tree visually to the ground.
  for (let i = 0; i < 35; i++) {
    const a = i * 2.4 + seed, r = .45 + Math.sqrt(i / 35) * .98;
    put(tree, trumpet, flowers[(i + 2) % 5], [Math.cos(a) * r, .022, Math.sin(a) * r],
      [.029, .035, .030], [1.1, a, .4]);
  }
}

function nutGeometry() {
  const profile = [[0, -.9], [.52, -.78], [.83, -.48], [.93, -.07], [.80, .41], [.49, .70], [.20, .87], [0, 1.04]];
  return new THREE.LatheGeometry(profile.map(([x,y]) => new THREE.Vector2(x,y)), 14);
}
const nutShell = nutGeometry();

function harvest(parts, spot, isPlum, size = 1) {
  const { put, branch } = parts;
  const r = (isPlum ? .116 : .086) * size;
  for (let level = 0; level < 3; level++) {
    const count = [8, 5, 1][level], ring = [2.10, 1.22, 0][level] * r;
    for (let i = 0; i < count; i++) {
      const a = i * turn / count + level * .54, x = ring * Math.cos(a), z = ring * Math.sin(a);
      const y = r * (.93 + level * 1.40);
      if (isPlum) {
        put(spot, sphere, plumColors[(i + level) % 4], [x,y,z], [r,r*1.07,r*.97], [.1, a, -.13]);
        branch(spot, [x,y+r*.91,z], [x+.025,y+r*1.32,z-.007], r*.078, wood);
        if ((i + level) % 3 === 0) put(spot, sphere, leafColors[1], [x+.047,y+r*1.2,z], [.060,.011,.026], [0,a,.23]);
      } else {
        const nut = group(spot, x, y, z, a);
        nut.rotation.z = .38 * Math.sin(a + level);
        put(nut, nutShell, nuts[(i + level) % 4], [0,0,0], [r,r,r]);
        put(nut, sphere, 0xe2bc86, [0,-r*.70,0], [r*.66,r*.25,r*.66]);
        if (i % 3 === 0) {
          for (let j = 0; j < 3; j++) {
            const spin = a + j * turn / 3;
            put(nut, sphere, 0x969453, [Math.cos(spin)*r*.79,-.01,Math.sin(spin)*r*.79],
              [r*.22,r*.83,r*.37], [.26, -spin, .3]);
          }
        }
      }
    }
  }
}

function picnicBlanket(root) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f2d4ba'; ctx.fillRect(0,0,256,256);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = 'rgba(184,95,117,0.38)';
    ctx.fillRect(i*32,0,15,256); ctx.fillRect(0,i*32,256,15);
    ctx.fillStyle = 'rgba(152,81,103,0.52)';
    ctx.fillRect(i*32+19,0,2,256); ctx.fillRect(0,i*32+19,256,2);
  }
  ctx.strokeStyle='#fff2d5'; ctx.lineWidth=2; ctx.setLineDash([5,4]); ctx.strokeRect(6,6,244,244);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(1.30,.037,1.45,2,.015),
    new THREE.MeshStandardMaterial({map:tex,roughness:1}));
  blanket.position.y=.025;root.add(blanket);
}

function teaBasket(parts, root) {
  const { put, branch } = parts;
  put(root, slab, 0xa07451, [0,.115,0], [.43,.22,.32]);
  for(let i=0;i<4;i++) {
    put(root, slab, i%2?0xd1a574:0xbe8c5b, [0,.053+i*.052,0], [.45,.029,.34]);
  }
  for(let i=0;i<6;i++)for(const s of [-1,1]) {
    put(root, slab, 0xb7865c, [(i-2.5)*.07,.12,s*.168], [.022,.18,.014]);
  }
  const arc = Array.from({length:11},(_,i)=>[Math.cos(i*Math.PI/10)*.17,.21+Math.sin(i*Math.PI/10)*.18,0]);
  for(let i=1;i<arc.length;i++)branch(root,arc[i-1],arc[i],.019,wood);
  put(root, slab, 0xc67779, [0,.223,.015], [.36,.029,.25], [0,.09,.035]);
}

function addPicnic(parts, root) {
  picnicBlanket(root);
  for(let i=0;i<13;i++)for(const side of [-1,1]){
    parts.put(root, slab, 0xe8c9ab, [side*.663,.021,(i-6)*.101], [.075,.018,.021], [0,side*.14,0]);
  }
  teaBasket(parts,group(root,.36,.04,-.42,-.23));
  for(const [x,z] of [[.19,.39],[-.27,-.13]]){
    parts.put(root, sphere, 0xe8d5b4, [x,.066,z], [.115,.018,.107]);
    parts.put(root, sphere, 0xb16c74, [x,.112,z], [.058,.049,.054]);
  }
  const cup=group(root,-.07,.048,.04);
  parts.put(cup, stem, 0x8bb2a7, [0,.055,0], [.065,.10,.065]);
  parts.put(cup, circle, 0x8bb2a7, [.062,.058,0], [.046,.043,.030]);
}

function hairFlower(parts, root, color) {
  for(let i=0;i<5;i++){
    const a=i*turn/5;
    parts.put(root,sphere,color,[Math.cos(a)*.039,Math.sin(a)*.039,0],[.038,.029,.017],[0,0,a]);
  }
  parts.put(root,sphere,0xeac477,[0,0,.014],[.025,.025,.016]);
}

function boxCamera(parts, root) {
  parts.put(root,slab,0x456b6b,[0,0,0],[.237,.143,.090]);
  parts.put(root,slab,0xbca486,[0,.063,0],[.241,.029,.094]);
  parts.put(root,slab,0x685755,[-.064,.095,0],[.085,.045,.064]);
  parts.put(root,slab,0xd9c69a,[.071,.087,0],[.042,.026,.040]);
  parts.put(root,circle,0xdbb883,[.013,0,.062],[.057,.057,.068]);
  parts.put(root,sphere,0x314b59,[.013,0,.059],[.046,.046,.028]);
  parts.put(root,sphere,0xadcac6,[.027,.013,.082],[.013,.012,.006]);
}

export function createRearGarden(scene, normalizedHedgehog, lighting) {
  const root = group(scene,0,0,0);
  root.name = '蓝花楹下的后花园';
  const parts = clayParts(root);
  plantJacaranda(parts,group(root,-5.70,.077,7.19,.27,1.05),.45);
  plantJacaranda(parts,group(root,-6.64,.058,-1.04,-.80,1.18),1.92);

  const picnic = group(root,-6.91,.055,.66,.15);
  addPicnic(parts,picnic);
  const plumCrate = group(root,-6.49,.065,5.65,.18);
  parts.put(plumCrate,slab,wood,[0,.032,0],[.82,.064,.68]);
  for(const sign of [-1,1])for(const y of [.08,.17]){
    parts.put(plumCrate,slab,0xc29568,[sign*.39,y,0],[.042,.057,.65]);
    parts.put(plumCrate,slab,0xad8057,[0,y,sign*.327],[.81,.056,.036]);
  }
  harvest(parts,group(plumCrate,0,.063,0),true,1.12);
  const nutMat = group(root,-6.52,.065,1.72,-.38);
  parts.put(nutMat,sphere,0xb5a47c,[0,.018,0],[.44,.035,.32]);
  harvest(parts,group(nutMat,0,.039,0),false,1.22);

  let fur;
  normalizedHedgehog.traverse(mesh => { if (mesh.isMesh) fur = mesh.material; });
  // Each family picks up the warmth of the stretch of path directly beside it.
  const guestLights = [];
  function guest(x,y,z,height,heading,tile) {
    const actor = group(root,x,y,z,heading,height/.60);
    const body = group(actor,0,0,0);
    const model=normalizedHedgehog.clone(true);
    // Only the guests share this dusk-graded material, and each keeps its own paw pose.
    const guestMaterial = fur.clone();
    const light = { value: 0 };
    guestLights.push({ light, visit: lighting.visits.value[tile - 1] });
    let feet;
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.material=guestMaterial;
      if(mesh.morphTargetInfluences)feet=mesh;
    });
    lighting.shadeTree(model, light);
    body.add(model);
    return {actor,body,feet};
  }
  const photographer=guest(-6.09,.080,6.33,.62,-.33,15);
  const cameraRig=group(photographer.body,0,.286,.262);
  const cameraParts=clayParts(cameraRig);
  boxCamera(cameraParts,cameraRig);
  for(const sign of [-1,1]){
    cameraParts.branch(cameraRig,[sign*.128,.046,-.10],[sign*.094,.00,-.016],.010,0x8d6354);
    cameraParts.put(cameraRig,sphere,0xcaa787,[sign*.12,-.028,.008],[.038,.040,.042]);
  }
  cameraParts.finish();
  const parent=guest(-6.11,.084,7.71,.65,-3.07,15);
  const child=guest(-6.60,.077,7.62,.43,2.77,15);
  const corsage=group(parent.body,.177,.46,.20);
  const blossoms=clayParts(corsage);
  hairFlower(blossoms,corsage,0xf1bb9c);
  blossoms.finish();
  const childBow=group(child.body,-.18,.47,.205);
  const bow=clayParts(childBow);
  for(const side of [-1,1])bow.put(childBow,sphere,0xd3939c,[side*.044,0,0],[.054,.031,.025],[0,0,side*.33]);
  bow.put(childBow,sphere,0xefb48c,[0,0,.012],[.025,.027,.021]);
  bow.finish();

  const reader=guest(-6.69,.108,.09,.61,-.84,18);
  const diner=guest(-7.28,.108,.91,.43,2.42,18);
  const snack=group(diner.body,0,.218,.272);
  const snackParts=clayParts(snack);
  snackParts.put(snack,sphere,plumColors[1],[0,0,0],[.065,.069,.061]);
  snackParts.branch(snack,[0,.058,0],[.009,.088,0],.007,wood);
  snackParts.finish();

  const runners=[guest(-4.8,.08,8.19,.43,0,12),guest(-4.2,.08,8.14,.37,0,12)];
  const toy=group(root,-4.52,.14,8.12);
  const toyParts=clayParts(toy);
  toyParts.put(toy,sphere,0xe4b179,[0,0,0],[.103,.103,.103]);
  toyParts.put(toy,circle,0x9faabd,[0,0,0],[.102,.102,.05],[0,.57,.22]);
  toyParts.finish();
  parts.finish();
  lighting.shadeTree(root);

  return function updateRearGarden(seconds) {
    for (const { light, visit } of guestLights) {
      light.value = Math.max(visit.z * .80, lighting.finale.value);
    }
    // The ball rolls between the children inside a short loop under the crown.
    const phase=seconds*.78;
    for(let i=0;i<runners.length;i++){
      const p=phase+i*Math.PI*.90, runner=runners[i];
      runner.actor.position.set(-4.57+Math.cos(p)*.65,.080+.025*Math.sin(p*6)**2,8.16+Math.sin(p)*.32);
      runner.actor.rotation.y=Math.atan2(-.65*Math.sin(p),.32*Math.cos(p));
      runner.body.rotation.z=.055*Math.sin(p*6);
      if(runner.feet)stepHedgehog(runner.feet,p*6,.78);
    }
    toy.position.set(-4.57+Math.cos(phase+.6)*.65,.17+.078*Math.sin(phase*3)**2,8.16+Math.sin(phase+.6)*.32);
    toy.rotation.z=phase*3.2;
    const poseBeat=.5+.5*Math.cos(seconds*.81);
    cameraRig.position.y=.269+.106*poseBeat;
    cameraRig.position.z=.285+.023*poseBeat;
    cameraRig.rotation.x=-.13+.13*poseBeat;
    child.body.rotation.z=-.08+.085*Math.cos(seconds*1.6);
    parent.body.rotation.z=.052+.02*Math.sin(seconds*1.2);
    photographer.body.rotation.x=.034*poseBeat;
    reader.body.rotation.y=.12*Math.sin(seconds*.61);
    diner.body.rotation.x=.07+.07*Math.sin(seconds*1.45);
    snack.position.y=.221+.046*(.5+.5*Math.sin(seconds*1.45));
  };
}
