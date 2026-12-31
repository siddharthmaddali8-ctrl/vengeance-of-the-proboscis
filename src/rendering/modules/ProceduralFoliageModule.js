import * as THREE from 'three';

/**
 * Module 3: Procedural Foliage
 * Realistic multi-layer botanical system:
 * 1) 3-blade curved arched grass tufts with root AO, backlit subsurface translucency,
 *    dew specular glints, traveling wind waves & player-proximity downwash bending.
 * 2) Tall swaying marsh reeds & broadleaf weeds along the flooded drainage channel.
 */
export class ProceduralFoliageModule {
  constructor() {
    this.id = 'proceduralFoliage';
    this.enabled = true;
    this.scale = 1.0;
    this.group = new THREE.Group();
    this.group.name = 'ProceduralFoliage';
    this.maxTufts = 5200;
    this.maxReeds = 650;
    this.grassMesh = null;
    this.reedMesh = null;
    this.placedTufts = 0;
    this.placedReeds = 0;

    this.uniforms = {
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector3(0, 10, 0) },
      uWindStrength: { value: 1.0 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.34, -0.82).normalize() }
    };
  }

  // Build a realistic 3-blade curved grass tuft BufferGeometry
  _createCurvedTuftGeometry() {
    const blades = 3;
    const segs = 5;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    let vOffset = 0;
    for (let b = 0; b < blades; b++) {
      const yaw = (b / blades) * Math.PI * 2 + (b * 0.45);
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const height = 0.85 + (b % 2) * 0.28;
      const baseWidth = 0.085;
      const arch = 0.22 + b * 0.06;

      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const w = baseWidth * (1.0 - Math.pow(t, 1.35)) * 0.5;
        const y = t * height;
        const forwardCurve = t * t * arch;

        // Left & right edge of blade
        for (const side of [-1, 1]) {
          const lx = side * w;
          const lz = forwardCurve;
          // Rotate around Y
          const rx = lx * cosY - lz * sinY;
          const rz = lx * sinY + lz * cosY;
          positions.push(rx, y, rz);

          // Approximate curved normal
          const nx = -sinY;
          const ny = 0.35 + t * 0.45;
          const nz = cosY;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          normals.push(nx / nLen, ny / nLen, nz / nLen);

          uvs.push(side < 0 ? 0 : 1, t);
        }
      }

      for (let s = 0; s < segs; s++) {
        const row = vOffset + s * 2;
        indices.push(row, row + 1, row + 2);
        indices.push(row + 1, row + 3, row + 2);
      }
      vOffset += (segs + 1) * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  _createFoliageMaterial(isReed = false) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.uniforms.uTime,
        uPlayerPos: this.uniforms.uPlayerPos,
        uWindStrength: this.uniforms.uWindStrength,
        uSunDir: this.uniforms.uSunDir,
        uIsReed: { value: isReed ? 1.0 : 0.0 }
      },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uPlayerPos;
        uniform float uWindStrength;
        uniform float uIsReed;

        varying float vHeight;
        varying float vBladeX;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vPatch;

        void main() {
          vHeight = clamp(uv.y, 0.0, 1.0);
          vBladeX = uv.x;

          vec4 worldPos = instanceMatrix * vec4(position, 1.0);
          vec3 worldNormal = normalize(mat3(instanceMatrix) * normal);

          // Traveling organic wind gusts + high-frequency flutter
          float gust = sin(uTime * 1.45 + worldPos.x * 0.22 + worldPos.z * 0.18) * 0.5 + 0.5;
          float sway = (sin(uTime * 2.4 + worldPos.x * 0.55 + worldPos.z * 0.42) * 0.14
                     + sin(uTime * 5.2 + worldPos.x * 1.35) * 0.04) * (0.65 + gust * 0.85);
          float bend = vHeight * vHeight * (1.0 + uIsReed * 0.65);

          worldPos.x += sway * bend * uWindStrength;
          worldPos.z += sway * 0.6 * bend * uWindStrength;
          worldPos.y -= abs(sway) * 0.18 * bend * uWindStrength;

          // Player-proximity mosquito wing-downwash bending
          vec3 toBlade = worldPos.xyz - uPlayerPos;
          float dist = length(toBlade);
          float pushRadius = 2.6;
          if (dist < pushRadius && dist > 0.001) {
            float push = (1.0 - dist / pushRadius) * bend * 0.82;
            vec2 dir = normalize(toBlade.xz + vec2(0.0001));
            worldPos.x += dir.x * push;
            worldPos.z += dir.y * push;
            worldPos.y -= push * 0.32;
          }

          vWorldPos = worldPos.xyz;
          vNormal = worldNormal;
          // Per-patch botanical hue variation
          vPatch = fract(sin(dot(floor(worldPos.xz * 0.65), vec2(12.9898, 78.233))) * 43758.5453);

          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform float uIsReed;
        varying float vHeight;
        varying float vBladeX;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vPatch;

        void main() {
          vec3 N = normalize(vNormal);
          if (!gl_FrontFacing) N = -N;
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          // Rich natural grass / marsh-reed color gradients
          vec3 dampRoot = mix(vec3(0.05, 0.09, 0.04), vec3(0.09, 0.11, 0.05), vPatch);
          vec3 midLeaf  = mix(vec3(0.14, 0.25, 0.09), vec3(0.22, 0.30, 0.11), vPatch);
          vec3 dryTip   = mix(vec3(0.38, 0.44, 0.18), vec3(0.56, 0.46, 0.22), vPatch);

          if (uIsReed > 0.5) {
            dampRoot = vec3(0.07, 0.11, 0.06);
            midLeaf  = vec3(0.18, 0.28, 0.13);
            dryTip   = vec3(0.52, 0.38, 0.19);
          }

          vec3 albedo = mix(dampRoot, midLeaf, smoothstep(0.0, 0.55, vHeight));
          albedo = mix(albedo, dryTip, smoothstep(0.55, 1.0, vHeight));

          // Center blade vein / edge darkening for crisp leaf micro-detail
          float midRib = 1.0 - abs(vBladeX - 0.5) * 0.42;
          albedo *= midRib;

          // Root ambient occlusion
          float ao = mix(0.32, 1.0, smoothstep(0.0, 0.42, vHeight));

          // Directional sunlight + warm backlit subsurface translucency
          float ndotl = max(dot(N, L), 0.0);
          float sss = pow(max(dot(V, -L), 0.0), 3.0) * (0.35 + 0.65 * vHeight);
          vec3 H = normalize(L + V);
          float dewSpec = pow(max(dot(N, H), 0.0), 42.0) * 0.28 * vHeight;

          vec3 skyAmbient = vec3(0.22, 0.28, 0.34);
          vec3 sunCol = vec3(1.0, 0.78, 0.48);

          vec3 lit = albedo * (skyAmbient + sunCol * ndotl * 0.95) * ao;
          lit += vec3(0.55, 0.68, 0.24) * sss * 0.62;
          lit += sunCol * dewSpec;

          // Subtle distance atmospheric twilight blend
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(camDist * 0.015, 2.0));
          vec3 fogCol = vec3(0.08, 0.11, 0.15);
          lit = mix(lit, fogCol, clamp(fogFactor, 0.0, 0.85));

          gl_FragColor = vec4(lit, 1.0);
        }
      `
    });
  }

  build(terrainModule) {
    if (this.grassMesh) return this.group;

    const tuftGeo = this._createCurvedTuftGeometry();
    const grassMat = this._createFoliageMaterial(false);
    const reedMat = this._createFoliageMaterial(true);

    const grassMesh = new THREE.InstancedMesh(tuftGeo, grassMat, this.maxTufts);
    const reedMesh = new THREE.InstancedMesh(tuftGeo, reedMat, this.maxReeds);

    const dummy = new THREE.Object3D();
    let placedGrass = 0;
    let placedReeds = 0;

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let attempt = 0; attempt < this.maxTufts * 3 && placedGrass < this.maxTufts; attempt++) {
      const x = (rand() - 0.5) * 92;
      const z = (rand() - 0.5) * 92;
      const h = terrainModule.sampleHeight(x, z);

      // Keep clear of deep water center & shrine altar pedestal
      if (h < -0.52 || h > 3.6) continue;
      if (Math.hypot(x, z + 32) < 5.5) continue;

      const hx = terrainModule.sampleHeight(x + 0.4, z);
      const hz = terrainModule.sampleHeight(x, z + 0.4);
      const slope = Math.hypot(hx - h, hz - h) / 0.4;
      if (slope > 1.25) continue;

      // Near water banks (-0.52 .. 0.15): spawn tall marsh reeds
      if (h < 0.12 && placedReeds < this.maxReeds && rand() < 0.45) {
        dummy.position.set(x, h - 0.08, z);
        dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
        const s = 1.15 + rand() * 0.95;
        dummy.scale.set(s * 0.9, s * (1.7 + rand() * 1.1), s * 0.9);
        dummy.updateMatrix();
        reedMesh.setMatrixAt(placedReeds++, dummy.matrix);
      } else {
        dummy.position.set(x, h - 0.05, z);
        dummy.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
        const s = 0.72 + rand() * 1.25;
        dummy.scale.set(s, s * (0.75 + rand() * 1.05), s);
        dummy.updateMatrix();
        grassMesh.setMatrixAt(placedGrass++, dummy.matrix);
      }
    }

    this.placedTufts = placedGrass;
    this.placedReeds = placedReeds;
    grassMesh.count = Math.floor(this.placedTufts * Math.min(1, this.scale));
    reedMesh.count = Math.floor(this.placedReeds * Math.min(1, this.scale));
    grassMesh.frustumCulled = false;
    reedMesh.frustumCulled = false;

    this.grassMesh = grassMesh;
    this.reedMesh = reedMesh;
    this.group.add(grassMesh, reedMesh);
    this.group.visible = this.enabled;
    return this.group;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      this.group.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      if (this.grassMesh) {
        this.grassMesh.count = Math.max(0, Math.min(this.placedTufts, Math.floor(this.placedTufts * scale)));
      }
      if (this.reedMesh) {
        this.reedMesh.count = Math.max(0, Math.min(this.placedReeds, Math.floor(this.placedReeds * scale)));
      }
      this.uniforms.uWindStrength.value = 0.6 + scale * 0.5;
    }
  }

  update(dt, elapsed, context) {
    if (!this.enabled) return;
    this.uniforms.uTime.value = elapsed;
    if (context && context.playerPosition) {
      this.uniforms.uPlayerPos.value.copy(context.playerPosition);
    }
  }
}
