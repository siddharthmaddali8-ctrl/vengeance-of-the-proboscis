export const RENDER_MODULE_DEFINITIONS = [
  {
    id: 'pbrMaterials',
    name: '1. PBR Materials',
    description: 'Iridescent chitin, veined wings, skin SSS & worn household surfaces.',
    enabled: true,
    scale: 1.0,
    min: 0.2,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'ridgedTerrain',
    name: '2. Ridged Fractal Terrain',
    description: 'Multifractal garden banks, mud trenches, drains & shrine rock.',
    enabled: true,
    scale: 1.0,
    min: 0.25,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'proceduralFoliage',
    name: '3. Procedural Foliage',
    description: 'Slope-masked instanced grass & weeds with wind & proximity bend.',
    enabled: true,
    scale: 1.0,
    min: 0.2,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'particleSimulation',
    name: '4. Particle Simulation',
    description: 'Dust motes, wing ripples, droplets, pathogen spores & swat debris.',
    enabled: true,
    scale: 1.0,
    min: 0.2,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'proceduralCity',
    name: '5. Procedural City',
    description: 'Distant skyline silhouettes softened by aerial perspective fog.',
    enabled: true,
    scale: 1.0,
    min: 0.25,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'ssr',
    name: '6. Screen-Space Reflections',
    description: 'Roughness-clamped reflections on wet tiles, puddles & counters.',
    enabled: true,
    scale: 0.85,
    min: 0.1,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'oceanWaves',
    name: '7. Ocean Wave Spectrum',
    description: 'Gerstner/FFT-inspired waves in flooded gutters, birdbath & shrine basin.',
    enabled: true,
    scale: 1.0,
    min: 0.2,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'rayMarchedVapor',
    name: '8. Ray-Marched Vapor',
    description: 'Early-exit volumetric steam, shrine incense & toxic stinger mist.',
    enabled: true,
    scale: 1.0,
    min: 0.2,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'volumetricClouds',
    name: '9. Volumetric Clouds',
    description: 'Layered ray-marched twilight/golden-hour cloud banks.',
    enabled: true,
    scale: 1.0,
    min: 0.25,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'godRays',
    name: '10. God Rays',
    description: 'Occluded crepuscular shafts through blinds, canopy & shrine cracks.',
    enabled: true,
    scale: 0.9,
    min: 0.1,
    max: 1.5,
    step: 0.05
  },
  {
    id: 'anamorphicLens',
    name: '11. Anamorphic Lens',
    description: 'Horizontal streak bloom, barrel/chromatic aberration & climax flare.',
    enabled: true,
    scale: 0.85,
    min: 0.1,
    max: 1.5,
    step: 0.05
  }
];

export const GRAPHICS_PRESETS = {
  low: {
    pixelRatio: 1.0,
    shadows: false,
    modules: {
      pbrMaterials: { enabled: true, scale: 0.5 },
      ridgedTerrain: { enabled: true, scale: 0.5 },
      proceduralFoliage: { enabled: true, scale: 0.35 },
      particleSimulation: { enabled: true, scale: 0.35 },
      proceduralCity: { enabled: true, scale: 0.5 },
      ssr: { enabled: false, scale: 0.3 },
      oceanWaves: { enabled: true, scale: 0.5 },
      rayMarchedVapor: { enabled: false, scale: 0.4 },
      volumetricClouds: { enabled: true, scale: 0.5 },
      godRays: { enabled: false, scale: 0.4 },
      anamorphicLens: { enabled: false, scale: 0.4 }
    }
  },
  medium: {
    pixelRatio: 1.35,
    shadows: true,
    modules: {
      pbrMaterials: { enabled: true, scale: 0.85 },
      ridgedTerrain: { enabled: true, scale: 0.8 },
      proceduralFoliage: { enabled: true, scale: 0.7 },
      particleSimulation: { enabled: true, scale: 0.7 },
      proceduralCity: { enabled: true, scale: 0.85 },
      ssr: { enabled: true, scale: 0.55 },
      oceanWaves: { enabled: true, scale: 0.8 },
      rayMarchedVapor: { enabled: true, scale: 0.65 },
      volumetricClouds: { enabled: true, scale: 0.75 },
      godRays: { enabled: true, scale: 0.7 },
      anamorphicLens: { enabled: true, scale: 0.65 }
    }
  },
  cinematic: {
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    shadows: true,
    modules: {
      pbrMaterials: { enabled: true, scale: 1.0 },
      ridgedTerrain: { enabled: true, scale: 1.0 },
      proceduralFoliage: { enabled: true, scale: 1.0 },
      particleSimulation: { enabled: true, scale: 1.0 },
      proceduralCity: { enabled: true, scale: 1.0 },
      ssr: { enabled: true, scale: 0.85 },
      oceanWaves: { enabled: true, scale: 1.0 },
      rayMarchedVapor: { enabled: true, scale: 1.0 },
      volumetricClouds: { enabled: true, scale: 1.0 },
      godRays: { enabled: true, scale: 0.9 },
      anamorphicLens: { enabled: true, scale: 0.85 }
    }
  }
};
