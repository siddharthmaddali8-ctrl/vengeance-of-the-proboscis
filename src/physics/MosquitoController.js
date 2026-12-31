import * as THREE from 'three';

/**
 * Playable Micro-Scale Mosquito Flight Physics Controller
 * - Smooth 6-DoF flight (WASD, Space/C, Shift dash, Mouse look)
 * - Wing stamina hum resource
 * - External wind force integration (ceiling fan drafts & swat shockwaves)
 * - Wingbeat-synced micro camera shake & banking
 */
export class MosquitoController {
  constructor(camera, mosquitoModel, domElement) {
    this.camera = camera;
    this.model = mosquitoModel;
    this.domElement = domElement;

    this.position = new THREE.Vector3(-4.2, 2.3, 4.5);
    this.velocity = new THREE.Vector3();
    this.yaw = -0.45;
    this.pitch = -0.08;
    this.roll = 0;

    this.stamina = 1.0;
    this.isDashing = false;
    this.isLanded = false;
    this.isAlive = true;
    this.enabled = false;
    this.bounds = new THREE.Box3(
      new THREE.Vector3(-8.2, 0.28, -8.2),
      new THREE.Vector3(8.2, 5.4, 8.2)
    );

    this.keys = new Set();
    this.pointerLocked = false;
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };
    this.externalForce = new THREE.Vector3();
    this.cinematicOverride = false;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.domElement;
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (e.button === 0) {
        this.isDragging = true;
        this.lastMouse.x = e.clientX;
        this.lastMouse.y = e.clientY;
        if (!this.pointerLocked && this.domElement.requestPointerLock) {
          try {
            Promise.resolve(this.domElement.requestPointerLock()).catch(() => {});
          } catch {}
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.enabled || this.cinematicOverride) return;
      let dx = 0;
      let dy = 0;
      if (this.pointerLocked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (this.isDragging) {
        dx = e.clientX - this.lastMouse.x;
        dy = e.clientY - this.lastMouse.y;
        this.lastMouse.x = e.clientX;
        this.lastMouse.y = e.clientY;
      } else {
        return;
      }
      const sens = 0.0022;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.25, 1.25);
    });
  }

  reset(pos, yaw = 0, pitch = -0.05, bounds = null) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = pitch;
    this.roll = 0;
    this.stamina = 1.0;
    this.isLanded = false;
    this.isAlive = true;
    this.cinematicOverride = false;
    if (bounds) this.bounds.copy(bounds);
  }

  applyForce(forceVec) {
    this.externalForce.add(forceVec);
  }

  applyImpulse(impulseVec) {
    this.velocity.add(impulseVec);
  }

  update(dt, elapsed, timeScale = 1.0) {
    if (this.cinematicOverride) {
      this.model.update(dt * timeScale, elapsed, { speed: 0, isDashing: false, isLanded: this.isLanded });
      return;
    }

    const simDt = Math.min(dt, 0.05) * timeScale;

    // Desired flight direction from camera-aligned yaw/pitch
    const forward = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    ).normalize();
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    const move = new THREE.Vector3();
    if (this.enabled && !this.isLanded && this.isAlive) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(forward);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(forward);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);
      if (this.keys.has('Space')) move.y += 1.0;
      if (this.keys.has('KeyC') || this.keys.has('ControlLeft')) move.y -= 1.0;
    }

    const wantsDash = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && move.lengthSq() > 0.01 && this.stamina > 0.08;
    this.isDashing = wantsDash && !this.isLanded;

    if (this.isDashing) {
      this.stamina = Math.max(0, this.stamina - simDt * 0.42);
    } else {
      this.stamina = Math.min(1, this.stamina + simDt * (this.isLanded ? 0.55 : 0.24));
    }

    if (!this.isLanded) {
      const accel = this.isDashing ? 18.0 : 10.5;
      if (move.lengthSq() > 0.001) {
        move.normalize().multiplyScalar(accel * simDt);
        this.velocity.add(move);
      }

      // Apply external aerodynamic forces (ceiling fan draft, swat shockwave)
      this.velocity.addScaledVector(this.externalForce, simDt);

      // Micro-scale air drag & gentle hover bob
      const drag = Math.exp(-3.4 * simDt);
      this.velocity.multiplyScalar(drag);
      this.position.addScaledVector(this.velocity, simDt);
      this.position.y += Math.sin(elapsed * 7.2) * 0.0018 * timeScale;

      // Clamp to current act bounds
      this.position.clamp(this.bounds.min, this.bounds.max);
    }

    this.externalForce.set(0, 0, 0);

    // Banking roll during strafe
    const strafeInput = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    this.roll = THREE.MathUtils.lerp(this.roll, -strafeInput * 0.22, Math.min(1, dt * 7));

    // Position the mosquito model smoothly in front-below camera (cinematic over-the-wing perspective)
    const speed = this.velocity.length();
    const camQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, this.roll * 0.35, 'YXZ'));

    // Wingbeat-synced micro camera shake
    const shakeAmp = this.isLanded ? 0.0005 : (0.0032 + (this.isDashing ? 0.004 : 0)) * timeScale;
    const shakeX = Math.sin(elapsed * 58.0) * shakeAmp;
    const shakeY = Math.cos(elapsed * 64.0) * shakeAmp;

    const camOffset = new THREE.Vector3(0, 0.22, 0.68).applyQuaternion(camQuat);
    this.camera.position.copy(this.position).add(camOffset);
    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camera.quaternion.copy(camQuat);

    // Dynamic FOV boost when dashing or slow-mo
    const targetFov = timeScale < 0.5 ? 54 : (this.isDashing ? 74 : 64);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();

    // Update mosquito mesh transform
    this.model.group.position.copy(this.position);
    this.model.group.rotation.set(this.pitch * 0.75, this.yaw, this.roll, 'YXZ');
    this.model.update(dt * timeScale, elapsed, {
      speed,
      isDashing: this.isDashing,
      isLanded: this.isLanded
    });
  }
}
