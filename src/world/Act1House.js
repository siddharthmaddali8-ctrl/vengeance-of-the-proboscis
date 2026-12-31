import * as THREE from 'three';

/**
 * Act I – The Scouting Phase (Realistic Lived-In Suburban House)
 * Rich architectural & domestic interior featuring:
 * - Crown molding, wainscoting trim, baseboards, woven living rug & subway-tiled kitchen
 * - Veined marble countertop, shaker cabinets w/ brass handles, recessed stainless sink,
 *   refrigerator, microwave w/ digital clock, cutting board & knife, pendant lamps
 * - Dining table with 4 sculpted chairs, sofa w/ cushions, bookshelf w/ books, framed wall art,
 *   potted houseplant, wall clock, pleated curtains + Venetian blinds w/ God Rays
 * - Lyra's tragic crushed body & crimson memorial beside the steaming coffee mug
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

    this._buildArchitecture();
    this._buildRealisticKitchen();
    this._buildLivingAndDining();
    this._buildWindowCurtainsAndGodRays();
    this._buildLighting();
  }

  _buildArchitecture() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const ssr = this.pipeline.modules.ssr;
    const tex = this.pipeline.textures;

    // Sunlit oak hardwood living floor
    const woodFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 17),
      pbr.createWoodMaterial(0xa87c54, 0.42)
    );
    woodFloor.rotation.x = -Math.PI / 2;
    woodFloor.position.set(-2.9, 0, 0);
    woodFloor.receiveShadow = true;
    this.group.add(woodFloor);

    // Woven living/dining area rug
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 5.2),
      new THREE.MeshStandardMaterial({ map: tex.rugMap, roughness: 0.94 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-3.8, 0.015, 0.6);
    rug.receiveShadow = true;
    this.group.add(rug);

    // Glossy ceramic tiled kitchen floor (SSR surface)
    const wetTiles = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 17),
      pbr.createWetTileMaterial(0xd0d8e0)
    );
    wetTiles.rotation.x = -Math.PI / 2;
    wetTiles.position.set(5.3, 0.01, 0);
    wetTiles.receiveShadow = true;
    ssr.registerSurface(wetTiles, 0.9);
    this.group.add(wetTiles);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.85 });
    const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xebe5da, roughness: 0.65 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xefeae0, roughness: 0.9 });

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 5.8;
    this.group.add(ceiling);

    // Walls
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 17), wallMat);
    leftWall.position.set(-8.5, 2.9, 0);
    leftWall.receiveShadow = true;

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.8, 17), wallMat);
    rightWall.position.set(8.5, 2.9, 0);
    rightWall.receiveShadow = true;

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(17, 5.8, 0.3), wallMat);
    frontWall.position.set(0, 2.9, 8.5);

    // Back wall with recessed window opening
    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.8, 0.3), wallMat);
    backWallLeft.position.set(-5.4, 2.9, -8.5);
    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.8, 0.3), wallMat);
    backWallRight.position.set(5.4, 2.9, -8.5);
    const backWallBottom = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.9, 0.3), wallMat);
    backWallBottom.position.set(0, 0.95, -8.5);
    const backWallTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 0.3), wallMat);
    backWallTop.position.set(0, 5.2, -8.5);

    this.group.add(leftWall, rightWall, frontWall, backWallLeft, backWallRight, backWallBottom, backWallTop);

    // Architectural Trim: Crown molding, chair rails & baseboards
    const crownL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 17), wainscotMat);
    crownL.position.set(-8.3, 5.68, 0);
    const crownR = crownL.clone(); crownR.position.x = 8.3;
    const crownB = new THREE.Mesh(new THREE.BoxGeometry(17, 0.22, 0.24), wainscotMat);
    crownB.position.set(0, 5.68, -8.3);

    const wainscotL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 17), wainscotMat);
    wainscotL.position.set(-8.32, 0.68, 0);
    const chairRailL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 17), wainscotMat);
    chairRailL.position.set(-8.3, 1.38, 0);

    // Subway tiled kitchen backsplash
    const backsplash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 9.6), pbr.createWetTileMaterial(0xe6ecf2));
    backsplash.position.set(8.32, 2.65, -1.6);

    this.group.add(crownL, crownR, crownB, wainscotL, chairRailL, backsplash);
  }

  _buildRealisticKitchen() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const ssr = this.pipeline.modules.ssr;
    const vapor = this.pipeline.modules.rayMarchedVapor;
    const ocean = this.pipeline.modules.oceanWaves;
    const tex = this.pipeline.textures;

    const cabinetWood = pbr.createWoodMaterial(0x6d472c, 0.48);
    const brassMat = pbr.createMetalMaterial(0xd4b16a, 0.24);
    const chromeMat = pbr.createMetalMaterial(0xd0d8e0, 0.16);
    const steelMat = pbr.createMetalMaterial(0xadb6c0, 0.28);

    const marbleMat = new THREE.MeshPhysicalMaterial({
      map: tex.marbleMap,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08
    });

    // Lower shaker cabinets + doors + brass pulls
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.66, 9.4), cabinetWood);
    counterBase.position.set(6.9, 0.83, -1.6);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;
    this.group.add(counterBase);

    for (let d = 0; d < 6; d++) {
      const z = -5.4 + d * 1.52;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 1.36), pbr.createWoodMaterial(0x7c5334, 0.45));
      door.position.set(5.70, 0.84, z);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), brassMat);
      handle.position.set(5.63, 1.15, z + 0.48);
      this.group.add(door, handle);
    }

    // Veined Marble Countertop (Glossy SSR)
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 9.6), marbleMat);
    counterTop.position.set(6.8, 1.73, -1.6);
    counterTop.receiveShadow = true;
    ssr.registerSurface(counterTop, 0.9);
    this.group.add(counterTop);

    // Upper wall cabinets with framed doors
    const upperCab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.45, 7.2), cabinetWood);
    upperCab.position.set(7.8, 4.45, -2.5);
    upperCab.castShadow = true;
    this.group.add(upperCab);

    for (let d = 0; d < 4; d++) {
      const z = -5.2 + d * 1.75;
      const uDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 1.56), pbr.createWoodMaterial(0x7c5334, 0.45));
      uDoor.position.set(7.24, 4.45, z);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), brassMat);
      knob.position.set(7.18, 3.98, z + 0.56);
      this.group.add(uDoor, knob);
    }

    // Stainless Steel Double-Door Refrigerator at the far end of the counter
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.1, 2.2), steelMat);
    fridge.position.set(6.95, 2.05, 4.4);
    fridge.castShadow = true;
    const fridgeSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 4.08, 0.04), new THREE.MeshStandardMaterial({ color: 0x22262c }));
    fridgeSeam.position.set(5.83, 2.05, 4.4);
    const fHandle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), chromeMat);
    fHandle1.position.set(5.76, 2.45, 4.22);
    const fHandle2 = fHandle1.clone(); fHandle2.position.z = 4.58;
    this.group.add(fridge, fridgeSeam, fHandle1, fHandle2);

    // Microwave oven with glowing digital clock on counter
    const micro = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 1.35), new THREE.MeshStandardMaterial({ color: 0x2a2e34, roughness: 0.35, metalness: 0.6 }));
    micro.position.set(7.25, 2.11, -5.2);
    const microGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.42), new THREE.MeshPhysicalMaterial({ color: 0x101418, roughness: 0.1, clearcoat: 1 }));
    microGlass.rotation.y = -Math.PI / 2;
    microGlass.position.set(6.77, 2.12, -5.32);
    const microClock = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), new THREE.MeshBasicMaterial({ color: 0x48f59b }));
    microClock.rotation.y = -Math.PI / 2;
    microClock.position.set(6.77, 2.22, -4.74);
    this.group.add(micro, microGlass, microClock);

    // Stainless Steel Sink Basin + Gooseneck Chrome Faucet
    const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 1.65), steelMat);
    sinkBasin.position.set(6.9, 1.79, -0.35);
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 8, 18, Math.PI), chromeMat);
    faucet.position.set(7.55, 2.18, -0.35);
    faucet.rotation.y = Math.PI / 2;
    const faucetBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.4, 10), chromeMat);
    faucetBase.position.set(7.55, 1.98, -0.07);
    this.group.add(sinkBasin, faucet, faucetBase);

    // Wooden Cutting Board + Chef Knife + Fresh Lemons
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 1.05), pbr.createWoodMaterial(0x9a6d43, 0.55));
    board.position.set(6.4, 1.82, 1.35);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.55), chromeMat);
    blade.position.set(6.55, 1.86, 1.25);
    blade.rotation.y = 0.3;
    const lemonMat = new THREE.MeshStandardMaterial({ color: 0xf2d144, roughness: 0.45 });
    const lemon1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), lemonMat);
    lemon1.scale.set(1.25, 0.9, 0.9);
    lemon1.position.set(6.25, 1.92, 1.62);
    this.group.add(board, blade, lemon1);

    // Hot Ceramic Coffee Mug + Ray-Marched Steam
    const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xf5f0e6, roughness: 0.18, clearcoat: 0.85 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.34, 18), mugMat);
    mug.position.set(5.9, 1.97, -3.4);
    mug.castShadow = true;
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 14, Math.PI), mugMat);
    mugHandle.position.set(5.73, 1.97, -3.4);
    mugHandle.rotation.z = Math.PI / 2;

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 16),
      new THREE.MeshStandardMaterial({ color: 0x2a180e, roughness: 0.1 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(5.9, 2.13, -3.4);
    this.group.add(mug, mugHandle, coffee);

    const steam = vapor.createVaporVolume({
      radius: 0.52,
      height: 1.8,
      color: 0xeaf2f8,
      density: 0.78,
      riseSpeed: 0.55
    });
    steam.position.set(5.9, 2.95, -3.4);
    this.group.add(steam);

    // Lyra's Tragic Crushed Body & Crimson Memorial on the granite counter
    const smudge = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 18),
      new THREE.MeshStandardMaterial({ color: 0x8f1a22, roughness: 0.25 })
    );
    smudge.rotation.x = -Math.PI / 2;
    smudge.position.set(5.9, 1.805, -2.1);

    this.lyraCorpse = new THREE.Group();
    this.lyraCorpse.position.set(5.9, 1.815, -2.1);
    const deadBody = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshStandardMaterial({ color: 0x261a16 }));
    deadBody.scale.set(1.3, 0.28, 2.0);
    const brokenWing1 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), pbr.createWingMaterial());
    brokenWing1.rotation.set(-Math.PI / 2, 0, 0.4);
    brokenWing1.position.set(-0.08, 0.01, 0.02);
    const brokenWing2 = brokenWing1.clone();
    brokenWing2.position.set(0.09, 0.01, -0.04);
    brokenWing2.rotation.z = -0.8;
    this.lyraCorpse.add(deadBody, brokenWing1, brokenWing2);

    this.lyraBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.27, 24),
      new THREE.MeshBasicMaterial({ color: 0xff6b78, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    this.lyraBeacon.rotation.x = -Math.PI / 2;
    this.lyraBeacon.position.set(5.9, 1.82, -2.1);
    this.group.add(smudge, this.lyraCorpse, this.lyraBeacon);

    // Two Hanging Warm Brass Kitchen Pendant Lamps
    for (const pz of [-3.4, -0.2]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.7, 6), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
      cord.position.set(6.0, 4.95, pz);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 16, 1, true), brassMat);
      shade.position.set(6.0, 4.05, pz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe4ad }));
      bulb.position.set(6.0, 3.98, pz);
      this.group.add(cord, shade, bulb);
    }

    // Spilled water puddle on kitchen tiles (Ocean Wave Spectrum)
    const puddle = ocean.createWaterSurface({
      width: 2.6,
      depth: 2.2,
      segments: 24,
      ritualGlow: 0.0,
      shallowColor: 0x5c8094
    });
    puddle.position.set(4.1, 0.04, 1.5);
    this.group.add(puddle);
  }

  _buildLivingAndDining() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const tableWood = pbr.createWoodMaterial(0x7c5032, 0.4);
    const darkWood = pbr.createWoodMaterial(0x52341e, 0.5);
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x5e6974, roughness: 0.92 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xc28a56, roughness: 0.88 });
    const brassMat = pbr.createMetalMaterial(0xcfa85c, 0.28);

    // Sculpted Dining Table
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.1), tableWood);
    tableTop.position.set(-4.2, 1.48, 0.4);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    this.group.add(tableTop);

    for (const dx of [-1.45, 1.45]) {
      for (const dz of [-0.85, 0.85]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.042, 1.45, 10), darkWood);
        leg.position.set(-4.2 + dx, 0.725, 0.4 + dz);
        leg.castShadow = true;
        this.group.add(leg);
      }
    }

    // 4 Sculpted Dining Chairs around the table
    const chairConfigs = [
      { x: -4.2, z: -1.05, rotY: 0 },
      { x: -4.2, z: 1.85, rotY: Math.PI },
      { x: -6.25, z: 0.4, rotY: Math.PI / 2 },
      { x: -2.15, z: 0.4, rotY: -Math.PI / 2 }
    ];
    for (const cfg of chairConfigs) {
      const chair = new THREE.Group();
      chair.position.set(cfg.x, 0, cfg.z);
      chair.rotation.y = cfg.rotY;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.86), fabricMat);
      seat.position.y = 0.88;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.92, 0.08), darkWood);
      back.position.set(0, 1.38, -0.39);
      back.castShadow = true;
      chair.add(seat, back);

      for (const lx of [-0.38, 0.38]) {
        for (const lz of [-0.36, 0.36]) {
          const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.88, 6), darkWood);
          cLeg.position.set(lx, 0.44, lz);
          chair.add(cLeg);
        }
      }
      this.group.add(chair);
    }

    // Arthur's Open Insomnia Journal Note on the table
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.02, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.75 })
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

    // Vintage Brass Table Lamp with Glowing Linen Lampshade
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.20, 0.42, 16), brassMat);
    lampBase.position.set(-5.1, 1.76, -0.1);
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xf7ebd2,
      emissive: new THREE.Color(0xffbd66),
      emissiveIntensity: 0.65,
      roughness: 0.8,
      side: THREE.DoubleSide
    });
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.38, 18, 1, true), shadeMat);
    lampShade.position.set(-5.1, 2.15, -0.1);
    const filament = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe4ad }));
    filament.position.set(-5.1, 2.12, -0.1);
    const lampLight = new THREE.PointLight(0xffca80, 6.0, 15.0, 1.4);
    lampLight.position.set(-5.1, 2.18, -0.1);
    lampLight.castShadow = false;
    this.group.add(lampBase, lampShade, filament, lampLight);

    // Cozy Living Sofa with Cushions & Throw Pillows along left wall
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(-7.15, 0, 5.2);
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.78, 4.2), fabricMat);
    sofaBase.position.y = 0.45;
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 4.2), fabricMat);
    sofaBack.position.set(-0.72, 1.15, 0);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 0.36), fabricMat);
    armL.position.set(0, 0.85, -1.92);
    const armR = armL.clone(); armR.position.z = 1.92;
    const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.62), pillowMat);
    pillow1.position.set(-0.35, 1.1, -1.25);
    pillow1.rotation.z = -0.22;
    const pillow2 = pillow1.clone(); pillow2.position.z = 1.25;
    sofaGroup.add(sofaBase, sofaBack, armL, armR, pillow1, pillow2);
    this.group.add(sofaGroup);

    // Bookshelf with Colorful Hardcover Books
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.6, 2.3), darkWood);
    shelf.position.set(-7.8, 1.8, -5.6);
    shelf.castShadow = true;
    this.group.add(shelf);
    const bookColors = [0x8b2e2e, 0x2e4c73, 0x3b6944, 0xb8893c, 0x5d3d69];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 7; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.44 + (b % 3) * 0.08, 0.14),
          new THREE.MeshStandardMaterial({ color: bookColors[(row * 3 + b) % bookColors.length], roughness: 0.75 })
        );
        book.position.set(-7.58, 1.1 + row * 0.92, -6.4 + b * 0.24);
        this.group.add(book);
      }
    }

    // Framed Landscape Painting on Left Wall
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.65, 2.4), darkWood);
    frame.position.set(-8.3, 3.4, 0.4);
    const canvasArt = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x628096, roughness: 0.7 })
    );
    canvasArt.rotation.y = Math.PI / 2;
    canvasArt.position.set(-8.24, 3.4, 0.4);
    this.group.add(frame, canvasArt);

    // Potted Terracotta Houseplant near the window
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.30, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: 0xb55d3c, roughness: 0.85 })
    );
    pot.position.set(-4.6, 0.325, -7.2);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d5e34, roughness: 0.55, side: THREE.DoubleSide });
    for (let l = 0; l < 9; l++) {
      const a = (l / 9) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.95), leafMat);
      leaf.position.set(-4.6 + Math.cos(a) * 0.26, 0.95 + (l % 3) * 0.14, -7.2 + Math.sin(a) * 0.26);
      leaf.rotation.y = -a;
      leaf.rotation.x = 0.55;
      this.group.add(leaf);
    }
    this.group.add(pot);
  }

  _buildWindowCurtainsAndGodRays() {
    const pbr = this.pipeline.modules.pbrMaterials;
    const godRays = this.pipeline.modules.godRays;
    const frameWood = pbr.createWoodMaterial(0xede6da, 0.5);
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x6a727a, roughness: 0.92, side: THREE.DoubleSide });

    // Window trim & sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.14, 0.54), frameWood);
    sill.position.set(0, 1.92, -8.35);
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 0.22), frameWood);
    trimL.position.set(-2.35, 3.3, -8.32);
    const trimR = trimL.clone(); trimR.position.x = 2.35;
    this.group.add(sill, trimL, trimR);

    // Curtain rod + flanking pleated fabric curtains
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5.9, 10), pbr.createMetalMaterial(0x3a3632, 0.4));
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 4.82, -8.15);
    const curtainL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 3.4, 12), curtainMat);
    curtainL.position.set(-2.6, 3.1, -8.15);
    const curtainR = curtainL.clone(); curtainR.position.x = 2.6;
    this.group.add(rod, curtainL, curtainR);

    // Half-drawn Venetian Blinds
    const blindMat = new THREE.MeshStandardMaterial({ color: 0xf0eae0, roughness: 0.55 });
    for (let i = 0; i < 7; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.04, 0.22), blindMat);
      slat.position.set(0, 4.5 - i * 0.16, -8.32);
      slat.rotation.x = 0.35;
      slat.castShadow = true;
      this.group.add(slat);
    }

    // Escape beacon ring at the open window
    this.exitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.56, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd27a,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      })
    );
    this.exitRing.position.set(0, 2.85, -8.1);
    this.group.add(this.exitRing);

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
    this.hemiLight = new THREE.HemisphereLight(0xfff4e4, 0x917a62, 1.85);
    this.sunLight = new THREE.DirectionalLight(0xffcf94, 3.3);
    this.sunLight.position.set(3.5, 8.2, -13.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 32;
    this.sunLight.shadow.camera.left = -10;
    this.sunLight.shadow.camera.right = 10;
    this.sunLight.shadow.camera.top = 10;
    this.sunLight.shadow.camera.bottom = -10;

    this.ceilingFill = new THREE.PointLight(0xfff0d6, 12.0, 26, 1.15);
    this.ceilingFill.position.set(1.5, 4.6, -0.8);

    this.group.add(this.hemiLight, this.sunLight, this.ceilingFill);
  }

  setClimaxLighting(isClimax) {
    if (isClimax) {
      this.sunLight.color.setHex(0xff6b52);
      this.sunLight.intensity = 2.6;
      this.hemiLight.intensity = 1.2;
      this.ceilingFill.color.setHex(0xffc5a8);
      this.ceilingFill.intensity = 8.0;
    } else {
      this.sunLight.color.setHex(0xffcf94);
      this.sunLight.intensity = 3.3;
      this.hemiLight.intensity = 1.85;
      this.ceilingFill.color.setHex(0xfff0d6);
      this.ceilingFill.intensity = 12.0;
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
