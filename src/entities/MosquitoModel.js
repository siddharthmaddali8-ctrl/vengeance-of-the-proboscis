import * as THREE from 'three';

/**
 * Detailed micro-scale Mosquito Model
 * Features iridescent chitin exoskeleton, translucent veined wings,
 * articulated legs, and a proboscis that glows with ancient pathogen once coated.
 */
export class MosquitoModel {
  constructor(pbrModule, vaporModule, withLight = true) {
    this.group = new THREE.Group();
    this.group.name = 'PlayerMosquito';

    const chitin = pbrModule.createChitinMaterial(0x1f1916);
    const abdomenMat = pbrModule.createChitinMaterial(0x2c221d);
    const wingMat = pbrModule.createWingMaterial();

    // Thorax
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), chitin);
    thorax.scale.set(0.85, 0.9, 1.35);
    this.group.add(thorax);

    // Segmented Abdomen
    const abdomenGroup = new THREE.Group();
    abdomenGroup.position.set(0, -0.015, 0.13);
    for (let i = 0; i < 5; i++) {
      const r = 0.046 * (1 - i * 0.11);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), i % 2 === 0 ? abdomenMat : chitin);
      seg.scale.set(0.82, 0.82, 1.25);
      seg.position.set(0, -i * 0.012, i * 0.042);
      abdomenGroup.add(seg);
    }
    this.group.add(abdomenGroup);

    // Head + Compound Eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), chitin);
    head.position.set(0, 0.01, -0.105);
    this.group.add(head);

    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: 0x3a0f12,
      roughness: 0.15,
      metalness: 0.4,
      iridescence: 0.8
    });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), eyeMat);
    eyeL.position.set(-0.026, 0.018, -0.122);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.026;
    this.group.add(eyeL, eyeR);

    // Proboscis (Stinger) - needle-sharp, glows when coated with ancient pathogen
    this.proboscisMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1513,
      roughness: 0.25,
      metalness: 0.75,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0
    });
    const proboscisGeo = new THREE.CylinderGeometry(0.0022, 0.0065, 0.22, 8);
    proboscisGeo.rotateX(Math.PI / 2);
    this.proboscis = new THREE.Mesh(proboscisGeo, this.proboscisMat);
    this.proboscis.position.set(0, -0.022, -0.23);
    this.proboscis.rotation.x = 0.18;
    this.group.add(this.proboscis);

    // Bioluminescent pathogen tip light & toxic vapor emitter
    this.pathogenLight = withLight ? new THREE.PointLight(0x48f59b, 0, 2.2, 2) : null;
    if (this.pathogenLight) {
      this.pathogenLight.position.set(0, -0.03, -0.32);
      this.group.add(this.pathogenLight);
    }

    if (vaporModule) {
      this.stingerVapor = vaporModule.createVaporVolume({
        radius: 0.12,
        height: 0.28,
        color: 0x48f59b,
        density: 0.9,
        riseSpeed: 1.2
      });
      this.stingerVapor.position.set(0, 0.04, -0.28);
      this.stingerVapor.visible = false;
      this.group.add(this.stingerVapor);
    }

    // Translucent Veined Wings (Left & Right pivots)
    const wingGeo = new THREE.PlaneGeometry(0.28, 0.11);
    wingGeo.translate(0.14, 0, 0);

    this.wingL = new THREE.Group();
    this.wingL.position.set(-0.035, 0.045, 0.01);
    const wingLMesh = new THREE.Mesh(wingGeo, wingMat);
    wingLMesh.rotation.x = -Math.PI / 2;
    wingLMesh.scale.x = -1;
    this.wingL.add(wingLMesh);

    this.wingR = new THREE.Group();
    this.wingR.position.set(0.035, 0.045, 0.01);
    const wingRMesh = new THREE.Mesh(wingGeo, wingMat);
    wingRMesh.rotation.x = -Math.PI / 2;
    this.wingR.add(wingRMesh);

    this.group.add(this.wingL, this.wingR);

    // 6 Delicate Articulated Legs
    this.legsGroup = new THREE.Group();
    const legMat = chitin;
    for (let side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.002, 0.22, 5), legMat);
        leg.position.set(side * (0.06 + i * 0.015), -0.09, -0.04 + i * 0.07);
        leg.rotation.z = side * (0.45 + i * 0.12);
        leg.rotation.x = (i - 1) * 0.35;
        this.legsGroup.add(leg);
      }
    }
    this.group.add(this.legsGroup);

    this.hasPathogen = false;
    this.wingPhase = 0;
  }

  setPathogenCoated(coated) {
    this.hasPathogen = coated;
    if (coated) {
      this.proboscisMat.color.setHex(0x64ffb2);
      this.proboscisMat.emissive.setHex(0x2cf28c);
      this.proboscisMat.emissiveIntensity = 2.4;
      if (this.pathogenLight) this.pathogenLight.intensity = 1.6;
      if (this.stingerVapor) this.stingerVapor.visible = true;
    } else {
      this.proboscisMat.color.setHex(0x1a1513);
      this.proboscisMat.emissive.setHex(0x000000);
      this.proboscisMat.emissiveIntensity = 0.0;
      if (this.pathogenLight) this.pathogenLight.intensity = 0;
      if (this.stingerVapor) this.stingerVapor.visible = false;
    }
  }

  update(dt, elapsed, { speed, isDashing, isLanded }) {
    // High-frequency wingbeat animation
    const beatRate = isLanded ? 0 : (isDashing ? 95 : 68 + speed * 8);
    this.wingPhase += dt * beatRate;
    const flap = isLanded ? 0.15 : Math.sin(this.wingPhase) * 0.78;
    this.wingL.rotation.z = -flap;
    this.wingR.rotation.z = flap;

    // Subtle leg tuck while flying fast
    this.legsGroup.rotation.x = isLanded ? 0.0 : THREE.MathUtils.lerp(0.15, 0.55, Math.min(1, speed / 4));

    // Pulse pathogen stinger glow
    if (this.hasPathogen) {
      const pulse = 1.9 + Math.sin(elapsed * 5.2) * 0.65;
      this.proboscisMat.emissiveIntensity = pulse;
      if (this.pathogenLight) this.pathogenLight.intensity = 1.2 + Math.sin(elapsed * 5.2) * 0.45;
    }
  }
}
