import * as THREE from 'three';

/**
 * Module 5: Procedural City
 * Proper grounded distant metropolis visible from house windows & Act II:
 * - Solid urban landmass & asphalt ground plane extending seamlessly to the horizon
 * - Illuminated street grid, highway traffic light streaks & waterfront seawall
 * - Multi-tier city districts (mid-rise blocks + downtown high-rises anchored below ground)
 * - Lit window facades, stepped crowns, spires, blinking red aviation beacons & God Rays
 */
export class ProceduralCityModule {
  constructor(textures, godRaysModule) {
    this.id = 'proceduralCity';
    this.enabled = true;
    this.scale = 1.0;
    this.textures = textures;
    this.godRaysModule = godRaysModule;
    this.group = new THREE.Group();
    this.group.name = 'ProceduralCitySkyline';

    this.buildingsMesh = null;
    this.crownMesh = null;
    this.spireMesh = null;
    this.beaconMat = null;
    this.beaconMesh = null;
    this.build();
  }

  _createCityGroundTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Dark wet urban asphalt base
    ctx.fillStyle = '#0e121a';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle city blocks
    ctx.fillStyle = '#151b26';
    for (let y = 0; y < 512; y += 32) {
      for (let x = 0; x < 512; x += 32) {
        ctx.fillRect(x + 4, y + 4, 24, 24);
      }
    }

    // Illuminated arterial streets & avenues (warm sodium-vapor streetlamps)
    ctx.strokeStyle = 'rgba(255, 186, 102, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Streetlight dots along intersections
    ctx.fillStyle = 'rgba(255, 214, 148, 0.85)';
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillRect(x - 1, y - 1, 3, 3);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  build() {
    // 1. Massive grounded urban landmass & horizon skirt (eliminates any floating/sky-leak!)
    const groundTex = this._createCityGroundTexture();
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x202736,
      map: groundTex,
      emissive: new THREE.Color(0xffb464),
      emissiveMap: groundTex,
      emissiveIntensity: 0.42,
      roughness: 0.85,
      metalness: 0.15,
      fog: true
    });
    const cityGround = new THREE.Mesh(new THREE.CircleGeometry(210, 64), groundMat);
    cityGround.rotation.x = -Math.PI / 2;
    cityGround.position.set(0, -1.65, -20);
    this.group.add(cityGround);

    // Concrete waterfront embankment / seawall separating the swamp from the city edge
    const seawallMat = new THREE.MeshStandardMaterial({ color: 0x232a36, roughness: 0.9, fog: true });
    const seawall = new THREE.Mesh(new THREE.RingGeometry(52, 68, 48), seawallMat);
    seawall.rotation.x = -Math.PI / 2;
    seawall.position.set(0, -1.55, -20);
    this.group.add(seawall);

    // 2. Elevated highway bridge across the far skyline edge with warm/red traffic light bands
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x1b212d, roughness: 0.85, fog: true });
    const highwayDeck = new THREE.Mesh(new THREE.BoxGeometry(190, 1.4, 4.5), bridgeMat);
    highwayDeck.position.set(0, 3.2, -74);
    this.group.add(highwayDeck);

    // Bridge support piers anchored solidly into the ground
    for (let px = -80; px <= 80; px += 16) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.0, 2.2), bridgeMat);
      pier.position.set(px, -1.2, -74);
      this.group.add(pier);
    }

    // Highway headlight/taillight ribbons
    const headLights = new THREE.Mesh(
      new THREE.PlaneGeometry(186, 0.32),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    headLights.position.set(0, 4.15, -71.7);
    const tailLights = new THREE.Mesh(
      new THREE.PlaneGeometry(186, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xff3d3d, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    tailLights.position.set(0, 4.12, -76.3);
    this.group.add(headLights, tailLights);

    // 3. Multi-Tier Grounded City Blocks (Mid-Rise Urban Fabric + Downtown Skyscrapers)
    const count = 150;
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    boxGeo.translate(0, 0.5, 0);

    const facadeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4860,
      map: this.textures ? this.textures.cityMap : null,
      emissive: new THREE.Color(0xffd28a),
      emissiveMap: this.textures ? this.textures.cityEmissive : null,
      emissiveIntensity: 1.3,
      roughness: 0.32,
      metalness: 0.62,
      fog: true
    });

    const crownMat = new THREE.MeshStandardMaterial({
      color: 0x263042,
      roughness: 0.5,
      metalness: 0.55,
      fog: true
    });

    const spireGeo = new THREE.CylinderGeometry(0.07, 0.18, 1, 6);
    spireGeo.translate(0, 0.5, 0);

    const beaconGeo = new THREE.SphereGeometry(0.38, 8, 8);
    this.beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, fog: false });

    const mesh = new THREE.InstancedMesh(boxGeo, facadeMat, count);
    const crowns = new THREE.InstancedMesh(boxGeo, crownMat, count);
    const spires = new THREE.InstancedMesh(spireGeo, crownMat, 65);
    const beacons = new THREE.InstancedMesh(beaconGeo, this.beaconMat, 65);

    const dummy = new THREE.Object3D();
    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const baseY = -2.4; // Anchored below cityGround (-1.65) so zero gap ever appears!
    let idx = 0;
    let spireIdx = 0;

    // Organize buildings on a structured city grid across 3 depth bands behind the highway
    for (let ring = 0; ring < 3 && idx < count; ring++) {
      const towersInRing = ring === 0 ? 54 : (ring === 1 ? 52 : 44);
      const baseRadius = 78 + ring * 18;

      for (let i = 0; i < towersInRing && idx < count; i++) {
        // Full 240-degree horizon wrap centered behind the shrine & house windows
        const angle = -Math.PI * 1.08 + (i / towersInRing) * Math.PI * 1.38 + (rand() - 0.5) * 0.025;
        const radius = baseRadius + (rand() - 0.5) * 8.5;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius - 20;

        // Inner ring = mid-rise commercial blocks; middle/outer = tall downtown core
        const downtownBias = Math.exp(-Math.pow((x + 8) / 52, 2));
        const w = 4.6 + rand() * 6.8;
        const d = 4.6 + rand() * 6.8;
        const h = ring === 0
          ? 8 + rand() * 14 + downtownBias * 8
          : 15 + Math.pow(rand(), 1.25) * 32 + downtownBias * 18;

        // Main tower shaft anchored solidly into cityGround
        dummy.position.set(x, baseY, z);
        dummy.rotation.set(0, -angle + Math.PI * 0.5, 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);

        // Stepped architectural setback crown / mechanical penthouse
        const crownH = 1.8 + rand() * 5.2;
        dummy.position.set(x, baseY + h, z);
        dummy.scale.set(w * 0.64, crownH, d * 0.64);
        dummy.updateMatrix();
        crowns.setMatrixAt(idx, dummy.matrix);

        // Spire + blinking red aviation beacon on tall skyscrapers
        if (h > 25 && spireIdx < spires.count) {
          const spireH = 4.8 + rand() * 9.0;
          dummy.position.set(x, baseY + h + crownH, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, spireH, 1);
          dummy.updateMatrix();
          spires.setMatrixAt(spireIdx, dummy.matrix);

          dummy.position.set(x, baseY + h + crownH + spireH, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          beacons.setMatrixAt(spireIdx, dummy.matrix);
          spireIdx++;
        }
        idx++;
      }
    }
    mesh.count = idx;
    crowns.count = idx;
    spires.count = spireIdx;
    beacons.count = spireIdx;

    // Warm city horizon glow band behind the towers
    const hazeMat = new THREE.MeshBasicMaterial({
      color: 0xffa65c,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const hazeArc = new THREE.Mesh(
      new THREE.CylinderGeometry(126, 126, 24, 32, 1, true, Math.PI * 0.55, Math.PI * 1.0),
      hazeMat
    );
    hazeArc.position.set(0, 7, -20);

    // Crepuscular God Rays streaming between the skyscrapers from the setting sun
    if (this.godRaysModule) {
      for (let g = 0; g < 6; g++) {
        const shaft = this.godRaysModule.createShaft({
          width: 7.5 + (g % 3) * 2.5,
          length: 62,
          color: 0xffb86a,
          opacity: 0.12
        });
        shaft.position.set(-46 + g * 18, 42, -92);
        shaft.rotation.z = -0.35 + g * 0.04;
        shaft.rotation.x = 0.22;
        this.group.add(shaft);
      }
    }

    this.buildingsMesh = mesh;
    this.crownMesh = crowns;
    this.spireMesh = spires;
    this.beaconMesh = beacons;
    this.group.add(mesh, crowns, spires, beacons, hazeArc);
    this.group.visible = this.enabled;
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      this.group.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      if (this.buildingsMesh) {
        this.buildingsMesh.material.emissiveIntensity = 0.45 + scale * 1.1;
      }
    }
  }

  update(dt, elapsed) {
    if (!this.enabled || !this.beaconMat) return;
    const pulse = Math.sin(elapsed * 3.2) > 0.15 ? 1.0 : 0.18;
    this.beaconMat.color.setRGB(1.0 * pulse, 0.2 * pulse, 0.2 * pulse);
  }
}
