import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// This GLB has no bones. Small morph targets move only the existing front paw vertices.
export function prepareHedgehogSteps(model) {
  const { smoothstep } = THREE.MathUtils;
  let feet;
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry;
    const positions = geometry.attributes.position;
    const offsets = Array.from({ length: 4 }, () => new Float32Array(positions.count * 3));
    for (let vertex = 0; vertex < positions.count; vertex += 1) {
      const x = positions.getX(vertex);
      const y = positions.getY(vertex);
      const z = positions.getZ(vertex);
      const influence = (1 - smoothstep(y, 0.025, 0.17))
        * smoothstep(z, -0.075, 0.075) * smoothstep(Math.abs(x), 0.022, 0.10);
      const side = x < 0 ? 0 : 2;
      offsets[side][vertex * 3 + 2] = influence * 0.092;
      offsets[side + 1][vertex * 3 + 1] = influence * 0.081;
    }
    geometry.morphTargetsRelative = true;
    geometry.morphAttributes.position = offsets.map((offset) => new THREE.BufferAttribute(offset, 3));
    mesh.updateMorphTargets();
    feet = mesh;
  });
  return feet;
}

export function stepHedgehog(feet, phase, amount) {
  const stride = Math.cos(phase) * amount;
  const lift = Math.sin(phase) * amount;
  feet.morphTargetInfluences[0] = stride;
  feet.morphTargetInfluences[1] = Math.max(0, lift);
  feet.morphTargetInfluences[2] = -stride;
  feet.morphTargetInfluences[3] = Math.max(0, -lift);
}

export function createOpeningRoom(loader) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x49405d);
  scene.add(new THREE.HemisphereLight(0xc9cded, 0x796274, 0.62));

  const windowLight = new THREE.PointLight(0xffbf83, 2.4, 4.5, 2);
  windowLight.position.set(-1.08, 1.44, 0.57);
  scene.add(windowLight);
  const eveningLight = new THREE.PointLight(0xb0b8ed, 1.9, 5.5, 2);
  eveningLight.position.set(0.81, 1.33, -0.58);
  scene.add(eveningLight);
  const readingLight = new THREE.PointLight(0xffd7ae, 0.64, 2.4, 2);
  readingLight.position.set(-0.37, 0.74, 0.28);
  scene.add(readingLight);

  const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.91 });
  function piece(geometry, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function slab(size, radius, material, x, y, z, parent) {
    return piece(new RoundedBoxGeometry(...size, 2, radius), material, x, y, z, parent);
  }
  const roomReady = loader.loadAsync('./assets/opening-interior.glb').then(({ scene: interior }) => {
    const oldProps = new Set(['OpenSketchbook', 'StartingCushion', 'WarmWindowLight']);
    interior.traverse((object) => {
      const name = object.name.replace(/[^a-z]/gi, '');
      if (oldProps.has(name)) {
        object.visible = false;
        if (object.isLight) object.intensity = 0;
      }
      if (name === 'GlowingWindow' && object.material?.emissive) object.material.emissiveIntensity = 0.66;
    });
    scene.add(interior);
  });

  const doorwayWall = matte(0x746877);
  const doorwayTrim = matte(0x504656);
  slab([0.24, 2.70, 1.60], 0.056, doorwayWall, 0.75, 1.35, -2.17);
  slab([0.060, 0.18, 1.60], 0.021, doorwayTrim, 0.61, 0.12, -2.17);

  const floorEdge = matte(0x776469);
  slab([3.23, 0.065, 1.62], 0.028, floorEdge, -1.03, 0.028, -2.07);

  const cornerRug = matte(0x625460);
  const rugEdge = matte(0x81717a);
  slab([2.26, 0.020, 1.40], 0.009, rugEdge, -0.98, 0.075, 0.13);
  slab([2.18, 0.023, 1.32], 0.010, cornerRug, -0.98, 0.080, 0.13);
  const cushion = new THREE.Group();
  cushion.position.set(-1.43, 0.094, 0.03);
  scene.add(cushion);
  slab([0.91, 0.15, 0.78], 0.072, matte(0x728ba6), 0, 0.073, 0, cushion);
  slab([0.924, 0.021, 0.792], 0.010, matte(0x566c86), 0, 0.056, 0, cushion);

  const colors = [0xb97958, 0x8e7864, 0x677d91, 0xa4717a].map(matte);
  const brass = matte(0xb6a085);
  const bristles = matte(0x826251);
  const graphite = matte(0x45404c);
  const bareWood = matte(0xdac1a0);
  for (const [i, x, z, angle] of [[0, 0.30, 0.32, -0.92], [1, 0.33, 0.40, -0.67],
    [2, 0.34, 0.51, -0.71], [3, 0.40, 0.60, -0.48]]) {
    const tool = new THREE.Group();
    tool.position.set(x, 0.084, z);
    tool.rotation.set(Math.PI / 2, 0, angle);
    scene.add(tool);
    piece(new THREE.CylinderGeometry(0.015, 0.013, 0.32, 8), colors[i], 0, 0, 0, tool);
    if (i <= 1) {
      piece(new THREE.CylinderGeometry(0.018, 0.016, 0.060, 10), brass, 0, 0.185, 0, tool);
      piece(new THREE.SphereGeometry(1, 10, 8), bristles, 0, 0.241, 0, tool).scale.set(0.017, 0.049, 0.016);
    } else {
      piece(new THREE.ConeGeometry(0.015, 0.062, 8), bareWood, 0, 0.187, 0, tool);
      piece(new THREE.ConeGeometry(0.006, 0.017, 8), graphite, 0, 0.219, 0, tool);
    }
  }

  const seated = new THREE.Group();
  seated.position.set(-1.43, 0.232, 0.03);
  const pose = new THREE.Group();
  seated.add(pose);
  scene.add(seated);
  const floorHeight = 0.071;
  const seat = new THREE.Vector3(-1.43, 0.232, 0.03);
  const cushionEdge = new THREE.Vector3(-1.20, floorHeight, -0.35);
  const threshold = new THREE.Vector3(0.68, floorHeight, -0.08);

  // The GLB is a single mesh. Keep its paws intact while animating the body.
  function updatePose(lean, glance, rising, approach, time) {
    seated.position.copy(seat).lerp(cushionEdge, rising).lerp(threshold, approach);
    seated.position.x += 0.045 * lean * (1 - rising);
    const step = Math.sin(approach * Math.PI * 6);
    const moving = Math.sin(approach * Math.PI);
    seated.position.y += Math.abs(step) * moving * 0.028;
    seated.rotation.y = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.37, 1.72, glance), Math.PI / 2, rising
    );
    pose.rotation.x = (1 - rising) * (0.21 + 0.11 * lean - 0.27 * glance);
    pose.rotation.z = step * 0.047 * moving;
    pose.scale.y = 0.94 + 0.06 * rising + (1 - rising) * 0.006 * Math.sin(time * 2.4);
  }

  return { scene, roomReady, seated, pose, updatePose };
}
