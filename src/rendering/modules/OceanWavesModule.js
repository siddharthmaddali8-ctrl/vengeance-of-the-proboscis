import * as THREE from 'three';

/**
 * Module 7: Ocean Wave Spectrum
 * Gerstner + FFT-inspired spectral water surface shader for flooded gutters,
 * birdbaths, bathroom puddles, and the ritual basin around the Ancient Mosquito Shrine.
 */
export class OceanWavesModule {
  constructor() {
    this.id = 'oceanWaves';
    this.enabled = true;
    this.scale = 1.0;
    this.waterMeshes = [];
    this.uniforms = {
      uTime: { value: 0 },
      uWaveScale: { value: 1.0 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.32, -0.84).normalize() },
      uDeepColor: { value: new THREE.Color(0x091620) },
      uShallowColor: { value: new THREE.Color(0x1f4956) },
      uGlowColor: { value: new THREE.Color(0x3de89a) },
      uRitualGlow: { value: 0.0 }
    };
  }

  createWaterSurface({ width = 12, depth = 12, segments = 48, ritualGlow = 0.0, shallowColor = 0x1f4956 }) {
    const geo = new THREE.PlaneGeometry(width, depth, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const localUniforms = {
      uTime: this.uniforms.uTime,
      uWaveScale: this.uniforms.uWaveScale,
      uSunDir: this.uniforms.uSunDir,
      uDeepColor: { value: new THREE.Color(0x07131c) },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uGlowColor: { value: new THREE.Color(0x3de89a) },
      uRitualGlow: { value: ritualGlow }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: localUniforms,
      transparent: true,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWaveScale;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vCrest;

        // 4-octave Gerstner / spectral sum
        vec3 gerstner(vec2 pos, vec2 dir, float steepness, float wavelength, float speed, inout vec3 tangent, inout vec3 binormal) {
          float k = 6.28318 / wavelength;
          float f = k * (dot(dir, pos) - speed * uTime);
          float a = (steepness / k) * uWaveScale;

          tangent += vec3(
            -dir.x * dir.x * (steepness * sin(f)),
            dir.x * (steepness * cos(f)),
            -dir.x * dir.y * (steepness * sin(f))
          );
          binormal += vec3(
            -dir.x * dir.y * (steepness * sin(f)),
            dir.y * (steepness * cos(f)),
            -dir.y * dir.y * (steepness * sin(f))
          );

          return vec3(dir.x * (a * cos(f)), a * sin(f), dir.y * (a * cos(f)));
        }

        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vec3 tangent = vec3(1.0, 0.0, 0.0);
          vec3 binormal = vec3(0.0, 0.0, 1.0);
          vec3 disp = vec3(0.0);

          disp += gerstner(world.xz, normalize(vec2(1.0, 0.35)), 0.14, 3.6, 0.9, tangent, binormal);
          disp += gerstner(world.xz, normalize(vec2(-0.5, 0.85)), 0.10, 2.1, 1.15, tangent, binormal);
          disp += gerstner(world.xz, normalize(vec2(0.3, -0.95)), 0.07, 1.1, 1.45, tangent, binormal);
          disp += gerstner(world.xz, normalize(vec2(-0.8, -0.6)), 0.05, 0.65, 1.8, tangent, binormal);

          world.xyz += disp;
          vWorldPos = world.xyz;
          vNormal = normalize(cross(binormal, tangent));
          vCrest = clamp(disp.y * 4.5 + 0.5, 0.0, 1.0);

          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uGlowColor;
        uniform float uRitualGlow;
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vCrest;

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 H = normalize(uSunDir + V);

          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          float spec = pow(max(dot(N, H), 0.0), 96.0) * 1.4;

          // Subtle caustic shimmer
          float caustic = sin(vWorldPos.x * 4.5 + uTime * 2.2) * cos(vWorldPos.z * 4.5 - uTime * 1.8);
          vec3 baseCol = mix(uDeepColor, uShallowColor, clamp(vCrest * 0.65 + caustic * 0.1, 0.0, 1.0));
          vec3 skyReflect = vec3(0.42, 0.36, 0.44);

          vec3 col = mix(baseCol, skyReflect, fresnel * 0.72);
          col += vec3(1.0, 0.84, 0.62) * spec;
          col += uGlowColor * uRitualGlow * (0.18 + 0.25 * vCrest);

          gl_FragColor = vec4(col, 0.86);
        }
      `
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = this.enabled;
    this.waterMeshes.push(mesh);
    return mesh;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      for (const m of this.waterMeshes) m.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      this.uniforms.uWaveScale.value = scale;
    }
  }

  update(dt, elapsed) {
    if (!this.enabled) return;
    this.uniforms.uTime.value = elapsed;
  }
}
