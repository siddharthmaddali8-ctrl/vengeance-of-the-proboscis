import * as THREE from 'three';

/**
 * Module 9: Volumetric Clouds
 * Layered ray-marched sky & cloud dome visible through house windows and across
 * the Act II outdoor pilgrimage, tinted to a moody twilight/golden-hour gradient.
 */
export class VolumetricCloudsModule {
  constructor() {
    this.id = 'volumetricClouds';
    this.enabled = true;
    this.scale = 1.0;
    this.mesh = null;
    this.uniforms = {
      uTime: { value: 0 },
      uCloudDensity: { value: 1.0 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.22, -0.86).normalize() },
      uMood: { value: 0.0 } // 0 = golden hour, 1 = moody twilight shrine
    };
    this.build();
  }

  build() {
    const geo = new THREE.SphereGeometry(165, 32, 24);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uCloudDensity;
        uniform vec3 uSunDir;
        uniform float uMood;
        varying vec3 vDir;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise2(p);
            p = p * 2.06 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Moody golden-hour / twilight sky gradient
          vec3 horizonWarm = mix(vec3(0.84, 0.44, 0.24), vec3(0.36, 0.24, 0.34), uMood);
          vec3 zenithDeep  = mix(vec3(0.08, 0.11, 0.21), vec3(0.04, 0.06, 0.12), uMood);
          vec3 sky = mix(horizonWarm, zenithDeep, pow(h, 0.52));

          // Sun disc & Mie atmospheric glow
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          sky += vec3(1.0, 0.68, 0.36) * pow(sunDot, 12.0) * 0.55;
          sky += vec3(1.0, 0.92, 0.78) * pow(sunDot, 180.0) * 1.4;

          // Layered ray-marched cloud strata above horizon
          if (dir.y > 0.02 && uCloudDensity > 0.01) {
            vec2 uv = dir.xz / (dir.y + 0.18);
            float cloudAccum = 0.0;
            for (int layer = 0; layer < 3; layer++) {
              float lf = float(layer) * 0.45 + 1.0;
              vec2 p = uv * (0.9 * lf) + vec2(uTime * 0.012 * lf, uTime * 0.006);
              float n = fbm(p);
              float c = smoothstep(0.46, 0.78, n);
              cloudAccum += c * (0.45 / lf);
            }
            cloudAccum = clamp(cloudAccum * uCloudDensity, 0.0, 1.0) * smoothstep(0.02, 0.22, dir.y);

            vec3 cloudDark = mix(vec3(0.16, 0.15, 0.22), vec3(0.07, 0.08, 0.14), uMood);
            vec3 cloudLit  = mix(vec3(0.96, 0.62, 0.36), vec3(0.54, 0.38, 0.44), uMood);
            vec3 cloudCol  = mix(cloudDark, cloudLit, pow(sunDot, 2.5) * 0.75 + 0.2);

            sky = mix(sky, cloudCol, cloudAccum * 0.85);
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = this.enabled;
  }

  setMood(mood) {
    this.uniforms.uMood.value = mood;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      if (this.mesh) this.mesh.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      this.uniforms.uCloudDensity.value = scale;
    }
  }

  update(dt, elapsed, context) {
    if (!this.enabled) return;
    this.uniforms.uTime.value = elapsed;
    if (this.mesh && context?.cameraPosition) {
      this.mesh.position.copy(context.cameraPosition);
    }
  }
}
