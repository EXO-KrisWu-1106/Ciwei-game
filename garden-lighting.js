import * as THREE from 'three';

export function createGardenLighting(route, lamp) {
  const visits = { value: route.map(({ x, z }) => new THREE.Vector3(x, z, 0)) };
  const finale = { value: 0 };
  const lampGlow = { value: 0 };
  const lampPosition = { value: new THREE.Vector2(lamp.x, lamp.z) };
  const graded = new WeakSet();
  const shading = `
    varying vec3 gardenPoint;
    uniform vec3 gardenVisits[${route.length}];
    uniform vec2 gardenLampPosition;
    uniform float gardenLampGlow, gardenFinale;
    vec3 gardenGrade(vec3 lit, float tileLight) {
      float glow = gardenFinale;
      float warmth = 0.0;
      if (tileLight < 0.0) {
        for (int index = 1; index < ${route.length}; index++) {
          vec3 visit = gardenVisits[index];
          if (visit.z > 0.001) {
            vec2 start = gardenVisits[index - 1].xy;
            vec2 span = visit.xy - start;
            vec2 delta = gardenPoint.xz - start;
            float along = clamp(dot(delta, span) / max(dot(span, span), 0.001), 0.0, 1.0);
            float distanceToPath = length(delta - span * along);
            float falloff = 1.0 - smoothstep(0.47, 1.95, distanceToPath);
            glow = max(glow, visit.z * falloff);
            warmth = max(warmth, visit.z * exp(-1.6 * dot(gardenPoint.xz - visit.xy, gardenPoint.xz - visit.xy)));
          }
        }
        float lamplight = (1.0 - smoothstep(0.3, 2.75, distance(gardenLampPosition, gardenPoint.xz))) * gardenLampGlow;
        glow = max(glow, lamplight * 0.85);
        warmth = max(warmth, lamplight);
      } else {
        glow = tileLight;
        warmth = tileLight * 0.57;
      }
      float luminance = dot(lit, vec3(0.2126, 0.7152, 0.0722));
      vec3 dusk = mix(lit, luminance * vec3(0.85, 0.92, 1.15), 0.77) * 0.29
        + vec3(0.013, 0.015, 0.022);
      vec3 awakened = lit * vec3(1.13, 1.055, 0.965)
        + vec3(0.105, 0.056, 0.013) * warmth;
      return mix(dusk, awakened, glow);
    }
  `;
  const shaderUniforms = {
    gardenVisits: visits, gardenLampPosition: lampPosition, gardenLampGlow: lampGlow, gardenFinale: finale,
  };

  function shadeMaterial(material, tileLight) {
    if (graded.has(material)) return;
    graded.add(material);
    const previousCompile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => cacheKey + ':garden-light:' + (tileLight ? 'tile' : 'path');
    material.onBeforeCompile = function (shader, renderer) {
      previousCompile.call(this, shader, renderer);
      Object.assign(shader.uniforms, shaderUniforms);
      if (tileLight) shader.uniforms.gardenTileLight = tileLight;
      shader.vertexShader = 'varying vec3 gardenPoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
        vec4 gardenVertex = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          gardenVertex = instanceMatrix * gardenVertex;
        #endif
        gardenPoint = (modelMatrix * gardenVertex).xyz;
        #include <project_vertex>
      `);
      shader.fragmentShader = shading + (tileLight ? 'uniform float gardenTileLight;\n' : '')
        + shader.fragmentShader.replace('#include <tonemapping_fragment>',
          `gl_FragColor.rgb = gardenGrade(gl_FragColor.rgb, ${tileLight ? 'gardenTileLight' : '-1.0'});
          #include <tonemapping_fragment>`);
    };
  }

  function shadeTree(root, tileLight) {
    root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (!material.isShaderMaterial) {
          shadeMaterial(material, tileLight);
          if (!mesh.isInstancedMesh) mesh.receiveShadow = true;
        }
      }
    });
  }

  function shadeWater(material) {
    Object.assign(material.uniforms, shaderUniforms);
    material.vertexShader = 'varying vec3 gardenPoint;\n' + material.vertexShader.replace(
      'riverUV = uv;', 'riverUV = uv;\n gardenPoint = (modelMatrix * vec4(position, 1.0)).xyz;'
    );
    material.fragmentShader = shading + material.fragmentShader.replace(
      'gl_FragColor = vec4(color, 1.0);', 'gl_FragColor = vec4(gardenGrade(color, -1.0), 1.0);'
    );
  }

  return { visits, finale, lampGlow, shadeTree, shadeWater };
}

export function lightCastle(castle, gardenLighting) {
  // The imported GLB also contains trees, flower beds and the island base.
  const architecture = /^(03|04|05|06|07|15|16)/;
  const buildings = /^(03|04|05|06|16)/;
  const materials = new Map();
  for (const section of castle.children) {
    const porchAndPaths = section.name.startsWith('02');
    if (!architecture.test(section.name) && !porchAndPaths) {
      gardenLighting.shadeTree(section);
      continue;
    }
    section.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (porchAndPaths && !/^(plaster|band|trim)$/.test(mesh.material.name)) {
        gardenLighting.shadeTree(mesh);
        return;
      }
      mesh.castShadow = buildings.test(section.name);
      mesh.receiveShadow = true;
      const refine = (material) => {
        if (materials.has(material)) return materials.get(material);
        const fixed = material.clone();
        if (fixed.name === 'ember') {
          fixed.emissive.set(0xffac62);
          fixed.emissiveIntensity = 0.67;
        } else if (/^(slate|copper|gold)/.test(fixed.name)) {
          fixed.roughness = 0.52;
        }
        // Prevent thin railings and stone trim from acquiring a harsh shadow on both faces.
        fixed.shadowSide = THREE.FrontSide;
        materials.set(material, fixed);
        return fixed;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(refine) : refine(mesh.material);
    });
  }
}
