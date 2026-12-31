import * as THREE from 'three';

// Fast deterministic 2D value noise for ridged multifractal terrain
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function ridgedMultifractal(x, z, octaves = 5) {
  let sum = 0;
  let amp = 0.55;
  let freq = 0.055;
  let weight = 1.0;

  for (let i = 0; i < octaves; i++) {
    const n = noise2D(x * freq, z * freq) * 2.0 - 1.0;
    let signal = 1.0 - Math.abs(n);
    signal *= signal * weight;
    weight = Math.max(0.15, Math.min(1.0, signal * 1.8));
    sum += signal * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return sum;
}

/**
 * Module 2: Ridged Fractal Terrain
 * Generates exterior garden banks, mud trenches, drainage channels, and shrine rock
 * formations with ridged multifractal noise and dynamic detail scaling.
 */
export class RidgedTerrainModule {
  constructor() {
    this.id = 'ridgedTerrain';
    this.enabled = true;
    this.scale = 1.0;
    this.group = new THREE.Group();
    this.group.name = 'RidgedFractalTerrain';
    this.mesh = null;
    this.basePositions = null;
    this.size = 110;
    this.segments = 112;
  }

  sampleHeight(x, z) {
    const ridge = ridgedMultifractal(x, z, 5);

    // Carve a central flooded drainage channel leading from house (z=28) toward Shrine (z=-32)
    const channelCenter = Math.sin(z * 0.09) * 5.2;
    const distFromChannel = Math.abs(x - channelCenter);
    const channelMask = THREE.MathUtils.smoothstep(distFromChannel, 2.2, 8.5);

    // Circular shrine basin depression around (0, -32)
    const shrineDist = Math.hypot(x, z + 32);
    const shrineBasin = THREE.MathUtils.smoothstep(shrineDist, 6.5, 14.0);
    const shrinePedestal = Math.exp(-Math.pow(shrineDist / 3.4, 2)) * 1.45;

    // Garden banks rise on the left/right edges
    const bankRise = Math.pow(Math.min(1, Math.abs(x) / 42), 1.8) * 6.5;

    let h = (ridge * 3.8 * channelMask + bankRise) * shrineBasin + shrinePedestal - 1.35;
    // Lower the drainage floor slightly below water level (-0.55)
    if (distFromChannel < 3.6 && shrineDist > 7.5) {
      h -= (1.0 - distFromChannel / 3.6) * 0.95;
    }
    return h;
  }

  build() {
    if (this.mesh) return this.group;

    const geom = new THREE.PlaneGeometry(this.size, this.size, this.segments, this.segments);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    this.basePositions = new Float32Array(pos.count);

    const mudColor = new THREE.Color(0x28211b);
    const mossColor = new THREE.Color(0x2e4229);
    const rockColor = new THREE.Color(0x4a4f55);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.sampleHeight(x, z);
      this.basePositions[i] = h;
      pos.setY(i, h * this.scale);

      if (h < -0.3) {
        tmp.copy(mudColor);
      } else if (h < 1.6) {
        tmp.copy(mudColor).lerp(mossColor, (h + 0.3) / 1.9);
      } else {
        tmp.copy(mossColor).lerp(rockColor, Math.min(1, (h - 1.6) / 3.4));
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04
    });

    this.mesh = new THREE.Mesh(geom, mat);
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);
    this.group.visible = this.enabled;
    return this.group;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      this.group.visible = enabled;
    }
    if (scale !== undefined && Math.abs(scale - this.scale) > 0.001) {
      this.scale = scale;
      if (this.mesh && this.basePositions) {
        const pos = this.mesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, this.basePositions[i] * this.scale);
        }
        pos.needsUpdate = true;
        this.mesh.geometry.computeVertexNormals();
      }
    }
  }

  update() {}
}
