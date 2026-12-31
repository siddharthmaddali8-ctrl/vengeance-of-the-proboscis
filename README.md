# Vengeance of the Proboscis

A hyper-realistic, cinematic 3D micro-scale stealth-action and narrative game built in **Three.js / WebGL2**. You play as a grieving mosquito on a tragic revenge mission against the human who swatted your wife while she was feeding.

## Narrative Arc
- **Act I – The Scouting Phase (Suburban House):** Navigate a micro-scale suburban interior, evade the ceiling fan downdraft, articulated IK swatting hand, UV bug zapper, and sticky flypaper traps. Memorize the human's exposed neck weak spot and escape through the open window.
- **Act II – The Pilgrimage (Ancient Mosquito Shrine):** Fly across ridged multifractal terrain, flooded drainage channels, procedural wind-swaying foliage, and a distant city skyline to reach the Ancient Mosquito Shrine. Meet the Mosquito Shaman to coat your proboscis in a glowing lethal ancient pathogen.
- **Act III – The Climax (Tragic Finale):** Infiltrate the house one last time. Close in on the human's exposed neck to trigger a tense slow-motion sequence, latch on, and inject the pathogen—culminating in a tragic finale where both hunter and prey meet their end.

## 11 Toggleable & Scalable Rendering Modules (`G` or `Tab`)
1. **PBR Materials** (`src/rendering/modules/PBRMaterialsModule.js`) — Iridescent chitin, veined translucent wings, human skin subsurface sheen & pores, worn wood, wet tiles, metal, and mossy stone.
2. **Ridged Fractal Terrain** (`src/rendering/modules/RidgedTerrainModule.js`) — Multifractal garden banks, mud trenches, flooded drainage channels, and shrine rock formations.
3. **Procedural Foliage** (`src/rendering/modules/ProceduralFoliageModule.js`) — Slope & height masked instanced grass blades with wind sway and real-time player-proximity downwash bending.
4. **Particle Simulation** (`src/rendering/modules/ParticleSimulationModule.js`) — Pooled GPU particles for sunlit dust motes, wing-beat air ripples, sweat/blood droplets, pathogen spore aura, and swat debris.
5. **Procedural City** (`src/rendering/modules/ProceduralCityModule.js`) — Distant architectural skyline softened by aerial perspective & exponential fog.
6. **Screen-Space Reflections (SSR)** (`src/rendering/modules/SSRModule.js`) — Roughness-clamped grazing reflections on wet tiles, countertops, and puddles.
7. **Ocean Wave Spectrum** (`src/rendering/modules/OceanWavesModule.js`) — Multi-octave Gerstner/spectral water shader for gutters, puddles, birdbath, and the shrine ritual basin.
8. **Ray-Marched Vapor** (`src/rendering/modules/RayMarchedVaporModule.js`) — Early-exit 3D volumetric steam (coffee mug), ritual shrine incense, and toxic stinger vapor.
9. **Volumetric Clouds** (`src/rendering/modules/VolumetricCloudsModule.js`) — Layered ray-marched twilight/golden-hour sky dome & drifting cloud banks.
10. **God Rays** (`src/rendering/modules/GodRaysModule.js`) — Occluded crepuscular light shafts through window blinds and shrine cracks.
11. **Anamorphic Lens** (`src/rendering/modules/AnamorphicLensModule.js`) — Horizontal streak bloom on bright highlights, barrel distortion, edge chromatic aberration, shallow micro-DoF, and climax flare.

## Controls
- **`W A S D`** — Fly
- **`Mouse`** — Look (click canvas for Pointer Lock, or click-drag)
- **`Space` / `C`** — Ascend / Descend
- **`Shift`** — Wing Dash (uses Wing Hum stamina)
- **`F`** — Scout weak spot / Escape window / Receive pathogen / Land & Inject
- **`G` or `Tab`** — Open Graphics & 11 Rendering Modules overlay (includes Act I/II/III jump)

## Running Locally
Serve the project directory with any static HTTP server (no build step required):
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.
