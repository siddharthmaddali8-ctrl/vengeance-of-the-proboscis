import * as THREE from 'three';
import { createProceduralTextureLibrary } from './ProceduralTextures.js';
import { PBRMaterialsModule } from './modules/PBRMaterialsModule.js';
import { RidgedTerrainModule } from './modules/RidgedTerrainModule.js';
import { ProceduralFoliageModule } from './modules/ProceduralFoliageModule.js';
import { ParticleSimulationModule } from './modules/ParticleSimulationModule.js';
import { ProceduralCityModule } from './modules/ProceduralCityModule.js';
import { SSRModule } from './modules/SSRModule.js';
import { OceanWavesModule } from './modules/OceanWavesModule.js';
import { RayMarchedVaporModule } from './modules/RayMarchedVaporModule.js';
import { VolumetricCloudsModule } from './modules/VolumetricCloudsModule.js';
import { GodRaysModule } from './modules/GodRaysModule.js';
import { AnamorphicLensModule } from './modules/AnamorphicLensModule.js';
import { GRAPHICS_PRESETS } from '../core/Config.js';

export class RenderPipeline {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Offscreen render target for post-processing (SSR + Anamorphic Lens)
    this.renderTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType
    });

    // Build shared procedural textures & all 11 toggleable rendering modules
    this.textures = createProceduralTextureLibrary();
    const godRaysMod = new GodRaysModule();
    this.modules = {
      pbrMaterials: new PBRMaterialsModule(this.textures),
      ridgedTerrain: new RidgedTerrainModule(this.textures),
      proceduralFoliage: new ProceduralFoliageModule(),
      particleSimulation: new ParticleSimulationModule(),
      proceduralCity: new ProceduralCityModule(this.textures, godRaysMod),
      ssr: new SSRModule(),
      oceanWaves: new OceanWavesModule(),
      rayMarchedVapor: new RayMarchedVaporModule(),
      volumetricClouds: new VolumetricCloudsModule(),
      godRays: godRaysMod,
      anamorphicLens: new AnamorphicLensModule()
    };

    window.addEventListener('resize', () => this.onResize());
  }

  setModuleConfig(moduleId, config) {
    const mod = this.modules[moduleId];
    if (!mod) return;
    mod.setConfig(config);

    // Sync SSR uniforms into the post-process compositor
    if (moduleId === 'ssr') {
      const ssrU = this.modules.ssr.getUniforms();
      this.modules.anamorphicLens.uniforms.uSSREnabled.value = ssrU.enabled;
      this.modules.anamorphicLens.uniforms.uSSRScale.value = ssrU.intensity;
    }
  }

  applyPreset(presetName) {
    const preset = GRAPHICS_PRESETS[presetName];
    if (!preset) return;
    this.renderer.setPixelRatio(preset.pixelRatio);
    this.renderer.shadowMap.enabled = preset.shadows;
    this.onResize();

    for (const [id, cfg] of Object.entries(preset.modules)) {
      this.setModuleConfig(id, cfg);
    }
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    const pr = this.renderer.getPixelRatio();
    this.renderTarget.setSize(Math.floor(w * pr), Math.floor(h * pr));
    this.modules.anamorphicLens.resize(w * pr, h * pr);
  }

  update(dt, elapsed, context) {
    for (const mod of Object.values(this.modules)) {
      if (mod.update) mod.update(dt, elapsed, context);
    }
  }

  render(scene, camera) {
    const usePost = this.modules.anamorphicLens.enabled || this.modules.ssr.enabled;
    if (usePost) {
      this.renderer.setRenderTarget(this.renderTarget);
      this.renderer.render(scene, camera);

      const post = this.modules.anamorphicLens;
      post.uniforms.tDiffuse.value = this.renderTarget.texture;
      this.renderer.setRenderTarget(null);
      this.renderer.render(post.scene, post.camera);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
    }
  }

  getStats() {
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles
    };
  }
}
