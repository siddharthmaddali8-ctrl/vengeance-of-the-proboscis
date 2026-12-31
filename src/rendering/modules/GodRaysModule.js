import * as THREE from 'three';

/**
 * Module 10: God Rays
 * Occluded crepuscular light shafts pouring through window blinds, backyard canopy,
 * and Ancient Shrine cracks from a low golden-hour sun angle.
 */
export class GodRaysModule {
  constructor() {
    this.id = 'godRays';
    this.enabled = true;
    this.scale = 0.9;
    this.shafts = [];
    this.sharedTime = { value: 0 };
    this.sharedIntensity = { value: 0.9 };
  }

  createShaft({ width = 1.8, length = 7.5, color = 0xffcf88, opacity = 0.16 }) {
    const geo = new THREE.PlaneGeometry(width, length);
    geo.translate(0, -length * 0.5, 0);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: this.sharedTime,
        uIntensity: this.sharedIntensity,
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          // Soft edges horizontally, smooth attenuation along ray length
          float horiz = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
          float vert  = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          // Subtle dust-mote shimmer inside the shaft
          float shimmer = 0.82 + 0.18 * sin(vUv.y * 14.0 - uTime * 1.1 + vUv.x * 6.0);
          float alpha = horiz * vert * shimmer * uOpacity * uIntensity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });

    const group = new THREE.Group();
    const planeA = new THREE.Mesh(geo, mat);
    const planeB = new THREE.Mesh(geo, mat);
    planeB.rotation.y = Math.PI * 0.48;
    group.add(planeA, planeB);
    group.visible = this.enabled;
    this.shafts.push(group);
    return group;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      for (const s of this.shafts) s.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      this.sharedIntensity.value = scale;
    }
  }

  update(dt, elapsed) {
    if (!this.enabled) return;
    this.sharedTime.value = elapsed;
  }
}
