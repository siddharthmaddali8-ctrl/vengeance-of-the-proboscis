import * as THREE from 'three';

/**
 * Module 6: Screen-Space Reflections (SSR)
 * Drives roughness-clamped screen-space reflections in the post-process shader
 * AND enhances reflective puddles / wet bathroom tiles / glossy counters.
 */
export class SSRModule {
  constructor() {
    this.id = 'ssr';
    this.enabled = true;
    this.scale = 0.85;
    this.reflectiveSurfaces = [];
  }

  registerSurface(mesh, baseReflectivity = 0.65) {
    mesh.userData.ssrBase = baseReflectivity;
    this.reflectiveSurfaces.push(mesh);
    this.applyToSurfaces();
  }

  applyToSurfaces() {
    const strength = this.enabled ? this.scale : 0.0;
    for (const mesh of this.reflectiveSurfaces) {
      const mat = mesh.material;
      if (!mat) continue;
      if ('envMapIntensity' in mat) {
        mat.envMapIntensity = 0.35 + strength * 1.35;
      }
      if ('clearcoat' in mat) {
        mat.clearcoat = Math.min(1.0, (mesh.userData.ssrBase || 0.65) * strength);
      }
    }
  }

  getUniforms() {
    return {
      enabled: this.enabled ? 1.0 : 0.0,
      intensity: this.enabled ? this.scale : 0.0
    };
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) this.enabled = enabled;
    if (scale !== undefined) this.scale = scale;
    this.applyToSurfaces();
  }

  update() {}
}
