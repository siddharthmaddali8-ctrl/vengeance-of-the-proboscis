import * as THREE from 'three';

/**
 * Act I & III Household Hazards:
 * - Ceiling Fan with rotating blades & aerodynamic downdraft vortex force field
 * - UV Bug Zapper with glowing violet filaments & lethal electric radius
 * - Sticky Flypaper Traps hanging from ceiling beams
 */
export class HazardsManager {
  constructor(pbrModule) {
    this.group = new THREE.Group();
    this.group.name = 'HouseHazards';

    this.fanHub = null;
    this.fanPosition = new THREE.Vector3(0, 5.15, 0);
    this.zapperPosition = new THREE.Vector3(-7.6, 3.3, -2.5);
    this.flyTraps = [];

    this._buildCeilingFan(pbrModule);
    this._buildUVZapper(pbrModule);
    this._buildFlyTraps();
  }

  _buildCeilingFan(pbrModule) {
    const metal = pbrModule.createMetalMaterial(0x525860, 0.3);
    const wood = pbrModule.createWoodMaterial(0x4c2f1b, 0.5);

    const mount = new THREE.Group();
    mount.position.copy(this.fanPosition);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 12), metal);
    rod.position.y = 0.35;
    mount.add(rod);

    this.fanHub = new THREE.Group();
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.24, 20), metal);
    this.fanHub.add(motor);

    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.04, 0.36), wood);
      const angle = (i * Math.PI) / 2;
      blade.position.set(Math.cos(angle) * 1.35, 0, Math.sin(angle) * 1.35);
      blade.rotation.y = -angle;
      blade.rotation.x = 0.16;
      blade.castShadow = true;
      this.fanHub.add(blade);
    }

    // Subtle warm ceiling lamp filament bulb under the fan (triggers anamorphic bloom!)
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4b0 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), bulbMat);
    bulb.position.y = -0.22;
    this.fanHub.add(bulb);

    mount.add(this.fanHub);
    this.group.add(mount);
  }

  _buildUVZapper(pbrModule) {
    const cageMat = pbrModule.createMetalMaterial(0x2a2d33, 0.4);
    const zapper = new THREE.Group();
    zapper.position.copy(this.zapperPosition);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.85, 0.65), cageMat);
    zapper.add(frame);

    // Bright UV violet tubes (triggers anamorphic horizontal streak!)
    const uvMat = new THREE.MeshBasicMaterial({ color: 0x9b66ff });
    const tube1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 10), uvMat);
    tube1.position.set(0.16, 0, -0.12);
    const tube2 = tube1.clone();
    tube2.position.z = 0.12;
    zapper.add(tube1, tube2);

    this.uvLight = new THREE.PointLight(0x8855ff, 2.4, 5.2, 2);
    this.uvLight.position.set(0.35, 0, 0);
    zapper.add(this.uvLight);

    this.group.add(zapper);
  }

  _buildFlyTraps() {
    const resinMat = new THREE.MeshPhysicalMaterial({
      color: 0xc98a2b,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
      clearcoat: 0.9
    });

    const positions = [
      new THREE.Vector3(3.4, 4.35, -3.2),
      new THREE.Vector3(-3.2, 4.45, 2.4)
    ];

    for (const pos of positions) {
      const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 8, 6, true), resinMat);
      strip.position.copy(pos);
      this.group.add(strip);
      this.flyTraps.push(strip);
    }
  }

  update(dt, elapsed, { controller, timeScale = 1.0, onHazardShock }) {
    const simDt = dt * timeScale;

    // Spin ceiling fan
    if (this.fanHub) {
      this.fanHub.rotation.y += simDt * 5.8;
    }

    // Subtle UV zapper flicker
    if (this.uvLight) {
      this.uvLight.intensity = 2.1 + Math.sin(elapsed * 37.0) * 0.35;
    }

    // Gently sway sticky flypaper strips
    this.flyTraps.forEach((strip, idx) => {
      strip.rotation.z = Math.sin(elapsed * 1.6 + idx) * 0.06;
    });

    if (!controller || controller.isLanded || !controller.isAlive) return;
    const p = controller.position;

    // 1. Ceiling fan downdraft + swirling vortex wind force
    const horizDist = Math.hypot(p.x - this.fanPosition.x, p.z - this.fanPosition.z);
    if (horizDist < 2.9 && p.y < this.fanPosition.y) {
      const falloff = (1.0 - horizDist / 2.9) * THREE.MathUtils.clamp(p.y / this.fanPosition.y, 0.25, 1.0);
      const swirlX = -(p.z - this.fanPosition.z) * 2.2;
      const swirlZ = (p.x - this.fanPosition.x) * 2.2;
      controller.applyForce(new THREE.Vector3(swirlX * falloff, -7.8 * falloff, swirlZ * falloff));
    }

    // 2. UV Bug Zapper electric hazard repulsion
    if (p.distanceTo(this.zapperPosition) < 0.95) {
      const push = p.clone().sub(this.zapperPosition).normalize().multiplyScalar(5.5);
      controller.applyImpulse(push);
      if (onHazardShock) onHazardShock('UV Zapper shock! Keep clear of the violet coils.');
    }

    // 3. Sticky flypaper drag slowdown
    for (const strip of this.flyTraps) {
      if (p.distanceTo(strip.position) < 0.55) {
        controller.velocity.multiplyScalar(0.75);
        if (onHazardShock) onHazardShock('Sticky flypaper! Dash (Shift) to break free!');
      }
    }
  }
}
