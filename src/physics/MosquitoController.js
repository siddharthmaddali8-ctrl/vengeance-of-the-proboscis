import * as THREE from 'three';

/**
 * Playable Micro-Scale Mosquito Flight Physics Controller
 * - Crisp, responsive 6-DoF hover-flight (WASD, Space/C, Shift dash)
 * - Seamless look: Pointer Lock OR mouse-drag OR Q/E & ArrowLeft/ArrowRight turning
 * - Dynamic forward pitch tilt, strafe banking, wingbeat micro-shake, and terrain clearance
 */
export class MosquitoController {
  constructor(camera, mosquitoModel, domElement) {
    this.camera = camera;
    this.model = mosquitoModel;
    this.domElement = domElement;

    this.position = new THREE.Vector3(-4.2, 2.3, 4.5);
    this.velocity = new THREE.Vector3();
    this.yaw = -0.45;
    this.pitch = -0.06;
    this.roll = 0;
    this.visualPitch = 0;

    this.stamina = 1.0;
    this.isDashing = false;
    this.isLanded = false;
    this.isAlive = true;
    this.enabled = false;
    this.floorSampler = null;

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
    this.smoothedCamPos = new THREE.Vector3();

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (this.enabled && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.domElement;
    });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (e.button === 0 || e.button === 2) {
        this.isDragging = true;
        this.lastMouse.x = e.clientX;
        this.lastMouse.y = e.clientY;
        if (e.button === 0 && !this.pointerLocked && this.domElement.requestPointerLock) {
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
      const sens = this.pointerLocked ? 0.0024 : 0.0042;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.18, 1.18);
    });
  }

  reset(pos, yaw = 0, pitch = -0.05, bounds = null, floorSampler = null) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = pitch;
    this.roll = 0;
    this.visualPitch = 0;
    this.stamina = 1.0;
    this.isLanded = false;
    this.isAlive = true;
    this.cinematicOverride = false;
    this.floorSampler = floorSampler;
    if (bounds) this.bounds.copy(bounds);

    const camQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    this.smoothedCamPos.copy(this.position).add(new THREE.Vector3(0, 0.24, 0.72).applyQuaternion(camQuat));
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

    // Keyboard yaw turn support (Q / E or Left / Right arrows) for effortless steering
    if (this.enabled && this.isAlive) {
      const turnRate = 2.15;
      if (this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) this.yaw += turnRate * dt;
      if (this.keys.has('KeyE') || this.keys.has('ArrowRight')) this.yaw -= turnRate * dt;
    }

    // Flight basis vectors aligned with look direction
    const forward = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    ).normalize();
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    const move = new THREE.Vector3();
    let fwdInput = 0;
    let strafeInput = 0;
    if (this.enabled && !this.isLanded && this.isAlive) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        move.add(forward);
        fwdInput += 1;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        move.sub(forward);
        fwdInput -= 1;
      }
      if (this.keys.has('KeyD')) {
        move.add(right);
        strafeInput += 1;
      }
      if (this.keys.has('KeyA')) {
        move.sub(right);
        strafeInput -= 1;
      }
      if (this.keys.has('Space')) move.y += 1.0;
      if (this.keys.has('KeyC') || this.keys.has('ControlLeft')) move.y -= 1.0;
    }

    const wantsDash = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && move.lengthSq() > 0.01 && this.stamina > 0.06;
    this.isDashing = wantsDash && !this.isLanded;

    if (this.isDashing) {
      this.stamina = Math.max(0, this.stamina - simDt * 0.34);
    } else {
      this.stamina = Math.min(1, this.stamina + simDt * (this.isLanded ? 0.65 : 0.30));
    }

    if (!this.isLanded) {
      // Crisp, agile micro-scale thrust + strong aerodynamic damping (no floaty ice-sliding!)
      const accel = this.isDashing ? 42.0 : 25.0;
      if (move.lengthSq() > 0.001) {
        move.normalize().multiplyScalar(accel * simDt);
        this.velocity.add(move);
      }

      // External aerodynamic forces (ceiling fan draft, swat shockwave)
      this.velocity.addScaledVector(this.externalForce, simDt);

      // Strong air drag for tight hovering precision
      const drag = Math.exp(-5.6 * simDt);
      this.velocity.multiplyScalar(drag);

      // Speed cap
      const maxSpeed = this.isDashing ? 8.2 : 4.8;
      if (this.velocity.length() > maxSpeed) {
        this.velocity.setLength(maxSpeed);
      }

      this.position.addScaledVector(this.velocity, simDt);

      // Subtle living hover oscillation when nearly stationary
      const speedNow = this.velocity.length();
      const hoverAmp = THREE.MathUtils.lerp(0.0022, 0.0004, Math.min(1, speedNow / 3.0));
      this.position.y += Math.sin(elapsed * 8.0) * hoverAmp * timeScale;

      // Clamp to room/world bounds
      this.position.clamp(this.bounds.min, this.bounds.max);

      // Optional terrain clearance cushion in Act II
      if (this.floorSampler) {
        const minY = Math.max(-0.15, this.floorSampler(this.position.x, this.position.z) + 0.45);
        if (this.position.y < minY) {
          this.position.y = minY;
          if (this.velocity.y < 0) this.velocity.y = 0;
        }
      }
    }

    this.externalForce.set(0, 0, 0);

    // Smooth banking roll & forward nose-down dive pitch
    this.roll = THREE.MathUtils.lerp(this.roll, -strafeInput * 0.34, Math.min(1, dt * 10));
    this.visualPitch = THREE.MathUtils.lerp(this.visualPitch, -fwdInput * 0.22, Math.min(1, dt * 9));

    const speed = this.velocity.length();
    const camQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, this.roll * 0.22, 'YXZ'));

    // Wingbeat-synced micro camera shake (subtle so it never hurts readability)
    const shakeAmp = this.isLanded ? 0.0004 : (0.0022 + (this.isDashing ? 0.003 : 0)) * timeScale;
    const shakeX = Math.sin(elapsed * 56.0) * shakeAmp;
    const shakeY = Math.cos(elapsed * 62.0) * shakeAmp;

    // Smooth spring-damped chase camera positioned cleanly above/behind the mosquito
    const desiredCamPos = this.position.clone().add(new THREE.Vector3(0, 0.25, 0.74).applyQuaternion(camQuat));
    this.smoothedCamPos.lerp(desiredCamPos, Math.min(1, dt * 16));

    this.camera.position.copy(this.smoothedCamPos);
    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camera.quaternion.copy(camQuat);

    // Dynamic FOV boost when dashing or slow-mo
    const targetFov = timeScale < 0.5 ? 54 : (this.isDashing ? 74 : 64);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();

    // Update mosquito mesh transform (offset slightly down so center reticle is always clear)
    this.model.group.position.copy(this.position);
    this.model.group.position.y -= 0.05;
    this.model.group.rotation.set(this.pitch * 0.65 + this.visualPitch, this.yaw, this.roll, 'YXZ');
    this.model.update(dt * timeScale, elapsed, {
      speed,
      isDashing: this.isDashing,
      isLanded: this.isLanded
    });
  }
}
