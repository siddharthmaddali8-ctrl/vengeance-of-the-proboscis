import * as THREE from 'three';

/**
 * Act II – The Pilgrimage (Ancient Mosquito Shrine)
 * Sprawling atmospheric outdoor expanse combining:
 * - Ridged Fractal Terrain & realistic multi-blade Procedural Foliage + Marsh Reeds
 * - Ocean Wave Spectrum (flooded gutter, backyard birdbath & glowing ritual shrine basin)
 * - 3 Ancient Lore Waystones along the journey + mossy garden boulders & spore mushrooms
 * - Ancient Mosquito Shrine with carved monoliths, ritual flames, Ray-Marched incense,
 *   God Rays through shrine cracks, and Elder Vexis (the Mosquito Shaman).
 */
export class Act2Pilgrimage {
  constructor(pipeline) {
    this.pipeline = pipeline;
    this.group = new THREE.Group();
    this.group.name = 'Act2Pilgrimage';

    this.shrineCenter = new THREE.Vector3(0, 0.25, -32);
    this.shamanPos = new THREE.Vector3(0, 2.35, -32);
    this.returnPortalPos = new THREE.Vector3(0, 2.8, 28);
    this.pathogenGranted = false;

    this.waystones = [
      { id: 'waystone1', pos: new THREE.Vector3(3.2, 0.8, 15.0), discovered: false, ring: null },
      { id: 'waystone2', pos: new THREE.Vector3(-7.5, 2.2, 4.0), discovered: false, ring: null },
      { id: 'waystone3', pos: new THREE.Vector3(1.5, 1.1, -17.5), discovered: false, ring: null }
    ];

    this._buildTerrainAndFoliage();
    this._buildWaterAndDrains();
    this._buildLoreWaystonesAndProps();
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

    // Flooded drainage gutter & street water plane
    const drainWater = ocean.createWaterSurface({
      width: 34,
      depth: 64,
      segments: 56,
      ritualGlow: 0.08,
      shallowColor: 0x1e4a5c
    });
    drainWater.position.set(0, -0.58, -4);
    this.group.add(drainWater);

    // Backyard weathered stone birdbath midway along the pilgrimage
    const stone = pbr.createStoneMaterial(0x788088);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.1, 14), stone);
    pedestal.position.set(-7.5, 0.6, 4);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.15, 0.45, 20), stone);
    basin.position.set(-7.5, 1.75, 4);
    const birdWater = ocean.createWaterSurface({
      width: 2.6,
      depth: 2.6,
      segments: 20,
      ritualGlow: 0.08,
      shallowColor: 0x2f6378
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

  _buildLoreWaystonesAndProps() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const terrain = this.pipeline.modules.ridgedTerrain;
    const stone = pbr.createStoneMaterial(0x555e64);
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x6dffb3 });

    // 3 Carved Ancient Waystones with glowing emerald runes along the pilgrimage
    for (const ws of this.waystones) {
      const groundY = Math.max(-0.4, terrain.sampleHeight(ws.pos.x, ws.pos.z));
      const stele = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.85, 0.34), stone);
      stele.position.set(ws.pos.x, groundY + 0.8, ws.pos.z);
      stele.rotation.y = 0.35;
      stele.castShadow = true;

      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeMat);
      rune.position.set(ws.pos.x, groundY + 1.95, ws.pos.z);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.68, 24),
        new THREE.MeshBasicMaterial({ color: 0x64ffb2, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      ring.position.set(ws.pos.x, groundY + 1.95, ws.pos.z);
      ws.pos.y = groundY + 1.8;
      ws.ring = ring;
      ws.rune = rune;

      const glow = new THREE.PointLight(0x48f59b, 2.2, 8.5, 1.8);
      glow.position.copy(rune.position);

      this.group.add(stele, rune, ring, glow);
    }

    // Scattered mossy garden rocks & glowing bioluminescent mushrooms near the shrine
    const rockGeo = new THREE.DodecahedronGeometry(0.65, 1);
    const capMat = new THREE.MeshBasicMaterial({ color: 0x52f2a0 });
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const r = 10 + (i % 5) * 4.2;
      const rx = Math.cos(angle) * r;
      const rz = -12 + Math.sin(angle) * r * 1.4;
      const ry = terrain.sampleHeight(rx, rz);
      if (ry < -0.4) continue;

      const rock = new THREE.Mesh(rockGeo, stone);
      rock.position.set(rx, ry + 0.15, rz);
      rock.scale.set(0.8 + (i % 3) * 0.5, 0.55 + (i % 2) * 0.35, 0.9 + (i % 4) * 0.3);
      rock.rotation.set(i * 0.4, i * 1.1, 0);
      this.group.add(rock);

      if (rz < -16) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
        cap.position.set(rx + 0.4, ry + 0.25, rz + 0.2);
        this.group.add(cap);
      }
    }
  }

  _buildAncientShrine() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const vapor = this.pipeline.modules.rayMarchedVapor;
    const godRays = this.pipeline.modules.godRays;
    const stone = pbr.createStoneMaterial(0x525b60);

    const shrineGroup = new THREE.Group();
    shrineGroup.position.copy(this.shrineCenter);

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.9, 12), stone);
    dais.position.y = 0.25;
    dais.receiveShadow = true;
    shrineGroup.add(dais);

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

      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        new THREE.MeshBasicMaterial({ color: 0x6dffb3 })
      );
      flame.position.set(px * 0.72, 1.45, pz * 0.72);
      shrineGroup.add(flame);
      this.ritualFlames.push(flame);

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

    // Elder Vexis — The Mosquito Shaman
    this.shamanGroup = new THREE.Group();
    this.shamanGroup.position.set(0, 2.1, 0);

    const shamanBodyMat = pbr.createChitinMaterial(0x1b332a);
    const shamanCloak = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.65, 12), shamanBodyMat);
    shamanCloak.position.y = -0.35;
    const shamanHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), shamanBodyMat);
    shamanHead.position.y = 0.65;

    const glowMat = new THREE.MeshBasicMaterial({ color: 0x64ffb2 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glowMat);
    eyeL.position.set(-0.12, 0.7, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;

    this.pathogenOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 2), glowMat);
    this.pathogenOrb.position.set(0, 0.25, 0.85);

    const shamanLight = new THREE.PointLight(0x48f59b, 6.5, 22, 1.5);
    shamanLight.position.set(0, 0.6, 0.85);

    this.shamanGroup.add(shamanCloak, shamanHead, eyeL, eyeR, this.pathogenOrb, shamanLight);
    shrineGroup.add(this.shamanGroup);

    this.group.add(shrineGroup);
  }

  _buildReturnHouseSilhouette() {
    const houseMat = new THREE.MeshStandardMaterial({ color: 0x3b3e48, roughness: 0.88 });
    const house = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 8), houseMat);
    house.position.set(0, 3.8, 33);
    this.group.add(house);

    this.returnBeacon = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xffc472, transparent: true, opacity: 0.85 })
    );
    this.returnBeacon.position.set(0, 2.8, 28.9);
    const returnLight = new THREE.PointLight(0xffb866, 4.5, 16, 1.5);
    returnLight.position.set(0, 2.8, 27.6);
    this.group.add(this.returnBeacon, returnLight);
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0x8ea6cc, 0x2a3b2c, 1.15);
    const twilightSun = new THREE.DirectionalLight(0xffaa68, 2.5);
    twilightSun.position.set(22, 20, -42);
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
    for (const ws of this.waystones) {
      if (ws.rune) ws.rune.rotation.y += dt * 1.8;
      if (ws.ring) {
        ws.ring.visible = !ws.discovered;
        ws.ring.rotation.y += dt * 1.2;
      }
    }
  }
}
