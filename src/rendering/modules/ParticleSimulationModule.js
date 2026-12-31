import * as THREE from 'three';

/**
 * Module 4: Particle Simulation
 * Pooled GPU point-cloud particle system handling:
 * - Floating house dust motes in sunbeams
 * - Wing-beat air ripples
 * - Sweat / blood droplets
 * - Pathogen spore aura trailing from the coated proboscis
 * - Swat-impact debris bursts
 */
export class ParticleSimulationModule {
  constructor() {
    this.id = 'particleSimulation';
    this.enabled = true;
    this.scale = 1.0;
    this.group = new THREE.Group();
    this.group.name = 'ParticleSimulation';

    // Ambient floating dust motes
    this.dustCount = 650;
    this.dustPoints = null;
    this.dustBase = null;

    // Pooled dynamic burst/trail particles (spores, ripples, droplets, swat debris)
    this.poolSize = 420;
    this.poolCursor = 0;
    this.poolPositions = new Float32Array(this.poolSize * 3);
    this.poolColors = new Float32Array(this.poolSize * 3);
    this.poolSizes = new Float32Array(this.poolSize);
    this.poolVel = new Float32Array(this.poolSize * 3);
    this.poolLife = new Float32Array(this.poolSize);
    this.poolMaxLife = new Float32Array(this.poolSize);
    this.poolPoints = null;
    this.sporeTimer = 0;
    this.rippleTimer = 0;

    this.initDust();
    this.initPool();
  }

  initDust() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.dustCount * 3);
    this.dustBase = new Float32Array(this.dustCount * 3);

    for (let i = 0; i < this.dustCount; i++) {
      const x = (Math.random() - 0.5) * 18;
      const y = 0.3 + Math.random() * 6.5;
      const z = (Math.random() - 0.5) * 18;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.dustBase[i * 3] = x;
      this.dustBase[i * 3 + 1] = y;
      this.dustBase[i * 3 + 2] = z;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffdfaa,
      size: 0.055,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.dustPoints = new THREE.Points(geo, mat);
    this.group.add(this.dustPoints);
  }

  initPool() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.poolPositions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.poolColors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.09,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.poolPoints = new THREE.Points(geo, mat);
    this.poolPoints.frustumCulled = false;
    this.group.add(this.poolPoints);
  }

  spawnParticle(pos, vel, colorHex, maxLife = 0.9) {
    if (!this.enabled) return;
    const i = this.poolCursor;
    this.poolCursor = (this.poolCursor + 1) % this.poolSize;

    this.poolPositions[i * 3] = pos.x;
    this.poolPositions[i * 3 + 1] = pos.y;
    this.poolPositions[i * 3 + 2] = pos.z;

    this.poolVel[i * 3] = vel.x;
    this.poolVel[i * 3 + 1] = vel.y;
    this.poolVel[i * 3 + 2] = vel.z;

    const c = new THREE.Color(colorHex);
    this.poolColors[i * 3] = c.r;
    this.poolColors[i * 3 + 1] = c.g;
    this.poolColors[i * 3 + 2] = c.b;

    this.poolLife[i] = maxLife;
    this.poolMaxLife[i] = maxLife;
  }

  emitSwatBurst(origin, count = 48) {
    const n = Math.max(8, Math.floor(count * this.scale));
    for (let i = 0; i < n; i++) {
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.5,
        (Math.random() - 0.2) * 3.8,
        (Math.random() - 0.5) * 4.5
      );
      const col = i % 3 === 0 ? 0xd93038 : (i % 3 === 1 ? 0xffe0aa : 0x56f59e);
      this.spawnParticle(origin, vel, col, 0.55 + Math.random() * 0.65);
    }
  }

  emitBloodDroplets(origin, count = 18) {
    const n = Math.max(4, Math.floor(count * this.scale));
    for (let i = 0; i < n; i++) {
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 1.4,
        0.5 + Math.random() * 1.2,
        (Math.random() - 0.5) * 1.4
      );
      this.spawnParticle(origin, vel, 0xc81c2b, 0.7 + Math.random() * 0.4);
    }
  }

  setConfig({ enabled, scale }) {
    if (enabled !== undefined) {
      this.enabled = enabled;
      this.group.visible = enabled;
    }
    if (scale !== undefined) {
      this.scale = scale;
      if (this.dustPoints) {
        this.dustPoints.geometry.setDrawRange(0, Math.floor(this.dustCount * Math.min(1, scale)));
      }
    }
  }

  update(dt, elapsed, context) {
    if (!this.enabled) return;

    // 1. Drift floating dust motes around the player/scene
    const dustPos = this.dustPoints.geometry.attributes.position.array;
    const center = context?.playerPosition || new THREE.Vector3();
    for (let i = 0; i < this.dustCount; i++) {
      const bx = this.dustBase[i * 3];
      const by = this.dustBase[i * 3 + 1];
      const bz = this.dustBase[i * 3 + 2];
      dustPos[i * 3] = center.x * 0.35 + bx + Math.sin(elapsed * 0.45 + i) * 0.25;
      dustPos[i * 3 + 1] = by + Math.cos(elapsed * 0.35 + i * 0.7) * 0.18;
      dustPos[i * 3 + 2] = center.z * 0.35 + bz + Math.sin(elapsed * 0.3 + i * 1.3) * 0.25;
    }
    this.dustPoints.geometry.attributes.position.needsUpdate = true;

    // 2. Continuous pathogen spore aura when stinger is coated
    if (context?.hasPathogen && context.playerPosition) {
      this.sporeTimer -= dt;
      if (this.sporeTimer <= 0) {
        this.sporeTimer = Math.max(0.02, 0.045 / Math.max(0.3, this.scale));
        const offset = new THREE.Vector3(
          (Math.random() - 0.5) * 0.12,
          (Math.random() - 0.5) * 0.12,
          (Math.random() - 0.5) * 0.12
        ).add(context.playerPosition);
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * 0.35,
          0.18 + Math.random() * 0.25,
          (Math.random() - 0.5) * 0.35
        );
        this.spawnParticle(offset, vel, 0x48f59b, 0.85);
      }
    }

    // 3. Wing-beat air ripples when flying fast
    if (context?.playerSpeed > 1.8 && context.playerPosition) {
      this.rippleTimer -= dt;
      if (this.rippleTimer <= 0) {
        this.rippleTimer = 0.06;
        const vel = new THREE.Vector3((Math.random() - 0.5) * 0.5, -0.4, (Math.random() - 0.5) * 0.5);
        this.spawnParticle(context.playerPosition, vel, 0xb8d4ee, 0.35);
      }
    }

    // 4. Integrate pooled particles
    for (let i = 0; i < this.poolSize; i++) {
      if (this.poolLife[i] <= 0) {
        this.poolPositions[i * 3 + 1] = -9999;
        continue;
      }
      this.poolLife[i] -= dt;
      this.poolPositions[i * 3] += this.poolVel[i * 3] * dt;
      this.poolPositions[i * 3 + 1] += this.poolVel[i * 3 + 1] * dt;
      this.poolPositions[i * 3 + 2] += this.poolVel[i * 3 + 2] * dt;
      // Gentle gravity / drag
      this.poolVel[i * 3 + 1] -= 1.2 * dt;
      this.poolVel[i * 3] *= 0.98;
      this.poolVel[i * 3 + 2] *= 0.98;
    }

    this.poolPoints.geometry.attributes.position.needsUpdate = true;
    this.poolPoints.geometry.attributes.color.needsUpdate = true;
  }
}
