import * as THREE from 'three';

/**
 * Module 1: PBR Materials
 * Manages high-detail PBR materials for iridescent mosquito chitin, translucent
 * veined wings, human skin (with subsurface scattering sheen & pores), and worn
 * household surfaces with rim/clearcoat scaling.
 */
export class PBRMaterialsModule {
  constructor(textures) {
    this.id = 'pbrMaterials';
    this.enabled = true;
    this.scale = 1.0;
    this.textures = textures;
    this.trackedMaterials = [];
  }

  track(material, defaults) {
    material.userData.pbrDefaults = defaults;
    this.trackedMaterials.push(material);
    this.applyToMaterial(material);
    return material;
  }

  createChitinMaterial(color = 0x221b18) {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.45,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
      iridescence: 0.95,
      iridescenceIOR: 1.45,
      iridescenceThicknessRange: [180, 520],
      normalMap: this.textures.chitinNormal,
      normalScale: new THREE.Vector2(0.85, 0.85)
    });
    return this.track(mat, {
      normalScale: 0.85,
      iridescence: 0.95,
      clearcoat: 0.9,
      roughness: 0.24,
      metalness: 0.45
    });
  }

  createWingMaterial() {
    const mat = new THREE.MeshPhysicalMaterial({
      map: this.textures.wingMap,
      transparent: true,
      opacity: 0.68,
      roughness: 0.12,
      metalness: 0.1,
      iridescence: 0.85,
      iridescenceIOR: 1.32,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    return this.track(mat, {
      normalScale: 0,
      iridescence: 0.85,
      clearcoat: 0,
      roughness: 0.12,
      metalness: 0.1
    });
  }

  createSkinMaterial(color = 0xdba58a) {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      map: this.textures.skinMap,
      normalMap: this.textures.skinNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.65,
      sheenRoughness: 0.48,
      sheenColor: new THREE.Color(0xff7755), // Subsurface scattering rim approximation
      clearcoat: 0.16,
      clearcoatRoughness: 0.42
    });
    return this.track(mat, {
      normalScale: 0.65,
      sheen: 0.65,
      clearcoat: 0.16,
      roughness: 0.52,
      metalness: 0.0
    });
  }

  createWoodMaterial(color = 0x8a6448, roughness = 0.58) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      map: this.textures.woodMap,
      normalMap: this.textures.woodNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness,
      metalness: 0.06
    });
    return this.track(mat, {
      normalScale: 0.85,
      roughness,
      metalness: 0.06
    });
  }

  createWetTileMaterial(color = 0x9aa7b4) {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      map: this.textures.tileMap,
      normalMap: this.textures.tileNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08
    });
    return this.track(mat, {
      normalScale: 0.75,
      clearcoat: 0.85,
      roughness: 0.14,
      metalness: 0.08
    });
  }

  createMetalMaterial(color = 0x8b939c, roughness = 0.28) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.88
    });
    return this.track(mat, {
      normalScale: 0,
      roughness,
      metalness: 0.88
    });
  }

  createStoneMaterial(color = 0x6b7278) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      map: this.textures.stoneMap,
      normalMap: this.textures.stoneNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.84,
      metalness: 0.05
    });
    return this.track(mat, {
      normalScale: 1.1,
      roughness: 0.84,
      metalness: 0.05
    });
  }

  applyToMaterial(mat) {
    const d = mat.userData.pbrDefaults;
    if (!d) return;
    const factor = this.enabled ? this.scale : 0.0;

    if (mat.normalScale && d.normalScale !== undefined) {
      const ns = d.normalScale * factor;
      mat.normalScale.set(ns, ns);
    }
    if ('iridescence' in mat && d.iridescence !== undefined) {
      mat.iridescence = Math.min(1, d.iridescence * factor);
    }
    if ('clearcoat' in mat && d.clearcoat !== undefined) {
      mat.clearcoat = Math.min(1, d.clearcoat * factor);
    }
    if ('sheen' in mat && d.sheen !== undefined) {
      mat.sheen = Math.min(1, d.sheen * factor);
    }
    if (d.roughness !== undefined) {
      mat.roughness = this.enabled ? d.roughness : Math.min(0.92, d.roughness + 0.35);
    }
    if (d.metalness !== undefined) {
      mat.metalness = this.enabled ? d.metalness : d.metalness * 0.2;
    }
    mat.needsUpdate = true;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) this.enabled = enabled;
    if (scale !== undefined) this.scale = scale;
    for (const mat of this.trackedMaterials) {
      this.applyToMaterial(mat);
    }
  }

  update() {}
}
