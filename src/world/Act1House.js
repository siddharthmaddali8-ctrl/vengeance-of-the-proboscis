import * as THREE from 'three';

/**
 * Act I – The Scouting Phase (Suburban House)
 * Bright, sunlit, lived-in micro-scale suburban interior featuring:
 * - Warm eggshell plaster walls, sunlit oak floor & glossy wet kitchen tiles (SSR)
 * - Countertop, hot steaming coffee mug (Ray-Marched Vapor), spilled puddle (Ocean Waves)
 * - Lyra's Memorial Spot (lore trigger) & Arthur Vance's Open Journal Note (lore trigger)
 * - Slatted window blinds with crepuscular God Rays & open escape window
 */
export class Act1House {
  constructor(pipeline) {
    this.pipeline = pipeline;
    this.group = new THREE.Group();
    this.group.name = 'Act1SuburbanHouse';

    this.openWindowPos = new THREE.Vector3(0, 3.1, -8.0);
    this.lyraMemorialPos = new THREE.Vector3(5.9, 1.85, -2.1);
    this.journalPos = new THREE.Vector3(-3.6, 1.62, 0.7);

    this.lyraVisited = false;
    this.journalRead = false;
    this.wristScouted = false;
    this.neckScouted = false;

    this._buildRoom();
    this._buildFurnitureAndProps();
    this._buildWindowAndGodRays();
    this._buildLighting();
  }

  _buildRoom() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const ssr = this.pipeline.modules.ssr;

    // Sunlit oak hardwood living floor
    const woodFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 17),
      pbr.createWoodMaterial(0xa87c54, 0.44)
    );
    woodFloor.rotation.x = -Math.PI / 2;
    woodFloor.position.set(-3.0, 0, 0);
    woodFloor.receiveShadow = true;
    this.group.add(woodFloor);

    // Bright glossy kitchen / bathroom tiled zone (SSR surface)
    const wetTiles = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 17),
      pbr.createWetTileMaterial(0xc4ced8)
    );
    wetTiles.rotation.x = -Math.PI / 2;
    wetTiles.position.set(5.25, 0.01, 0);
    wetTiles.receiveShadow = true;
    ssr.registerSurface(wetTiles, 0.9);
    this.group.add(wetTiles);

    // Warm sunlit cream/eggshell plaster walls & bright ceiling
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd6ccbc, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xeee8dc, roughness: 0.65 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xeae4d8, roughness: 0.9 });

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 5.8;
    this.group.add(ceiling);

    // Left wall + baseboard + framed picture
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 17), wallMat);
    leftWall.position.set(-8.5, 2.9, 0);
    leftWall.receiveShadow = true;
    const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 17), trimMat);
    leftBaseboard.position.set(-8.46, 0.14, 0);
    this.group.add(leftWall, leftBaseboard);

    // Right wall + kitchen tiled backsplash
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 17), wallMat);
    rightWall.position.set(8.5, 2.9, 0);
    rightWall.receiveShadow = true;
    const backsplash = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 9.4), pbr.createWetTileMaterial(0xdde4ec));
    backsplash.position.set(8.3, 2.6, -1.8);
    this.group.add(rightWall, backsplash);

    // Front wall (behind spawn)
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(17, 5.8, 0.3), wallMat);
    frontWall.position.set(0, 2.9, 8.5);
    this.group.add(frontWall);

    // Back wall with large sunlit open window
    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.8, 0.3), wallMat);
    backWallLeft.position.set(-5.4, 2.9, -8.5);
    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.8, 0.3), wallMat);
    backWallRight.position.set(5.4, 2.9, -8.5);
    const backWallBottom = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.9, 0.3), wallMat);
    backWallBottom.position.set(0, 0.95, -8.5);
    const backWallTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 0.3), wallMat);
    backWallTop.position.set(0, 5.2, -8.5);
    this.group.add(backWallLeft, backWallRight, backWallBottom, backWallTop);
  }

  _buildFurnitureAndProps() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const ssr = this.pipeline.modules.ssr;
    const vapor = this.pipeline.modules.rayMarchedVapor;
    const ocean = this.pipeline.modules.oceanWaves;

    const cabinetWood = pbr.createWoodMaterial(0x7c5336, 0.5);
    const glossyCounter = pbr.createWetTileMaterial(0x7d8894);
    const metal = pbr.createMetalMaterial(0xc0c8d2, 0.22);

    // Kitchen Countertop along right side
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.65, 9.2), cabinetWood);
    counterBase.position.set(6.8, 0.825, -1.8);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 9.4), glossyCounter);
    counterTop.position.set(6.75, 1.72, -1.8);
    counterTop.receiveShadow = true;
    ssr.registerSurface(counterTop, 0.88);
    this.group.add(counterBase, counterTop);

    // Upper kitchen wall cabinets
    const upperCab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 8.6), cabinetWood);
    upperCab.position.set(7.75, 4.45, -1.8);
    upperCab.castShadow = true;
    this.group.add(upperCab);

    // Hot Ceramic Coffee Mug + Ray-Marched Steam
    const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xf0eae0, roughness: 0.18, clearcoat: 0.85 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.34, 18), mugMat);
    mug.position.set(5.9, 1.96, -3.4);
    mug.castShadow = true;
    this.group.add(mug);

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 16),
      new THREE.MeshStandardMaterial({ color: 0x2a180e, roughness: 0.1 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(5.9, 2.11, -3.4);
    this.group.add(coffee);

    const steam = vapor.createVaporVolume({
      radius: 0.52,
      height: 1.8,
      color: 0xeaf2f8,
      density: 0.78,
      riseSpeed: 0.55
    });
    steam.position.set(5.9, 2.95, -3.4);
    this.group.add(steam);

    // Lyra's Memorial Spot on the granite counter (crimson smudge + glowing memory beacon)
    const smudge = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0x8f1d24, roughness: 0.35 })
    );
    smudge.rotation.x = -Math.PI / 2;
    smudge.position.set(5.9, 1.80, -2.1);
    this.lyraBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.20, 0.25, 24),
      new THREE.MeshBasicMaterial({ color: 0xff6b78, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    this.lyraBeacon.rotation.x = -Math.PI / 2;
    this.lyraBeacon.position.set(5.9, 1.82, -2.1);
    this.group.add(smudge, this.lyraBeacon);

    // Spilled water puddle on kitchen tiles (Ocean Wave Spectrum)
    const puddle = ocean.createWaterSurface({
      width: 2.8,
      depth: 2.4,
      segments: 24,
      ritualGlow: 0.0,
      shallowColor: 0x5c8094
    });
    puddle.position.set(4.1, 0.04, 1.5);
    this.group.add(puddle);

    // Kitchen Faucet
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16, Math.PI), metal);
    faucet.position.set(7.4, 2.18, -0.5);
    faucet.rotation.y = Math.PI / 2;
    this.group.add(faucet);

    // Dining Table + Arthur Vance's Insomnia Journal Note + Vintage Lamp
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.1), pbr.createWoodMaterial(0x885c3b, 0.42));
    tableTop.position.set(-4.2, 1.48, 0.4);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    this.group.add(tableTop);

    for (const dx of [-1.45, 1.45]) {
      for (const dz of [-0.85, 0.85]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.45, 8), cabinetWood);
        leg.position.set(-4.2 + dx, 0.725, 0.4 + dz);
        leg.castShadow = true;
        this.group.add(leg);
      }
    }

    // Arthur's open journal page on the table (Lore Relic)
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.02, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.75 })
    );
    paper.position.set(-3.6, 1.56, 0.7);
    paper.rotation.y = 0.25;
    this.journalBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.29, 24),
      new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    this.journalBeacon.rotation.x = -Math.PI / 2;
    this.journalBeacon.position.set(-3.6, 1.58, 0.7);
    this.group.add(paper, this.journalBeacon);

    // Vintage filament lamp on table
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.42, 14), metal);
    lampBase.position.set(-5.1, 1.76, -0.1);
    const filament = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe0a3 })
    );
    filament.position.set(-5.1, 2.12, -0.1);
    const lampLight = new THREE.PointLight(0xffca80, 5.5, 13.0, 1.5);
    lampLight.position.set(-5.1, 2.18, -0.1);
    lampLight.castShadow = true;
    this.group.add(lampBase, filament, lampLight);
  }

  _buildWindowAndGodRays() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const godRays = this.pipeline.modules.godRays;
    const frameWood = pbr.createWoodMaterial(0x5c402c, 0.55);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 0.52), frameWood);
    sill.position.set(0, 1.92, -8.35);
    this.group.add(sill);

    // Half-drawn Venetian Blinds
    const blindMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.55 });
    for (let i = 0; i < 7; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.04, 0.22), blindMat);
      slat.position.set(0, 4.5 - i * 0.16, -8.32);
      slat.rotation.x = 0.35;
      slat.castShadow = true;
      this.group.add(slat);
    }

    // Escape beacon ring at the open window
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.56, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd27a,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      })
    );
    exitRing.position.set(0, 2.85, -8.1);
    this.exitRing = exitRing;
    this.group.add(exitRing);

    // Crepuscular God Ray shafts pouring through blinds
    for (let i = -1; i <= 1; i++) {
      const shaft = godRays.createShaft({
        width: 1.65,
        length: 9.6,
        color: 0xffcf84,
        opacity: 0.15
      });
      shaft.position.set(i * 1.45, 4.4, -8.0);
      shaft.rotation.x = -0.62;
      shaft.rotation.z = i * 0.06;
      this.group.add(shaft);
    }
  }

  _buildLighting() {
    // Bright, natural sunlit interior ambient + bounce lighting so the house & human are crisp and clear
    this.hemiLight = new THREE.HemisphereLight(0xfff1dc, 0x7c6854, 1.45);
    this.sunLight = new THREE.DirectionalLight(0xffcf94, 3.2);
    this.sunLight.position.set(3.5, 8.2, -13.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 32;
    this.sunLight.shadow.camera.left = -10;
    this.sunLight.shadow.camera.right = 10;
    this.sunLight.shadow.camera.top = 10;
    this.sunLight.shadow.camera.bottom = -10;

    // Warm overhead room fill & kitchen counter fill
    this.ceilingFill = new THREE.PointLight(0xfff0d6, 9.5, 22, 1.2);
    this.ceilingFill.position.set(0, 4.6, 0.5);

    this.kitchenFill = new THREE.PointLight(0xffe9cc, 7.5, 16, 1.3);
    this.kitchenFill.position.set(5.4, 3.8, -1.8);

    this.windowBounce = new THREE.PointLight(0xffc985, 6.5, 16, 1.4);
    this.windowBounce.position.set(0, 3.2, -6.4);

    this.group.add(this.hemiLight, this.sunLight, this.ceilingFill, this.kitchenFill, this.windowBounce);
  }

  setClimaxLighting(isClimax) {
    if (isClimax) {
      // Dramatic warm twilight-crimson lighting — moody yet clearly readable!
      this.sunLight.color.setHex(0xff6b52);
      this.sunLight.intensity = 2.6;
      this.hemiLight.intensity = 1.05;
      this.ceilingFill.color.setHex(0xffc5a8);
      this.ceilingFill.intensity = 6.5;
      this.kitchenFill.intensity = 5.0;
    } else {
      this.sunLight.color.setHex(0xffcf94);
      this.sunLight.intensity = 3.2;
      this.hemiLight.intensity = 1.45;
      this.ceilingFill.color.setHex(0xfff0d6);
      this.ceilingFill.intensity = 9.5;
      this.kitchenFill.intensity = 7.5;
    }
  }

  update(dt, elapsed) {
    const pulse = 1.0 + Math.sin(elapsed * 3.4) * 0.12;
    if (this.exitRing) this.exitRing.scale.set(pulse, pulse, 1);
    if (this.lyraBeacon) {
      this.lyraBeacon.visible = !this.lyraVisited;
      this.lyraBeacon.scale.set(pulse, pulse, 1);
    }
    if (this.journalBeacon) {
      this.journalBeacon.visible = !this.journalRead;
      this.journalBeacon.scale.set(pulse, pulse, 1);
    }
  }
}
