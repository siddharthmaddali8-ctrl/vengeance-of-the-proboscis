import * as THREE from 'three';

/**
 * Module 8: Ray-Marched Vapor
 * Localized volumetric ray-marching on bounding volumes with 3D procedural fBM
 * and early-exit termination for:
 * - Hot coffee mug / shower steam
 * - Ritual incense smoke around the Ancient Mosquito Shrine
 * - Toxic pathogen vapor trailing from the coated proboscis
 */
export class RayMarchedVaporModule {
  constructor() {
    this.id = 'rayMarchedVapor';
    this.enabled = true;
    this.scale = 1.0;
    this.volumes = [];
    this.sharedTime = { value: 0 };
    this.sharedQuality = { value: 1.0 };
    this._tmpWorldCenter = new THREE.Vector3();
  }

  createVaporVolume({ radius = 1.0, height = 2.2, color = 0xdbe6f0, density = 0.85, riseSpeed = 0.65 }) {
    const geo = new THREE.BoxGeometry(radius * 2, height, radius * 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: {
        uTime: this.sharedTime,
        uQuality: this.sharedQuality,
        uColor: { value: new THREE.Color(color) },
        uDensity: { value: density },
        uRiseSpeed: { value: riseSpeed },
        uCenter: { value: new THREE.Vector3() },
        uHalfSize: { value: new THREE.Vector3(radius, height * 0.5, radius) }
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uQuality;
        uniform vec3 uColor;
        uniform float uDensity;
        uniform float uRiseSpeed;
        uniform vec3 uCenter;
        uniform vec3 uHalfSize;
        varying vec3 vWorldPos;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p = p * 2.03 + vec3(0.1, -0.3, 0.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 rayOrigin = cameraPosition;
          vec3 toFrag = vWorldPos - rayOrigin;
          float maxDist = length(toFrag);
          vec3 rayDir = toFrag / max(maxDist, 0.0001);

          // Ray-AABB intersection in world space
          vec3 boxMin = uCenter - uHalfSize;
          vec3 boxMax = uCenter + uHalfSize;
          vec3 invDir = 1.0 / (rayDir + vec3(0.00001));
          vec3 t0s = (boxMin - rayOrigin) * invDir;
          vec3 t1s = (boxMax - rayOrigin) * invDir;
          vec3 tsmaller = min(t0s, t1s);
          vec3 tbigger = max(t0s, t1s);

          float tNear = max(max(tsmaller.x, tsmaller.y), max(tsmaller.z, 0.0));
          float tFar  = min(min(tbigger.x, tbigger.y), min(tbigger.z, maxDist));
          if (tFar <= tNear) discard;

          int steps = int(mix(8.0, 20.0, clamp(uQuality, 0.2, 1.2)));
          float marchLen = tFar - tNear;
          float stepSize = marchLen / float(steps);
          float t = tNear + stepSize * 0.5;

          float transmittance = 1.0;
          vec3 accum = vec3(0.0);

          for (int i = 0; i < 20; i++) {
            if (i >= steps) break;
            vec3 wp = rayOrigin + rayDir * t;
            t += stepSize;

            // Normalized local coordinates [-1, 1] inside the volume
            vec3 p = (wp - uCenter) / max(uHalfSize, vec3(0.001));
            float radial = length(p.xz);
            float verticalFade = smoothstep(-1.0, -0.35, p.y) * (1.0 - smoothstep(0.15, 1.0, p.y));
            float mask = smoothstep(0.95, 0.15, radial) * verticalFade;

            if (mask > 0.01) {
              vec3 q = p * 2.2 - vec3(0.0, uTime * uRiseSpeed, 0.0);
              float d = max(0.0, fbm(q) - 0.35) * mask * uDensity * uQuality;
              float alpha = 1.0 - exp(-d * stepSize * 2.6);
              accum += transmittance * uColor * alpha;
              transmittance *= (1.0 - alpha);
              // Early exit when nearly opaque
              if (transmittance < 0.05) break;
            }
          }

          float finalAlpha = clamp(1.0 - transmittance, 0.0, 0.84);
          if (finalAlpha < 0.01) discard;
          gl_FragColor = vec4(accum, finalAlpha);
        }
      `
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = this.enabled;
    this.volumes.push(mesh);
    return mesh;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      for (const v of this.volumes) v.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      this.sharedQuality.value = scale;
    }
  }

  update(dt, elapsed) {
    if (!this.enabled) return;
    this.sharedTime.value = elapsed;
    for (const v of this.volumes) {
      if (!v.visible) continue;
      v.getWorldPosition(this._tmpWorldCenter);
      v.material.uniforms.uCenter.value.copy(this._tmpWorldCenter);
    }
  }
}
