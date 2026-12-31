import * as THREE from 'three';

/**
 * Module 5: Procedural City
 * Distant low-detail architectural silhouettes visible through house windows and
 * across the Act II outdoor pilgrimage, softened by aerial perspective & depth fog.
 */
export class ProceduralCityModule {
  constructor() {
    this.id = 'proceduralCity';
    this.enabled = true;
    this.scale = 1.0;
    this.group = new THREE.Group();
    this.group.name = 'ProceduralCitySkyline';
    this.buildingsMesh = null;
    this.windowLightsMesh = null;
    this.build();
  }

  build() {
    const count = 95;
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    boxGeo.translate(0, 0.5, 0);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x161c28,
      roughness: 0.9,
      metalness: 0.15,
      fog: true
    });

    const mesh = new THREE.InstancedMesh(boxGeo, mat, count);
    const winGeo = new THREE.PlaneGeometry(0.6, 0.25);
    const winMat = new THREE.MeshBasicMaterial({
      color: 0xffb96b,
      transparent: true,
      opacity: 0.55,
      fog: true
    });
    const winMesh = new THREE.InstancedMesh(winGeo, winMat, count * 2);

    const dummy = new THREE.Object3D();
    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    let wIdx = 0;
    for (let i = 0; i < count; i++) {
      // Arrange skyline along the far horizon arc (visible through windows & Act II)
      const angle = -Math.PI * 0.85 + (i / count) * Math.PI * 1.15;
      const radius = 82 + rand() * 38;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius - 18;
      const w = 3.5 + rand() * 8.5;
      const d = 3.5 + rand() * 8.5;
      const h = 10 + Math.pow(rand(), 1.6) * 44;

      dummy.position.set(x, -4, z);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Subtle distant twilight window accents
      for (let k = 0; k < 2; k++) {
        dummy.position.set(x, 2 + rand() * (h - 6), z + d * 0.52);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.5 + rand() * 2.5, 1 + rand() * 1.5, 1);
        dummy.updateMatrix();
        winMesh.setMatrixAt(wIdx++, dummy.matrix);
      }
    }

    this.buildingsMesh = mesh;
    this.windowLightsMesh = winMesh;
    this.group.add(mesh, winMesh);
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
      if (this.windowLightsMesh) {
        this.windowLightsMesh.material.opacity = Math.min(0.9, 0.2 + scale * 0.45);
      }
    }
  }

  update() {}
}
