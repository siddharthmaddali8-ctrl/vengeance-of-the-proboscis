import * as THREE from 'three';

/**
 * Act I – The Scouting Phase (Suburban House)
 * Lived-in micro-scale suburban interior featuring:
 * - Worn hardwood floor & glossy wet bathroom/kitchen tiles (SSR)
 * - Countertop, hot steaming coffee mug (Ray-Marched Vapor), spilled puddle (Ocean Waves)
 * - Slatted window blinds with crepuscular God Rays & open escape window
 * - Warm lamp filament highlights (Anamorphic Lens)
 */
export class Act1House {
  constructor(pipeline) {
    this.pipeline = pipeline;
    this.group = new THREE.Group();
    this.group.name = 'Act1SuburbanHouse';
    this.openWindowPos = new THREE.Vector3(0, 3.1, -8.0);
    this.mugSteamPos = new THREE.Vector3(4.5, 2.35, -3.4);
    this.weakSpotScouted = false;
    this.windowScouted = false;

    this._buildRoom();
    this._buildFurnitureAndProps();
    this._buildWindowAndGodRays();
    this._buildLighting();
  }

  _buildRoom() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const ssr = this.pipeline.modules.ssr;

    // Living area worn wood floor
    const woodFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 17),
      pbr.createWoodMaterial(0x7c573c, 0.42)
    );
    woodFloor.rotation.x = -Math.PI / 2;
    woodFloor.position.set(-3.0, 0, 0);
    woodFloor.receiveShadow = true;
    this.group.add(woodFloor);

    // Wet kitchen / bathroom tiled zone (Glossy SSR surface)
    const wetTiles = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 17),
      pbr.createWetTileMaterial(0x8896a4)
    );
    wetTiles.rotation.x = -Math.PI / 2;
    wetTiles.position.set(5.25, 0.01, 0);
    wetTiles.receiveShadow = true;
    ssr.registerSurface(wetTiles, 0.9);
    this.group.add(wetTiles);

    // Walls (plaster interior)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.88 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x2f2d2b, roughness: 0.92 });

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 5.8;
    this.group.add(ceiling);

    // Left wall (with window cutout feeling)
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 17), wallMat);
    leftWall.position.set(-8.5, 2.9, 0);
    leftWall.receiveShadow = true;
    this.group.add(leftWall);

    // Right wall
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 17), wallMat);
    rightWall.position.set(8.5, 2.9, 0);
    rightWall.receiveShadow = true;
    this.group.add(rightWall);

    // Front wall (behind spawn)
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(17, 5.8, 0.3), wallMat);
    frontWall.position.set(0, 2.9, 8.5);
    this.group.add(frontWall);

    // Back wall with a large open window opening in the center so city & clouds are visible!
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

    const cabinetWood = pbr.createWoodMaterial(0x4f3320, 0.55);
    const glossyCounter = pbr.createWetTileMaterial(0x47505a);
    const metal = pbr.createMetalMaterial(0xa4adb8, 0.22);

    // Kitchen Countertop along right side
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.65, 9.2), cabinetWood);
    counterBase.position.set(6.8, 0.825, -1.8);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 9.4), glossyCounter);
    counterTop.position.set(6.75, 1.72, -1.8);
    counterTop.receiveShadow = true;
    ssr.registerSurface(counterTop, 0.85);
    this.group.add(counterBase, counterTop);

    // Hot Ceramic Coffee Mug + Ray-Marched Steam
    const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xd9d2c5, roughness: 0.2, clearcoat: 0.8 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.34, 18), mugMat);
    mug.position.set(5.9, 1.96, -3.4);
    mug.castShadow = true;
    this.group.add(mug);

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d110a, roughness: 0.1 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(5.9, 2.11, -3.4);
    this.group.add(coffee);

    const steam = vapor.createVaporVolume({
      radius: 0.52,
      height: 1.8,
      color: 0xe2eaf2,
      density: 0.78,
      riseSpeed: 0.55
    });
    steam.position.set(5.9, 2.95, -3.4);
    this.group.add(steam);

    // Spilled water puddle on kitchen tiles (Ocean Wave Spectrum micro-ripples)
    const puddle = ocean.createWaterSurface({
      width: 2.8,
      depth: 2.4,
      segments: 24,
      ritualGlow: 0.0,
      shallowColor: 0x3b5868
    });
    puddle.position.set(4.1, 0.04, 1.5);
    this.group.add(puddle);

    // Kitchen Faucet
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16, Math.PI), metal);
    faucet.position.set(7.4, 2.18, -0.5);
    faucet.rotation.y = Math.PI / 2;
    this.group.add(faucet);

    // Dining Table & Warm Vintage Lamp (filament highlight for Anamorphic Lens)
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.1), pbr.createWoodMaterial(0x633f26, 0.45));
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

    // Vintage filament lamp on table
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.42, 14), metal);
    lampBase.position.set(-5.1, 1.76, -0.1);
    const filament = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffd28a })
    );
    filament.position.set(-5.1, 2.12, -0.1);
    const lampLight = new THREE.PointLight(0xffb45c, 4.2, 9.5, 1.8);
    lampLight.position.set(-5.1, 2.18, -0.1);
    lampLight.castShadow = true;
    this.group.add(lampBase, filament, lampLight);
  }

  _buildWindowAndGodRays() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const godRays = this.pipeline.modules.godRays;
    const frameWood = pbr.createWoodMaterial(0x3a281d, 0.6);

    // Window frame around open escape window (0, 3.25, -8.4)
    const sill = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 0.52), frameWood);
    sill.position.set(0, 1.92, -8.35);
    this.group.add(sill);

    // Half-drawn Venetian Blinds at top of window (leaves bottom open for escape!)
    const blindMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.65 });
    for (let i = 0; i < 7; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.04, 0.22), blindMat);
      slat.position.set(0, 4.5 - i * 0.16, -8.32);
      slat.rotation.x = 0.35;
      slat.castShadow = true;
      this.group.add(slat);
    }

    // Subtle glowing escape beacon ring at the open window
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.54, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc66e,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide
      })
    );
    exitRing.position.set(0, 2.85, -8.1);
    this.exitRing = exitRing;
    this.group.add(exitRing);

    // Occluded Crepuscular God Ray shafts pouring through window blinds into the room
    for (let i = -1; i <= 1; i++) {
      const shaft = godRays.createShaft({
        width: 1.55,
        length: 9.2,
        color: 0xffc472,
        opacity: 0.14
      });
      shaft.position.set(i * 1.45, 4.4, -8.0);
      shaft.rotation.x = -0.62;
      shaft.rotation.z = i * 0.06;
      this.group.add(shaft);
    }
  }

  _buildLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x8899bb, 0x2e231c, 0.65);
    this.sunLight = new THREE.DirectionalLight(0xffb46e, 2.4);
    this.sunLight.position.set(3.5, 7.5, -14.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 32;
    this.sunLight.shadow.camera.left = -10;
    this.sunLight.shadow.camera.right = 10;
    this.sunLight.shadow.camera.top = 10;
    this.sunLight.shadow.camera.bottom = -10;
    this.group.add(this.hemiLight, this.sunLight);
  }

  setClimaxLighting(isClimax) {
    if (isClimax) {
      this.sunLight.color.setHex(0xd94c3d);
      this.sunLight.intensity = 1.9;
      this.hemiLight.intensity = 0.42;
    } else {
      this.sunLight.color.setHex(0xffb46e);
      this.sunLight.intensity = 2.4;
      this.hemiLight.intensity = 0.65;
    }
  }

  update(dt, elapsed) {
    if (this.exitRing) {
      const s = 1.0 + Math.sin(elapsed * 3.0) * 0.08;
      this.exitRing.scale.set(s, s, 1);
    }
  }
}
