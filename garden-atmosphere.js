import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const clay = (color, roughness = 0.86) => new THREE.MeshStandardMaterial({ color, roughness });
const ball = new THREE.SphereGeometry(1, 14, 10);

function piece(group, geometry, material, position, scale) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  group.add(mesh);
  return mesh;
}

function box(group, material, size, position, radius = 0.025) {
  return piece(group, new RoundedBoxGeometry(...size, 2, radius), material, position);
}

function pose(group, parent, x, y, z, turn = 0, scale = 1) {
  group.position.set(x, y, z);
  group.rotation.y = turn;
  group.scale.setScalar(scale);
  parent.add(group);
  return group;
}

function addTwilight(scene) {
  const brightness = { value: 0 };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      brightness,
      peach: { value: new THREE.Color(0xeeb795) },
      rose: { value: new THREE.Color(0xad7898) },
      indigo: { value: new THREE.Color(0x454367) },
      hillsFar: { value: new THREE.Color(0x9b7793) },
      hillsMid: { value: new THREE.Color(0x77607e) },
      hillsNear: { value: new THREE.Color(0x534761) },
    },
    vertexShader: `
      varying vec3 skyDirection;
      void main() {
        // An infinitely distant backdrop uses the camera rotation only.
        skyDirection = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = clip.xyww;
      }
    `,
    fragmentShader: `
      varying vec3 skyDirection;
      uniform vec3 peach, rose, indigo, hillsFar, hillsMid, hillsNear;
      uniform float brightness;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        vec3 d = normalize(skyDirection);
        float h = d.y;
        float az = atan(d.z, d.x);
        vec3 color = mix(peach, rose, smoothstep(0.015, 0.32, h));
        color = mix(color, indigo, smoothstep(0.18, 0.76, h));
        float sunset = pow(max(0.0, dot(normalize(vec3(d.x, 0.0, d.z)),
                                        normalize(vec3(-0.7, 0.0, -0.65)))), 3.0);
        color += vec3(0.13, 0.052, 0.018) * sunset * (1.0 - smoothstep(0.04, 0.34, h));

        vec2 cloudUV = vec2(cos(az), sin(az)) * 4.6 + vec2(0.0, h * 22.0);
        float cloudShape = noise(cloudUV) * 0.74 + noise(cloudUV * 2.4 + 7.0) * 0.26;
        float cloudBand = smoothstep(0.09, 0.18, h) * (1.0 - smoothstep(0.25, 0.41, h));
        color = mix(color, mix(rose, peach, smoothstep(0.42, 0.86, cloudShape)),
                    0.66 * smoothstep(0.58, 0.82, cloudShape) * cloudBand);

        vec2 stars = vec2(az * 29.0, h * 33.0);
        vec2 cell = floor(stars);
        float chance = hash(cell);
        vec2 center = vec2(0.26 + hash(cell + 9.0) * 0.48, 0.26 + hash(cell + 31.0) * 0.48);
        float glint = 1.0 - smoothstep(0.024, 0.078, length(fract(stars) - center));
        color += vec3(0.83, 0.70, 0.60) * glint * step(0.87, chance)
                 * smoothstep(0.074, 0.24, h) * 0.75;

        float ridge1 = 0.113 + 0.033 * sin(3.0 * az + 0.6) + 0.020 * sin(7.0 * az);
        float ridge2 = 0.066 + 0.028 * sin(4.0 * az - 1.2) + 0.013 * sin(9.0 * az);
        float ridge3 = 0.026 + 0.022 * sin(5.0 * az + 1.7) + 0.014 * sin(8.0 * az);
        color = mix(color, hillsFar, 1.0 - smoothstep(ridge1 - 0.003, ridge1, h));
        color = mix(color, hillsMid, 1.0 - smoothstep(ridge2 - 0.003, ridge2, h));
        float forestCell = az * 48.0;
        float treeId = floor(forestCell);
        float treeSeed = hash(vec2(treeId, 42.0));
        float treeShape = max(0.0, 1.0 - abs(fract(forestCell) - 0.5) / (0.19 + treeSeed * 0.15));
        ridge3 += (0.005 + 0.017 * treeSeed) * treeShape * step(0.22, treeSeed);
        color = mix(color, hillsNear, 1.0 - smoothstep(ridge3 - 0.0022, ridge3, h));
        float slate = dot(color, vec3(0.21, 0.72, 0.07));
        vec3 muted = mix(color, slate * vec3(0.83, 0.87, 1.15), 0.52) * 0.59;
        gl_FragColor = vec4(mix(muted, color, 0.18 + 0.82 * brightness), 1.0);
        #include <colorspace_fragment>
      }
    `,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  return brightness;
}

function balloonSilk(pattern, colors) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const [base, contrast, trim] = colors;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 256);
  // Eight repeatable fabric panels. Motifs crossing the UV seam continue on the other side.
  for (let i = -1; i <= 8; i++) {
    const x = i * 64;
    ctx.fillStyle = contrast;
    ctx.beginPath();
    switch (pattern) {
      case 'stripes':
        if (i % 2 === 0) ctx.fillRect(x, 0, 64, 256);
        ctx.fillStyle = trim;
        ctx.fillRect(x, 0, 4, 256);
        break;
      case 'dots':
        for (const [dx, y, r] of [[16, 68, 13], [47, 133, 15], [17, 197, 12]]) {
          ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case 'stars':
        for (let j = 0; j < 10; j++) {
          const r = j % 2 ? 11 : 27, a = j * Math.PI / 5 - Math.PI / 2;
          const px = x + 32 + Math.cos(a) * r, py = 125 + Math.sin(a) * r;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = trim; ctx.fillRect(x + 28, 58, 7, 12);
        break;
      case 'diamonds':
        for (const y of [35, 119, 203]) {
          ctx.beginPath(); ctx.moveTo(x + 32, y - 38); ctx.lineTo(x + 63, y);
          ctx.lineTo(x + 32, y + 38); ctx.lineTo(x + 1, y); ctx.closePath(); ctx.fill();
        }
        break;
      case 'chevrons':
        for (const y of [66, 150]) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 32, y + 24);
          ctx.lineTo(x + 64, y); ctx.lineTo(x + 64, y + 29);
          ctx.lineTo(x + 32, y + 53); ctx.lineTo(x, y + 29); ctx.fill();
        }
        break;
      case 'swags':
        ctx.moveTo(x, 0); ctx.lineTo(x + 64, 0); ctx.lineTo(x + 64, 104);
        ctx.quadraticCurveTo(x + 32, 174, x, 104); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x, 115); ctx.quadraticCurveTo(x + 32, 185, x + 64, 115);
        ctx.strokeStyle = trim; ctx.lineWidth = 6; ctx.stroke();
        break;
      case 'rings':
        ctx.fillRect(x, 62, 64, 32); ctx.fillRect(x, 154, 64, 36);
        ctx.fillStyle = trim; ctx.fillRect(x, 110, 64, 9);
        break;
      case 'flowers':
        for (let j = 0; j < 5; j++) {
          const a = j * Math.PI * 2 / 5;
          ctx.beginPath(); ctx.ellipse(x + 32 + 13*Math.cos(a), 124 + 15*Math.sin(a), 13, 9, a, 0, Math.PI*2); ctx.fill();
        }
        ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(x + 32, 124, 8, 0, Math.PI*2); ctx.fill();
        break;
    }
    const seam = ctx.createLinearGradient(x, 0, x + 64, 0);
    seam.addColorStop(0, 'rgba(54,39,55,.19)');
    seam.addColorStop(.26, 'rgba(255,249,218,.07)');
    seam.addColorStop(1, 'rgba(54,39,55,.09)');
    ctx.fillStyle = seam; ctx.fillRect(x, 0, 64, 256);
  }
  ctx.fillStyle = trim;
  ctx.fillRect(0, 23, 512, 5);
  ctx.fillRect(0, 223, 512, 7);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function addBalloons(scene) {
  const profile = [[.19,-1.15],[.24,-.99],[.42,-.74],[.69,-.44],[.90,-.11],
    [1,.23],[.98,.51],[.86,.78],[.64,1.01],[.34,1.14],[0,1.18]];
  const canopy = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 48);
  const ropes = new THREE.BufferGeometry().setFromPoints([-.14,.14].flatMap(x => [-.14,.14].flatMap(z =>
    [new THREE.Vector3(x,-1.12,z), new THREE.Vector3(x*1.18,-1.49,z*1.18)])));
  const ropeMat = new THREE.LineBasicMaterial({color:0xedcc92});
  const basket = new RoundedBoxGeometry(.43,.29,.42,2,.045);
  const wicker = clay(0xb67b4f);
  const lip = new RoundedBoxGeometry(.46,.065,.45,2,.021);
  const binding = clay(0xf0bd7d);
  // The fleet hangs beyond the garden. Keep the centre above the turrets clear.
  const fleet = [
    [-9,10,-27,1.35,'stripes',['#da625b','#fff0bc','#f3c366']],
    [4,11,-24,1.04,'stars',['#426fa9','#fee49c','#fff2d3']],
    [12,8,-15,.76,'rings',['#51af9b','#f9d77d','#fff4d0']],
    [18,12,-9,1.10,'diamonds',['#edb459','#ba685f','#fff0bf']],
    [25,9,0,.68,'chevrons',['#a597d4','#ede0ff','#f6cf7c']],
    [22,10.7,11,1.23,'swags',['#71afc3','#e78691','#ffe5af']],
    [11,9,17,1.52,'flowers',['#e88969','#fff0b3','#845b46']],
    [9,16,25,.89,'dots',['#65baa8','#ffddc7','#f4b354']],
  ];
  return fleet.map(([x,y,z,size,pattern,colors], i) => {
    const balloon = pose(new THREE.Group(), scene, x, y, z, i*.66, size);
    balloon.name = 'Balloon ' + pattern;
    const map = balloonSilk(pattern, colors);
    const silk = new THREE.MeshStandardMaterial({
      map, emissiveMap:map, emissive:0xffffff, emissiveIntensity:.22, roughness:.96, fog:false,
    });
    piece(balloon, canopy, silk, [0,0,0]);
    balloon.add(new THREE.LineSegments(ropes, ropeMat));
    piece(balloon, basket, wicker, [0,-1.58,0]);
    piece(balloon, lip, binding, [0,-1.46,0]);
    return {balloon, x, y, z, phase:i*1.9};
  });
}

function addLadybug(parent, x, z, turn, size) {
  const bug = pose(new THREE.Group(), parent, x, 0.17, z, turn, size);
  const red = clay(0xbd574b, 0.58);
  const black = clay(0x3c303a);
  const cream = clay(0xf3d6be);
  piece(bug, ball, black, [0, 0.028, 0], [0.118, 0.041, 0.153]);
  piece(bug, ball, red, [0, 0.063, -0.012], [0.114, 0.085, 0.141]);
  piece(bug, ball, black, [0, 0.048, 0.116], [0.073, 0.049, 0.066]);
  for (const sign of [-1, 1]) {
    piece(bug, ball, cream, [sign * 0.025, 0.077, 0.158], [0.014, 0.015, 0.009]);
    for (const [dx, y, dz] of [[0.050, 0.132, 0.044], [0.078, 0.119, -0.023], [0.041, 0.121, -0.093]]) {
      piece(bug, ball, black, [sign * dx, y, dz], [0.017, 0.008, 0.019]).rotation.z = -sign * 0.35;
    }
  }
  piece(bug, ball, black, [0, 0.146, -0.006], [0.016, 0.008, 0.019]);
}

function addSnail(parent, x, z, turn, size) {
  const snail = pose(new THREE.Group(), parent, x, 0.06, z, turn, size);
  const body = clay(0xa5a884);
  const shell = clay(0xc38c84);
  const ridge = clay(0xe5b39f);
  const eye = clay(0x53434d);
  piece(snail, ball, body, [0.045, 0.052, 0], [0.22, 0.053, 0.089]);
  piece(snail, ball, body, [0.205, 0.102, 0], [0.090, 0.075, 0.069]);
  piece(snail, ball, shell, [-0.053, 0.145, 0], [0.159, 0.143, 0.102]);
  const spiral = [];
  for (let step = 0; step <= 30; step += 1) {
    const t = step / 30;
    const radius = 0.008 + 0.116 * t;
    const angle = t * Math.PI * 3.6 + 0.5;
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;
    const bulge = Math.sqrt(Math.max(0, 1 - (dx / 0.159) ** 2 - (dy / 0.143) ** 2));
    spiral.push(new THREE.Vector3(-0.053 + dx, 0.145 + dy, 0.105 * bulge));
  }
  piece(snail, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 36, 0.011, 6, false), ridge, [0, 0, 0]);
  for (const side of [-1, 1]) {
    const antenna = piece(snail, new THREE.CylinderGeometry(0.009, 0.014, 0.11, 6), body, [0.226, 0.187, side * 0.043]);
    antenna.rotation.x = side * 0.26;
    antenna.rotation.z = -0.16;
    piece(snail, ball, eye, [0.234, 0.247, side * 0.057], [0.018, 0.018, 0.018]);
  }
}

function addFruit(parent) {
  const leafy = [0x547259, 0x77936c, 0x8da17c].map((color) => clay(color));
  const berries = [0xad627d, 0x59658a, 0xca7887].map((color) => clay(color, 0.58));
  const apple = clay(0xb66c5e, 0.67);
  const golden = clay(0xd7a474, 0.65);
  const bark = clay(0x785854);
  const basket = clay(0xaa7957);
  const basketRim = new THREE.TorusGeometry(0.28, 0.038, 7, 22);

  for (const [x, z, size] of [[1.66, 6.82, 1.05], [-0.35, 10.4, 0.87], [-8.65, 4.63, 0.90], [-8.56, 2.45, 0.90]]) {
    const bush = pose(new THREE.Group(), parent, x, 0.04, z, x * 0.6, size);
    for (let i = 0; i < 8; i += 1) {
      const angle = i * 2.4;
      const radius = i < 5 ? 0.22 : 0.12;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      const py = i < 5 ? 0.16 : 0.28;
      piece(bush, ball, leafy[i % 3], [px, py, pz], [0.20, 0.14, 0.15]);
      piece(bush, ball, berries[i % 3], [px * 1.46, py + 0.075, pz * 1.42], [0.057, 0.057, 0.055]);
    }
  }
  const crate = pose(new THREE.Group(), parent, -5.9, 0.044, 10.35, 0.42, 1.02);
  piece(crate, new THREE.CylinderGeometry(0.27, 0.20, 0.20, 22), basket, [0, 0.10, 0]);
  piece(crate, basketRim, bark, [0, 0.20, 0]).rotation.x = Math.PI / 2;
  for (const [index, [x, z]] of [[-.13, .08], [.11, .11], [-.03, -.12], [.13, -.09], [-.16, -.10]].entries()) {
    const y = index === 2 ? 0.29 : 0.24;
    piece(crate, ball, index % 2 ? golden : apple, [x, y, z], [0.102, 0.097, 0.101]);
    piece(crate, new THREE.CylinderGeometry(0.012, 0.015, 0.046, 6), bark, [x, y + 0.104, z]);
    piece(crate, ball, leafy[1], [x + 0.037, y + 0.106, z], [0.043, 0.009, 0.022]).rotation.z = 0.38;
  }
}

function addWheel(parent) {
  const plum = clay(0x9e777f);
  const edge = clay(0xbf9795);
  const wood = clay(0xa97d63);
  const gold = clay(0xd6ac80, 0.58);
  const stand = pose(new THREE.Group(), parent, -6.62, 0.05, 2.85, -1.28, 0.90);
  piece(stand, ball, clay(0x928881), [0.045, 0.003, 0], [0.79, 0.088, 0.59]);
  for (const side of [-1, 1]) {
    piece(stand, ball, clay(0xb8a89e), [side * 0.58, 0.065, 0.11], [0.17, 0.061, 0.13]);
  }
  box(stand, wood, [1.12, 0.10, 0.66], [0, 0.05, 0], 0.042);
  for (const sign of [-1, 1]) {
    box(stand, plum, [0.18, 0.57, 0.15], [sign * 0.32, 0.33, -0.19]).rotation.z = -sign * 0.27;
  }
  const wheel = new THREE.Group();
  wheel.position.y = 0.59;
  stand.add(wheel);
  const rim = new THREE.TorusGeometry(0.43, 0.038, 8, 36);
  piece(wheel, rim, edge, [0, 0, 0.183]);
  piece(wheel, rim, plum, [0, 0, -0.183]);
  for (let index = 0; index < 22; index += 1) {
    const angle = index * Math.PI * 2 / 22;
    const slat = box(wheel, wood, [0.088, 0.036, 0.35],
      [Math.cos(angle) * 0.412, Math.sin(angle) * 0.412, 0], 0.010);
    slat.rotation.z = angle + Math.PI / 2;
  }
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    const spoke = box(wheel, edge, [0.39, 0.032, 0.036],
      [Math.cos(angle) * 0.19, Math.sin(angle) * 0.19, -0.184], 0.010);
    spoke.rotation.z = angle;
  }
  piece(wheel, ball, gold, [0, 0, -0.193], [0.068, 0.068, 0.057]);
  return wheel;
}

function streamStrip(curve, extraWidth, y) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const samples = 52;
  for (let step = 0; step <= samples; step += 1) {
    const t = step / samples;
    const { x, z } = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const width = (0.18 + 0.045 * Math.sin(Math.PI * 3 * t) + extraWidth) *
      (0.30 + 0.70 * Math.sin(Math.PI * t) ** 0.36);
    positions.push(x - tangent.z * width, y, z + tangent.x * width,
      x + tangent.z * width, y, z - tangent.x * width);
    uvs.push(0, t, 1, t);
    if (step < samples) {
      const index = step * 2;
      indices.push(index, index + 1, index + 2, index + 1, index + 3, index + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addStream(parent, lighting) {
  const river = new THREE.CatmullRomCurve3([[3.88, 2.95], [4.10, 4.1], [4.00, 5.05],
    [4.19, 6.15], [4.04, 7.38], [4.02, 8.58]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const bank = clay(0x828877);
  bank.side = THREE.DoubleSide;
  piece(parent, streamStrip(river, 0.115, 0.049), bank, [0, 0, 0]);
  const water = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      time: { value: 0 },
      deep: { value: new THREE.Color(0x688d94) },
      shallow: { value: new THREE.Color(0xa0bfbd) },
      reflection: { value: new THREE.Color(0xe7c8ab) },
    },
    vertexShader: `
      varying vec2 riverUV;
      void main() {
        riverUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 riverUV;
      uniform float time;
      uniform vec3 deep, shallow, reflection;
      void main() {
        float wave = sin(riverUV.y * 110.0 - time * 1.65 + sin(riverUV.x * 9.0 + riverUV.y * 21.0) * 1.1);
        float streak = smoothstep(0.83, 0.998, wave) * smoothstep(0.08, 0.35, riverUV.x)
                     * (1.0 - smoothstep(0.65, 0.94, riverUV.x));
        vec3 color = mix(deep, shallow, abs(riverUV.x * 2.0 - 1.0) * 0.58 + 0.10 * wave);
        color = mix(color, reflection, streak * 0.38);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  lighting?.shadeWater(water);
  piece(parent, streamStrip(river, 0, 0.055), water, [0, 0, 0]);

  const stones = [0x9a958b, 0xb1a098, 0x767e78].map((color) => clay(color, 0.98));
  for (let index = 0; index < 22; index += 1) {
    const t = 0.06 + index * 0.88 / 22;
    const v = river.getPointAt(t);
    if (Math.abs(v.z - 5.05) < 0.42) continue;
    const side = index % 2 ? -1 : 1;
    piece(parent, ball, stones[index % 3], [v.x + side * (0.25 + 0.035 * Math.sin(index)), 0.063, v.z],
      [0.075, 0.044, 0.096]).rotation.y = index * 1.6;
  }
  const bridge = pose(new THREE.Group(), parent, 4.00, 0.055, 5.05);
  for (const side of [-1, 1]) {
    for (let row = 0; row < 2; row += 1) {
      for (let plank = 0; plank < 3; plank += 1) {
        box(bridge, stones[(row + plank) % 3], [0.18 - row * 0.03, 0.050, 0.18],
          [side * (0.49 + row * 0.02), 0.037 + row * 0.048, (plank - 1) * 0.19], 0.016);
      }
    }
  }
  const planks = [0xb58266, 0xa97861, 0xbe8c6d].map((color) => clay(color));
  const handrail = clay(0x81605e);
  const arch = (x) => 0.055 + 0.15 * (1 - (x / 0.52) ** 2);
  for (let index = 0; index < 9; index += 1) {
    const x = (index - 4) * 0.115;
    const board = box(bridge, planks[index % 3], [0.111, 0.043, 0.57], [x, arch(x), 0], 0.013);
    board.rotation.z = Math.atan(-0.30 * x / (0.52 ** 2));
  }
  for (const z of [-0.267, 0.267]) {
    for (const x of [-0.44, 0, 0.44]) {
      box(bridge, handrail, [0.047, 0.18, 0.047], [x, arch(x) + 0.085, z], 0.009);
    }
    const guide = [-0.46, -0.23, 0, 0.23, 0.46].map((x) => new THREE.Vector3(x, arch(x) + 0.17, z));
    piece(bridge, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(guide), 18, 0.021, 6), handrail, [0, 0, 0]);
  }
  return water.uniforms.time;
}

function addPathEdging(parent, walk) {
  const geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.22);
  const material = clay(0xffffff, 0.98);
  const colors = [0xb9a990, 0x9e9384, 0xc1a88b, 0x928b82].map((color) => new THREE.Color(color));
  const stones = new THREE.InstancedMesh(geometry, material, 154);
  const matrix = new THREE.Object3D();
  for (let index = 0; index < stones.count; index += 1) {
    const step = Math.floor(index / 2);
    const t = 0.035 + step * 0.94 / 76;
    const side = index % 2 ? 1 : -1;
    const point = walk.getPointAt(t);
    const tangent = walk.getTangentAt(t);
    const distance = side * (0.73 + 0.045 * Math.sin(step * 2.31 + side));
    matrix.position.set(point.x - tangent.z * distance, 0.085, point.z + tangent.x * distance);
    matrix.rotation.set(0, -Math.atan2(tangent.z, tangent.x) + 0.32 * Math.sin(step * 7.8), 0);
    matrix.scale.set(0.235 + 0.07 * Math.sin(step * 1.09), 0.041, 0.132 + 0.026 * Math.cos(step * 3.9));
    matrix.updateMatrix();
    stones.setMatrixAt(index, matrix.matrix);
    stones.setColorAt(index, colors[(step + index % 3) % colors.length]);
  }
  parent.add(stones);
}

function addFlowerBeds(parent) {
  const beds = [
    // 前庭用梅粉，背墙用薰衣草色，跑轮旁用浅麦色。
    [1.68, 5.01, 0.62, 0.48, 0], [1.70, 7.95, 0.6, 0.44, 0],
    [3.32, 10.14, 0.60, 0.42, 1], [1.67, 10.62, 0.69, 0.34, 1],
    [-1.78, 10.42, 0.84, 0.36, 1], [-3.45, 10.48, 0.60, 0.38, 1],
    [-4.65, 8.65, 0.72, 0.42, 1], [-6.78, 10.44, 0.72, 0.36, 1],
    [-8.75, 7.80, 0.45, 0.73, 2], [-8.79, 5.85, 0.42, 0.66, 2],
    [-6.82, 4.85, 0.42, 0.64, 2], [-8.87, 1.13, 0.54, 0.68, 0],
  ];
  const earth = clay(0x68584e, 1);
  const moss = clay(0x697c58, 1);
  const twig = clay(0x607b5a, 0.97);
  const leafGreen = [0x5d7857, 0x718961, 0x819569].map((color) => clay(color));
  const petals = [0xc88aa1, 0x9f9ac8, 0xe1be8a].map((color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.84, emissive: color, emissiveIntensity: 0.045 }));
  const centers = clay(0xf1c883, 0.84);
  const leafGeometry = new THREE.SphereGeometry(1, 8, 6);
  const stemGeometry = new THREE.CylinderGeometry(0.013, 0.019, 1, 6);
  const matrix = new THREE.Object3D();
  const instanced = new Map();

  function plantPart(geometry, material, position, size, angles = [0, 0, 0]) {
    let layer = instanced.get(material);
    if (!layer) {
      layer = { geometry, transforms: [] };
      instanced.set(material, layer);
    }
    matrix.position.set(...position);
    matrix.scale.set(...size);
    matrix.rotation.set(...angles);
    matrix.updateMatrix();
    layer.transforms.push(matrix.matrix.clone());
  }

  for (const [bedIndex, [x, z, rx, rz, palette]] of beds.entries()) {
    piece(parent, ball, earth, [x, 0.039, z], [rx * 1.05, 0.063, rz * 1.04]);
    piece(parent, ball, moss, [x, 0.076, z], [rx * 0.91, 0.053, rz * 0.9]);
    for (let plant = 0; plant < 13; plant += 1) {
      const a = plant * 2.39996 + bedIndex * 0.73;
      const r = Math.sqrt((plant + 0.3) / 13);
      const px = x + Math.cos(a) * rx * r * 0.94;
      const pz = z + Math.sin(a) * rz * r * 0.89;
      const variation = 0.5 + 0.5 * Math.sin(plant * 51.93 + bedIndex * 17.3);
      const stemHeight = 0.09 + variation * 0.17;
      const ground = 0.093 + (1 - r) * 0.035;
      plantPart(stemGeometry, twig, [px, ground + stemHeight * 0.5, pz], [1, stemHeight, 1]);
      for (const side of [-1, 1]) {
        const angle = a + side * 0.65;
        plantPart(leafGeometry, leafGreen[(bedIndex + plant) % 3],
          [px + Math.cos(angle) * 0.053, ground + stemHeight * 0.43, pz + Math.sin(angle) * 0.053],
          [0.083, 0.017, 0.036], [0.15 * side, -angle, side * 0.36]);
      }
      const flowerY = ground + stemHeight;
      if (palette === 1 && plant % 3 !== 0) {
        for (let i = 0; i < 4; i += 1) {
          const spin = a + i * 2.35;
          const volume = 0.036 - i * 0.003;
          plantPart(leafGeometry, petals[palette],
            [px + Math.cos(spin) * 0.024, flowerY + i * 0.041, pz + Math.sin(spin) * 0.024],
            [volume * 0.94, volume * 0.86, volume]);
        }
      } else {
        for (let i = 0; i < 5; i += 1) {
          const spin = a + i * Math.PI * 0.4;
          plantPart(leafGeometry, petals[palette],
            [px + Math.cos(spin) * 0.054, flowerY, pz + Math.sin(spin) * 0.054],
            [0.051, 0.016, 0.031], [0, -spin, 0.17]);
        }
        plantPart(leafGeometry, centers, [px, flowerY + 0.01, pz], [0.032, 0.018, 0.030]);
      }
    }
  }
  for (const [material, { geometry, transforms }] of instanced) {
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((transform, index) => mesh.setMatrixAt(index, transform));
    parent.add(mesh);
  }
}

function addReeds(parent, x, z, turn) {
  const clump = pose(new THREE.Group(), parent, x, 0.064, z, turn);
  const green = clay(0x708365);
  const pale = clay(0xad9d76);
  for (let leaf = 0; leaf < 5; leaf += 1) {
    const lean = (leaf - 2) * 0.22;
    const blade = piece(clump, ball, green, [(leaf - 2) * 0.039, 0.12, 0], [0.019, 0.17 + (leaf % 3) * 0.031, 0.014]);
    blade.rotation.z = lean;
  }
  for (const side of [-1, 1]) {
    piece(clump, new THREE.CylinderGeometry(0.010, 0.013, 0.33, 6), green, [side * 0.09, 0.165, 0.032]);
    piece(clump, ball, pale, [side * 0.09, 0.348, 0.032], [0.03, 0.061, 0.028]).rotation.z = side * 0.15;
  }
}

export function createGardenAtmosphere(scene, gardenWalk, lighting) {
  const skyBrightness = addTwilight(scene);
  const balloons = addBalloons(scene);
  const props = new THREE.Group();
  props.name = 'Garden atmosphere props';
  scene.add(props);
  addPathEdging(props, gardenWalk);
  addFlowerBeds(props);
  for (const [x, z, turn] of [[3.83,3.16,0.1], [4.36,4.44,0.2], [3.82,6.26,0.5], [4.29,7.63,0], [3.95,8.49,0.7]]) {
    addReeds(props, x, z, turn);
  }
  addLadybug(props, 1.63, 4.0, -0.73, 1.16);
  addLadybug(props, -3.9, 10.36, 0.45, 1.08);
  addLadybug(props, -6.61, 6.66, 1.8, 1.10);
  addSnail(props, 1.84, 7.45, Math.PI / 2, 1.24);
  addSnail(props, -8.66, 3.34, -Math.PI / 2, 1.17);
  addFruit(props);
  const wheel = addWheel(props);
  const riverTime = addStream(props, lighting);
  lighting?.shadeTree(props);

  return function updateAtmosphere(now, brightness = 0) {
    skyBrightness.value = brightness;
    const seconds = now * 0.001;
    riverTime.value = seconds;
    wheel.rotation.z = -seconds * 0.31;
    for (const { balloon, x, y, z, phase } of balloons) {
      balloon.position.set(x + 0.65 * Math.sin(seconds * 0.10 + phase),
        y + 0.24 * Math.sin(seconds * 0.24 + phase),
        z + 0.42 * Math.cos(seconds * 0.105 + phase));
      balloon.rotation.z = 0.055 * Math.sin(seconds * 0.27 + phase);
    }
  };
}
