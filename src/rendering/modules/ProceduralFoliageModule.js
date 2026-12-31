import * as THREE from 'three';

/**
 * Module 3: Procedural Foliage
 * Instanced grass blades, weeds & moss placed via slope and height masks on the
 * ridged terrain, featuring wind sway and real-time player-proximity bending.
 */
export class ProceduralFoliageModule {
  constructor() {
    this.id = 'proceduralFoliage';
    this.enabled = true;
    this.scale = 1.0;
    this.group = new THREE.Group();
    this.group.name = 'ProceduralFoliage';
    this.maxInstances = 5500;
    this.instancedMesh = null;
    this.uniforms = {
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector3(0, 10, 0) },
      uWindStrength: { value: 1.0 }
    };
  }

  build(terrainModule) {
    if (this.instancedMesh) return this.group;

    // Tapered grass blade geometry
    const bladeGeo = new THREE.PlaneGeometry(0.11, 0.95, 1, 4);
    bladeGeo.translate(0, 0.475, 0);
    const pos = bladeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 0.95;
      pos.setX(i, pos.getX(i) * (1.0 - y * 0.85));
    }
    bladeGeo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uPlayerPos;
        uniform float uWindStrength;
        varying float vHeight;
        varying float vShade;

        void main() {
          vHeight = clamp(position.y / 0.95, 0.0, 1.0);
          vec4 worldPos = instanceMatrix * vec4(position, 1.0);

          // Multi-frequency wind sway
          float wind = sin(uTime * 2.1 + worldPos.x * 0.45 + worldPos.z * 0.35) * 0.16
                     + sin(uTime * 4.3 + worldPos.x * 1.1) * 0.05;
          float bend = vHeight * vHeight;
          worldPos.x += wind * bend * uWindStrength;
          worldPos.z += wind * 0.55 * bend * uWindStrength;

          // Player-proximity wing-downwash bending
          vec3 toBlade = worldPos.xyz - uPlayerPos;
          float dist = length(toBlade);
          float pushRadius = 2.4;
          if (dist < pushRadius && dist > 0.001) {
            float push = (1.0 - dist / pushRadius) * bend * 0.65;
            vec2 dir = normalize(toBlade.xz + vec2(0.0001));
            worldPos.x += dir.x * push;
            worldPos.z += dir.y * push;
            worldPos.y -= push * 0.35;
          }

          vShade = 0.55 + 0.45 * sin(worldPos.x * 0.7 + worldPos.z * 0.5);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vHeight;
        varying float vShade;

        void main() {
          vec3 rootCol = vec3(0.09, 0.14, 0.07);
          vec3 tipCol  = vec3(0.28, 0.40, 0.16);
          vec3 col = mix(rootCol, tipCol, vHeight) * (0.78 + 0.28 * vShade);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const mesh = new THREE.InstancedMesh(bladeGeo, mat, this.maxInstances);
    const dummy = new THREE.Object3D();
    let placed = 0;

    // Deterministic placement using height and slope masks
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let attempt = 0; attempt < this.maxInstances * 3 && placed < this.maxInstances; attempt++) {
      const x = (rand() - 0.5) * 92;
      const z = (rand() - 0.5) * 92;
      const h = terrainModule.sampleHeight(x, z);
      // Height mask: keep out of flooded drainage channel & tall bare rock peaks
      if (h < -0.25 || h > 3.2) continue;

      // Slope mask
      const hx = terrainModule.sampleHeight(x + 0.4, z);
      const hz = terrainModule.sampleHeight(x, z + 0.4);
      const slope = Math.hypot(hx - h, hz - h) / 0.4;
      if (slope > 1.15) continue;

      dummy.position.set(x, h - 0.04, z);
      dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
      const s = 0.65 + rand() * 1.15;
      dummy.scale.set(s, s * (0.7 + rand() * 0.9), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed++, dummy.matrix);
    }

    this.placedCount = placed;
    mesh.count = Math.floor(this.placedCount * Math.min(1, this.scale));
    mesh.frustumCulled = false;
    this.instancedMesh = mesh;
    this.group.add(mesh);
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
      if (this.instancedMesh) {
        this.instancedMesh.count = Math.max(0, Math.min(this.placedCount, Math.floor(this.placedCount * scale)));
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
