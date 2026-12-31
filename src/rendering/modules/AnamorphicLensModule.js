import * as THREE from 'three';

/**
 * Module 11: Anamorphic Lens & Post-Process Compositor
 * Implements:
 * - Thresholded horizontal anamorphic streak bloom on bright highlights
 * - Subtle barrel distortion & edge chromatic aberration
 * - Shallow micro-scale depth-of-field peripheral blur
 * - Roughness-clamped Screen-Space Reflection (SSR) floor/wet-zone pass
 * - Climax & alert intensity boost
 */
export class AnamorphicLensModule {
  constructor() {
    this.id = 'anamorphicLens';
    this.enabled = true;
    this.scale = 0.85;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      tDiffuse: { value: null },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTime: { value: 0 },
      uAnamorphicEnabled: { value: 1.0 },
      uAnamorphicScale: { value: 0.85 },
      uSSREnabled: { value: 1.0 },
      uSSRScale: { value: 0.85 },
      uClimaxBoost: { value: 0.0 },
      uDangerPulse: { value: 0.0 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform float uAnamorphicEnabled;
        uniform float uAnamorphicScale;
        uniform float uSSREnabled;
        uniform float uSSRScale;
        uniform float uClimaxBoost;
        uniform float uDangerPulse;
        varying vec2 vUv;

        vec2 barrelDistort(vec2 uv, float k) {
          vec2 c = uv - 0.5;
          float r2 = dot(c, c);
          return 0.5 + c * (1.0 + k * r2);
        }

        void main() {
          float anam = uAnamorphicEnabled * uAnamorphicScale;
          float boost = 1.0 + uClimaxBoost * 0.9 + uDangerPulse * 0.4;

          // 1. Subtle anamorphic barrel distortion
          vec2 uv = anam > 0.01 ? barrelDistort(vUv, 0.035 * anam) : vUv;
          if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
            gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
            return;
          }

          // 2. Subtle chromatic aberration near lens edges
          vec2 centerOff = uv - 0.5;
          float edgeDist = length(centerOff);
          vec2 caOffset = centerOff * (0.0045 * anam * boost * edgeDist);

          vec3 col;
          col.r = texture2D(tDiffuse, uv + caOffset).r;
          col.g = texture2D(tDiffuse, uv).g;
          col.b = texture2D(tDiffuse, uv - caOffset).b;

          // 3. Micro-scale shallow DoF peripheral softness
          if (anam > 0.05) {
            float dofMask = smoothstep(0.32, 0.78, edgeDist) * (0.35 + uClimaxBoost * 0.45) * anam;
            vec2 px = (1.8 / uResolution) * dofMask;
            vec3 blur = (
              texture2D(tDiffuse, uv + vec2(px.x, px.y)).rgb +
              texture2D(tDiffuse, uv + vec2(-px.x, px.y)).rgb +
              texture2D(tDiffuse, uv + vec2(px.x, -px.y)).rgb +
              texture2D(tDiffuse, uv + vec2(-px.x, -px.y)).rgb
            ) * 0.25;
            col = mix(col, blur, clamp(dofMask * 0.65, 0.0, 0.65));
          }

          // 4. Screen-Space Reflections (SSR) subtle lower-frame wet/glossy grazing reflection
          if (uSSREnabled > 0.5 && uv.y < 0.42) {
            float wetMask = smoothstep(0.42, 0.06, uv.y);
            vec2 reflUv = vec2(uv.x, clamp(0.84 - uv.y * 0.95, 0.02, 0.98));
            vec3 reflSample = texture2D(tDiffuse, reflUv).rgb;
            float reflLum = dot(reflSample, vec3(0.299, 0.587, 0.114));
            float glossClamp = smoothstep(0.22, 0.95, reflLum);
            col += reflSample * wetMask * glossClamp * 0.16 * uSSRScale;
          }

          // 5. Horizontal Anamorphic Streak Bloom strictly on bright highlights
          if (anam > 0.01) {
            vec3 streak = vec3(0.0);
            vec2 stepX = vec2(5.5 / uResolution.x, 0.0);
            for (int i = -6; i <= 6; i++) {
              float fi = float(i);
              float w = exp(-abs(fi) * 0.38);
              vec3 s = texture2D(tDiffuse, clamp(uv + stepX * fi * (1.2 + uClimaxBoost), 0.002, 0.998)).rgb;
              float lum = max(s.r, max(s.g, s.b));
              float bright = smoothstep(0.76, 1.15, lum);
              streak += s * bright * w;
            }
            // Subtle cool-amber cinematic anamorphic tint
            vec3 streakTint = mix(vec3(0.78, 0.88, 1.0), vec3(0.65, 1.0, 0.82), uClimaxBoost);
            col += streak * streakTint * 0.075 * anam * boost;
          }

          // 6. Subtle filmic vignette & micro-grain
          float vig = 1.0 - smoothstep(0.42, 0.95, edgeDist) * (0.38 + uClimaxBoost * 0.18);
          col *= vig;

          float grain = (fract(sin(dot(uv * uResolution + uTime * 37.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
          col += grain;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.scene.add(quad);
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      this.uniforms.uAnamorphicEnabled.value = enabled ? 1.0 : 0.0;
    }
    if (scale !== undefined) {
      this.scale = scale;
      this.uniforms.uAnamorphicScale.value = scale;
    }
  }

  resize(width, height) {
    this.uniforms.uResolution.value.set(width, height);
  }

  update(dt, elapsed, context) {
    this.uniforms.uTime.value = elapsed;
    if (context) {
      this.uniforms.uClimaxBoost.value = context.climaxBoost || 0.0;
      this.uniforms.uDangerPulse.value = context.dangerPulse || 0.0;
    }
  }
}
