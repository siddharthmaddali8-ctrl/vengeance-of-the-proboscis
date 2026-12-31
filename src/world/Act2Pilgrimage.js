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

      this.group.add(stele, rune, ring);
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

    // Elder Vexis — Giant Ancient Mosquito Shaman (unmistakable mosquito anatomy!)
    this.shamanGroup = new THREE.Group();
    this.shamanGroup.position.set(0, 2.35, 0);

    const shamanChitin = pbr.createChitinMaterial(0x1b2b22);
    const shamanBandMat = new THREE.MeshStandardMaterial({
      color: 0x35e898,
      emissive: new THREE.Color(0x28d684),
      emissiveIntensity: 1.4,
      roughness: 0.3
    });
    const shamanWingMat = pbr.createWingMaterial();
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.72 });

    // Hunched Mosquito Thorax
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), shamanChitin);
    thorax.scale.set(0.85, 0.95, 1.38);
    thorax.position.set(0, 0.12, 0.05);
    this.shamanGroup.add(thorax);

    // Shamanic Bone Crown / Ritual Antler Crest on Thorax
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.55, 7), boneMat);
      horn.position.set(side * 0.22, 0.56, 0.05);
      horn.rotation.z = -side * 0.42;
      horn.rotation.x = -0.22;
      this.shamanGroup.add(horn);
    }

    // Curved 6-Segment Mosquito Abdomen with glowing ritual bands
    for (let s = 0; s < 6; s++) {
      const r = 0.31 * (1 - s * 0.11);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), s % 2 === 0 ? shamanChitin : shamanBandMat);
      seg.scale.set(0.78, 0.78, 1.25);
      seg.position.set(0, 0.02 - s * 0.14 - s * s * 0.018, -0.52 - s * 0.28);
      this.shamanGroup.add(seg);
    }

    // Mosquito Head + Oversized Glowing Emerald Compound Eyes + Feathered Antennae
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), shamanChitin);
    head.position.set(0, 0.22, 0.72);
    this.shamanGroup.add(head);

    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0x6dffb3 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), eyeGlowMat);
    eyeL.scale.set(0.85, 1.1, 1.05);
    eyeL.position.set(-0.17, 0.28, 0.86);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.17;
    this.shamanGroup.add(eyeL, eyeR);

    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.024, 0.78, 6), shamanChitin);
      ant.position.set(side * 0.24, 0.56, 1.02);
      ant.rotation.x = 0.65;
      ant.rotation.z = -side * 0.45;
      this.shamanGroup.add(ant);
    }

    // Ornate Emerald-Glowing Ceremonial Proboscis (Long Needle Stinger)
    const probGeo = new THREE.CylinderGeometry(0.016, 0.055, 1.45, 10);
    probGeo.rotateX(Math.PI / 2);
    const proboscis = new THREE.Mesh(probGeo, shamanBandMat);
    proboscis.position.set(0, -0.02, 1.48);
    proboscis.rotation.x = 0.28;
    this.shamanGroup.add(proboscis);

    // 4 Translucent Veined Mosquito Wings (Left & Right Pivots for Animated Flapping)
    const wingGeo = new THREE.PlaneGeometry(2.1, 0.72);
    wingGeo.translate(1.05, 0, 0);
    this.shamanWingL = new THREE.Group();
    this.shamanWingL.position.set(-0.24, 0.42, 0.05);
    const wL1 = new THREE.Mesh(wingGeo, shamanWingMat);
    wL1.rotation.x = -Math.PI / 2;
    wL1.scale.x = -1;
    const wL2 = wL1.clone();
    wL2.scale.set(-0.78, 0.78, 0.78);
    wL2.position.z = -0.32;
    this.shamanWingL.add(wL1, wL2);

    this.shamanWingR = new THREE.Group();
    this.shamanWingR.position.set(0.24, 0.42, 0.05);
    const wR1 = new THREE.Mesh(wingGeo, shamanWingMat);
    wR1.rotation.x = -Math.PI / 2;
    const wR2 = wR1.clone();
    wR2.scale.set(0.78, 0.78, 0.78);
    wR2.position.z = -0.32;
    this.shamanWingR.add(wR1, wR2);
    this.shamanGroup.add(this.shamanWingL, this.shamanWingR);

    // 6 Long Spindly Jointed Mosquito Legs (Femur + Tibia)
    for (const side of [-1, 1]) {
      for (let l = 0; l < 3; l++) {
        const legGroup = new THREE.Group();
        legGroup.position.set(side * 0.26, -0.14, 0.34 - l * 0.34);

        const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.92, 6), shamanChitin);
        femur.position.set(side * 0.36, -0.22, 0);
        femur.rotation.z = side * 0.95;

        const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.01, 1.25, 6), shamanChitin);
        tibia.position.set(side * 0.72, -0.92, -l * 0.12);
        tibia.rotation.z = -side * 0.18;

        legGroup.add(femur, tibia);
        this.shamanGroup.add(legGroup);
      }
    }

    // Hovering Ancient Pathogen Orb held beneath his forelegs
    this.pathogenOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.30, 2), eyeGlowMat);
    this.pathogenOrb.position.set(0, -0.68, 1.15);

    const shamanLight = new THREE.PointLight(0x48f59b, 6.8, 24, 1.5);
    shamanLight.position.set(0, 0.4, 1.2);

    this.shamanGroup.add(this.pathogenOrb, shamanLight);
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
      this.shamanGroup.position.y = 2.35 + Math.sin(elapsed * 2.1) * 0.22;
      if (this.shamanWingL && this.shamanWingR) {
        const flap = Math.sin(elapsed * 18.0) * 0.42;
        this.shamanWingL.rotation.z = -flap;
        this.shamanWingR.rotation.z = flap;
      }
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
