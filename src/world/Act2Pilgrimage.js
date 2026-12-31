import * as THREE from 'three';

/**
 * Act II – The Pilgrimage (Ancient Mosquito Shrine)
 * Sprawling outdoor expanse combining:
 * - Ridged Fractal Terrain (garden banks, mud trenches, flooded drainage channel)
 * - Procedural Foliage (slope/height masked grass with wind & proximity bending)
 * - Ocean Wave Spectrum (flooded gutter, backyard birdbath & ritual shrine basin)
 * - Ancient Mosquito Shrine with carved monoliths, ritual flames, Ray-Marched incense,
 *   God Rays through shrine cracks, and the Mosquito Shaman!
 */
export class Act2Pilgrimage {
  constructor(pipeline) {
    this.pipeline = pipeline;
    this.group = new THREE.Group();
    this.group.name = 'Act2Pilgrimage';

    this.shrineCenter = new THREE.Vector3(0, 0.25, -32);
    this.shamanPos = new THREE.Vector3(0, 2.35, -32);
    this.returnPortalPos = new THREE.Vector3(0, 2.6, 28);
    this.pathogenGranted = false;

    this._buildTerrainAndFoliage();
    this._buildWaterAndDrains();
    this._buildAncientShrine();
    this._buildReturnHouseSilhouette();
    this._buildLighting();
  }

  _buildTerrainAndFoliage() {
    const terrain = this.pipeline.modules.ridgedTerrain;
    const foliage = this.pipeline.modules.proceduralFoliage;
    this.group.add(terrain.build());
    this.group.add(foliage.build(terrain));
  }

  _buildWaterAndDrains() {
    const ocean = this.pipeline.modules.oceanWaves;
    const pbr = this.pipeline.modules.pbrMaterials;

    // Flooded drainage gutter & street water plane running from house to shrine
    const drainWater = ocean.createWaterSurface({
      width: 34,
      depth: 64,
      segments: 56,
      ritualGlow: 0.08,
      shallowColor: 0x1a3e4d
    });
    drainWater.position.set(0, -0.58, -4);
    this.group.add(drainWater);

    // Backyard weathered stone birdbath midway along the pilgrimage
    const stone = pbr.createStoneMaterial(0x6c7278);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.1, 14), stone);
    pedestal.position.set(-7.5, 0.6, 4);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.15, 0.45, 20), stone);
    basin.position.set(-7.5, 1.75, 4);
    const birdWater = ocean.createWaterSurface({
      width: 2.6,
      depth: 2.6,
      segments: 20,
      ritualGlow: 0.05,
      shallowColor: 0x2d5b6e
    });
    birdWater.position.set(-7.5, 1.94, 4);
    this.group.add(pedestal, basin, birdWater);

    // Glowing Ritual Basin surrounding the Ancient Mosquito Shrine
    const ritualBasin = ocean.createWaterSurface({
      width: 20,
      depth: 20,
      segments: 48,
      ritualGlow: 0.85,
      shallowColor: 0x155b48
    });
    ritualBasin.position.set(0, -0.32, -32);
    this.group.add(ritualBasin);
  }

  _buildAncientShrine() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const vapor = this.pipeline.modules.rayMarchedVapor;
    const godRays = this.pipeline.modules.godRays;
    const stone = pbr.createStoneMaterial(0x4b5358);

    const shrineGroup = new THREE.Group();
    shrineGroup.position.copy(this.shrineCenter);

    // Central carved altar dais
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.9, 12), stone);
    dais.position.y = 0.25;
    dais.receiveShadow = true;
    shrineGroup.add(dais);

    // Ring of 6 towering ancient mossy monoliths + glowing ritual braziers
    this.ritualFlames = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const r = 6.2;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2 + (i % 2) * 1.4, 1.1), stone);
      pillar.position.set(px, 2.8, pz);
      pillar.rotation.y = -a;
      pillar.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
      pillar.castShadow = true;
      shrineGroup.add(pillar);

      // Ritual flame core (bright highlight -> triggers Anamorphic Lens streak!)
      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        new THREE.MeshBasicMaterial({ color: 0x6dffb3 })
      );
      flame.position.set(px * 0.72, 1.45, pz * 0.72);
      shrineGroup.add(flame);
      this.ritualFlames.push(flame);

      // Ray-marched ritual incense smoke rising from alternating braziers
      if (i % 2 === 0) {
        const incense = vapor.createVaporVolume({
          radius: 0.75,
          height: 3.4,
          color: 0x52e8a0,
          density: 0.72,
          riseSpeed: 0.45
        });
        incense.position.set(px * 0.72, 3.1, pz * 0.72);
        shrineGroup.add(incense);
      }
    }

    // Crepuscular God Rays piercing down into the shrine altar
    for (let i = 0; i < 3; i++) {
      const shaft = godRays.createShaft({
        width: 2.4,
        length: 13.5,
        color: 0x72ffb8,
        opacity: 0.14
      });
      shaft.position.set((i - 1) * 2.2, 11.5, -1.5);
      shaft.rotation.z = (i - 1) * 0.14;
      shrineGroup.add(shaft);
    }

    // The Mosquito Shaman (ancient glowing sage floating above the altar)
    this.shamanGroup = new THREE.Group();
    this.shamanGroup.position.set(0, 2.1, 0);

    const shamanBodyMat = pbr.createChitinMaterial(0x162922);
    const shamanCloak = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.65, 12), shamanBodyMat);
    shamanCloak.position.y = -0.35;
    const shamanHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), shamanBodyMat);
    shamanHead.position.y = 0.65;

    // Glowing emerald eyes & ancient pathogen chalice/orb
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x64ffb2 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glowMat);
    eyeL.position.set(-0.12, 0.7, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;

    this.pathogenOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 2), glowMat);
    this.pathogenOrb.position.set(0, 0.25, 0.85);

    const shamanLight = new THREE.PointLight(0x48f59b, 5.5, 18, 1.6);
    shamanLight.position.set(0, 0.6, 0.85);

    this.shamanGroup.add(shamanCloak, shamanHead, eyeL, eyeR, this.pathogenOrb, shamanLight);
    shrineGroup.add(this.shamanGroup);

    this.group.add(shrineGroup);
  }

  _buildReturnHouseSilhouette() {
    // Suburban house exterior silhouette behind the player at z = +31
    const houseMat = new THREE.MeshStandardMaterial({ color: 0x262830, roughness: 0.9 });
    const house = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 8), houseMat);
    house.position.set(0, 3.8, 33);
    this.group.add(house);

    // Warm lit return window beacon
    this.returnBeacon = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xffb866, transparent: true, opacity: 0.75 })
    );
    this.returnBeacon.position.set(0, 2.8, 28.9);
    this.group.add(this.returnBeacon);
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0x6b7fa8, 0x1a261f, 0.82);
    const twilightSun = new THREE.DirectionalLight(0xff985a, 1.9);
    twilightSun.position.set(22, 18, -42);
    twilightSun.castShadow = true;
    twilightSun.shadow.mapSize.set(1024, 1024);
    this.group.add(hemi, twilightSun);
  }

  update(dt, elapsed) {
    if (this.shamanGroup) {
      this.shamanGroup.position.y = 2.1 + Math.sin(elapsed * 2.0) * 0.22;
      this.pathogenOrb.rotation.y += dt * 1.4;
      this.pathogenOrb.rotation.x += dt * 0.8;
    }
    for (let i = 0; i < this.ritualFlames.length; i++) {
      const f = this.ritualFlames[i];
      f.rotation.y += dt * 2.5;
      const s = 0.88 + Math.sin(elapsed * 7.5 + i * 1.3) * 0.16;
      f.scale.set(s, s * 1.35, s);
    }
  }
}
