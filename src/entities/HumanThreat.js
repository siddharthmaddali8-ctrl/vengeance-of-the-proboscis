import * as THREE from 'three';

/**
 * Lifelike Articulated Human Threat with 2-Bone Analytical IK Swatting Arm
 * - Performs lived-in routines around the house (counter, living room, window)
 * - Detects mosquito proximity (alertLevel 0..1)
 * - Winds up & executes rapid IK swat strikes with gust impulse & debris
 * - Exposes weak spots (Neck, Wrist) for Act I scouting & Act III injection
 */
export class HumanThreat {
  constructor(pbrModule) {
    this.group = new THREE.Group();
    this.group.name = 'HumanThreat';

    const skinMat = pbrModule.createSkinMaterial(0xdca386);
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.82 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.88 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.9 });

    // Legs & Torso
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.45, 0.36), pantsMat);
    legs.position.y = 0.725;
    legs.castShadow = true;
    this.group.add(legs);

    this.torso = new THREE.Group();
    this.torso.position.y = 1.45;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.05, 0.42), shirtMat);
    chest.position.y = 0.525;
    chest.castShadow = true;
    this.torso.add(chest);

    // Exposed Neck (Primary Weak Spot)
    this.neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 16), skinMat);
    this.neckMesh.position.y = 1.14;
    this.neckMesh.castShadow = true;
    this.torso.add(this.neckMesh);

    // Subtle weak-spot highlight ring (visible when scouting / Act III)
    const beaconGeo = new THREE.RingGeometry(0.14, 0.18, 24);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xe84a4a,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    });
    this.neckBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    this.neckBeacon.position.set(0, 1.16, 0.16);
    this.torso.add(this.neckBeacon);

    // Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 1.38;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), skinMat);
    headMesh.scale.set(0.92, 1.12, 0.98);
    headMesh.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hair.position.y = 0.03;
    this.headGroup.add(headMesh, hair);
    this.torso.add(this.headGroup);

    // Left resting arm (exposes wrist weak spot)
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.95, 12), skinMat);
    leftArm.position.set(-0.52, 0.52, 0.08);
    leftArm.rotation.z = 0.14;
    leftArm.castShadow = true;
    this.torso.add(leftArm);

    this.wristAnchor = new THREE.Object3D();
    this.wristAnchor.position.set(-0.58, 0.08, 0.12);
    this.torso.add(this.wristAnchor);

    // Right Swatting Arm (2-Bone Analytical IK Chain)
    this.upperLen = 0.62;
    this.foreLen = 0.58;
    this.shoulderPivot = new THREE.Group();
    this.shoulderPivot.position.set(0.50, 0.95, 0.02);
    this.torso.add(this.shoulderPivot);

    const upperArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, this.upperLen, 12), shirtMat);
    upperArmMesh.position.y = -this.upperLen * 0.5;
    upperArmMesh.castShadow = true;
    this.shoulderPivot.add(upperArmMesh);

    this.elbowPivot = new THREE.Group();
    this.elbowPivot.position.set(0, -this.upperLen, 0);
    this.shoulderPivot.add(this.elbowPivot);

    const foreArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.062, this.foreLen, 12), skinMat);
    foreArmMesh.position.y = -this.foreLen * 0.5;
    foreArmMesh.castShadow = true;
    this.elbowPivot.add(foreArmMesh);

    // Articulated Swatting Hand (Palm + 5 Fingers)
    this.handGroup = new THREE.Group();
    this.handGroup.position.set(0, -this.foreLen, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.06), skinMat);
    palm.position.y = -0.12;
    palm.castShadow = true;
    this.handGroup.add(palm);

    for (let f = 0; f < 5; f++) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.18, 6), skinMat);
      finger.position.set(-0.09 + f * 0.045, -0.31, 0);
      this.handGroup.add(finger);
    }
    this.elbowPivot.add(this.handGroup);

    this.group.add(this.torso);

    // Routine waypoints inside the suburban house
    this.waypoints = [
      new THREE.Vector3(1.8, 0, -2.0), // Near kitchen counter / hot coffee mug
      new THREE.Vector3(-1.4, 0, -0.8), // Center room near ceiling fan
      new THREE.Vector3(2.2, 0, 2.2), // Near living window blinds
      new THREE.Vector3(-1.2, 0, 2.6)
    ];
    this.wpIndex = 0;
    this.waitTimer = 2.0;

    // Awareness & Swat State Machine
    this.alertLevel = 0; // 0..1
    this.swatState = 'idle'; // idle | windup | strike | recover
    this.swatTimer = 0;
    this.swatTarget = new THREE.Vector3();
    this.ikTargetWorld = new THREE.Vector3();
    this.handWorldPos = new THREE.Vector3();
    this.group.position.copy(this.waypoints[0]);
  }

  getNeckWorldPosition(out = new THREE.Vector3()) {
    this.neckMesh.getWorldPosition(out);
    return out;
  }

  getWristWorldPosition(out = new THREE.Vector3()) {
    this.wristAnchor.getWorldPosition(out);
    return out;
  }

  getHandWorldPosition(out = new THREE.Vector3()) {
    this.handGroup.getWorldPosition(out);
    return out;
  }

  // Analytical 2-bone IK solver positioning elbow & wrist toward worldTarget
  _solveArmIK(worldTarget) {
    const shoulderWorld = new THREE.Vector3();
    this.shoulderPivot.getWorldPosition(shoulderWorld);

    // Convert target into torso-local space relative to shoulder
    const localTarget = worldTarget.clone();
    this.torso.worldToLocal(localTarget);
    localTarget.sub(this.shoulderPivot.position);

    const maxReach = (this.upperLen + this.foreLen) * 0.96;
    const dist = THREE.MathUtils.clamp(localTarget.length(), 0.2, maxReach);
    const dir = localTarget.clone().normalize();

    // Law of cosines for shoulder/elbow bend
    const a = this.upperLen;
    const b = this.foreLen;
    const cosAngleA = THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1);
    const cosAngleB = THREE.MathUtils.clamp((a * a + b * b - dist * dist) / (2 * a * b), -1, 1);

    const angleA = Math.acos(cosAngleA);
    const elbowBend = Math.PI - Math.acos(cosAngleB);

    // Orient shoulderPivot so -Y points toward dir, then pitch back by angleA
    const down = new THREE.Vector3(0, -1, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(down, dir);
    const bendAxis = new THREE.Vector3(1, 0, 0);
    const qBend = new THREE.Quaternion().setFromAxisAngle(bendAxis, -angleA);
    this.shoulderPivot.quaternion.copy(q).multiply(qBend);

    this.elbowPivot.rotation.set(elbowBend, 0, 0);
  }

  triggerFinalSwat(targetPos) {
    this.swatState = 'strike';
    this.swatTimer = 0.0;
    this.swatTarget.copy(targetPos);
    this.alertLevel = 1.0;
  }

  update(dt, elapsed, { playerPos, timeScale = 1.0, aggression = 1.0, onSwatHit }) {
    const simDt = dt * timeScale;
    const neckPos = this.getNeckWorldPosition();
    const distToPlayer = neckPos.distanceTo(playerPos);

    // Breathing animation
    this.torso.position.y = 1.45 + Math.sin(elapsed * 2.2) * 0.018;
    this.neckBeacon.material.opacity = 0.25 + Math.sin(elapsed * 4.5) * 0.2;

    // 1. Patrol routine when not actively swatting
    if (this.swatState === 'idle') {
      const wp = this.waypoints[this.wpIndex];
      const toWp = wp.clone().sub(this.group.position);
      toWp.y = 0;
      if (toWp.length() < 0.25) {
        this.waitTimer -= simDt;
        if (this.waitTimer <= 0) {
          this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
          this.waitTimer = 2.6 + Math.random() * 2.0;
        }
      } else {
        toWp.normalize();
        this.group.position.addScaledVector(toWp, 0.85 * simDt);
        const targetYaw = Math.atan2(toWp.x, toWp.z);
        this.group.rotation.y = THREE.MathUtils.lerp(this.group.rotation.y, targetYaw, Math.min(1, simDt * 3.0));
      }
    }

    // 2. Awareness / Alertness when mosquito buzzes close
    const senseRadius = 3.2 * aggression;
    if (distToPlayer < senseRadius) {
      this.alertLevel = Math.min(1, this.alertLevel + simDt * (0.48 * aggression) * (1.2 - distToPlayer / senseRadius));
      // Turn head toward mosquito
      const lookLocal = playerPos.clone();
      this.group.worldToLocal(lookLocal);
      const headYaw = THREE.MathUtils.clamp(Math.atan2(lookLocal.x, lookLocal.z), -0.85, 0.85);
      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, headYaw, Math.min(1, simDt * 6));
    } else {
      this.alertLevel = Math.max(0, this.alertLevel - simDt * 0.28);
      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, 0, Math.min(1, simDt * 3));
    }

    // 3. IK Swat State Machine
    const restPos = this.group.localToWorld(new THREE.Vector3(0.55, 1.52, 0.25));

    if (this.swatState === 'idle') {
      this.ikTargetWorld.lerp(restPos, Math.min(1, simDt * 6));
      if (this.alertLevel >= 0.92 && distToPlayer < 2.6) {
        this.swatState = 'windup';
        this.swatTimer = 0.55;
        this.swatTarget.copy(playerPos);
      }
    } else if (this.swatState === 'windup') {
      const windupPos = this.group.localToWorld(new THREE.Vector3(0.95, 2.55, -0.25));
      this.ikTargetWorld.lerp(windupPos, Math.min(1, simDt * 9));
      this.swatTarget.lerp(playerPos, Math.min(1, simDt * 5));
      this.swatTimer -= simDt;
      if (this.swatTimer <= 0) {
        this.swatState = 'strike';
        this.swatTimer = 0.22;
      }
    } else if (this.swatState === 'strike') {
      this.ikTargetWorld.lerp(this.swatTarget, Math.min(1, simDt * 28));
      this.swatTimer -= simDt;
      this.getHandWorldPosition(this.handWorldPos);
      if (this.handWorldPos.distanceTo(playerPos) < 0.72 && onSwatHit) {
        onSwatHit(this.handWorldPos.clone());
        this.swatState = 'recover';
        this.swatTimer = 1.1;
      } else if (this.swatTimer <= 0) {
        this.swatState = 'recover';
        this.swatTimer = 1.0;
      }
    } else if (this.swatState === 'recover') {
      this.ikTargetWorld.lerp(restPos, Math.min(1, simDt * 4));
      this.alertLevel = Math.max(0.25, this.alertLevel - simDt * 0.45);
      this.swatTimer -= simDt;
      if (this.swatTimer <= 0) {
        this.swatState = 'idle';
      }
    }

    this._solveArmIK(this.ikTargetWorld);
  }
}
