import * as THREE from 'three';

/**
 * Module 5: Procedural City
 * Detailed distant architectural skyline with:
 * - Lit skyscraper window facades (albedo + emissive maps)
 * - Stepped setback crowns, rooftop mechanical penthouses & communication spires
 * - Blinking red aviation warning beacons
 * - Crepuscular God Rays streaming between skyscraper gaps from the low sun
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

  build() {
    const count = 88;
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    boxGeo.translate(0, 0.5, 0);

    const facadeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4860,
      map: this.textures ? this.textures.cityMap : null,
      emissive: new THREE.Color(0xffd28a),
      emissiveMap: this.textures ? this.textures.cityEmissive : null,
      emissiveIntensity: 1.35,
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

    const spireGeo = new THREE.CylinderGeometry(0.06, 0.16, 1, 6);
    spireGeo.translate(0, 0.5, 0);

    const beaconGeo = new THREE.SphereGeometry(0.38, 8, 8);
    this.beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, fog: false });

    const mesh = new THREE.InstancedMesh(boxGeo, facadeMat, count);
    const crowns = new THREE.InstancedMesh(boxGeo, crownMat, count);
    const spires = new THREE.InstancedMesh(spireGeo, crownMat, Math.floor(count * 0.55));
    const beacons = new THREE.InstancedMesh(beaconGeo, this.beaconMat, Math.floor(count * 0.55));

    const dummy = new THREE.Object3D();
    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    let spireIdx = 0;
    for (let i = 0; i < count; i++) {
      // Arrange skyline along the distant horizon arc with intentional sunlit canyons/gaps
      const angle = -Math.PI * 0.88 + (i / count) * Math.PI * 1.24;
      const radius = 86 + rand() * 44;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius - 22;
      const w = 3.8 + rand() * 7.2;
      const d = 3.8 + rand() * 7.2;
      const h = 11 + Math.pow(rand(), 1.45) * 44;
      const rotY = (rand() - 0.5) * 0.4;

      // Main tower shaft
      dummy.position.set(x, -4, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Stepped architectural setback crown / mechanical penthouse
      const crownH = 2.0 + rand() * 5.5;
      dummy.position.set(x, -4 + h, z);
      dummy.scale.set(w * 0.64, crownH, d * 0.64);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);

      // Tall spire + red aviation warning beacon on taller towers
      if (h > 21 && spireIdx < spires.count) {
        const spireH = 4.5 + rand() * 8.5;
        dummy.position.set(x, -4 + h + crownH, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, spireH, 1);
        dummy.updateMatrix();
        spires.setMatrixAt(spireIdx, dummy.matrix);

        dummy.position.set(x, -4 + h + crownH + spireH, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        beacons.setMatrixAt(spireIdx, dummy.matrix);
        spireIdx++;
      }
    }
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
    const hazeArc = new THREE.Mesh(new THREE.CylinderGeometry(118, 118, 22, 32, 1, true, Math.PI * 0.6, Math.PI * 0.9), hazeMat);
    hazeArc.position.set(0, 5, -22);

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
      this.group.scale.y = 0.55 + scale * 0.45;
      if (this.buildingsMesh) {
        this.buildingsMesh.material.emissiveIntensity = 0.45 + scale * 1.1;
      }
    }
  }

  update(dt, elapsed) {
    if (!this.enabled || !this.beaconMat) return;
    // Synchronized subtle aviation beacon pulse
    const pulse = Math.sin(elapsed * 3.2) > 0.15 ? 1.0 : 0.18;
    this.beaconMat.color.setRGB(1.0 * pulse, 0.2 * pulse, 0.2 * pulse);
  }
}
