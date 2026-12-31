import * as THREE from 'three';

/**
 * Lifelike Articulated Human Threat (Arthur Vance) with 2-Bone Analytical IK Swatting Arm
 * - Clearly visible sunlit clothing (oatmeal linen henley, slate-blue denim) + warm rim light
 * - Expressive head/face (eyes, brows, nose, ears), exposed neck & rolled-sleeve wrist weak spots
 * - Performs lived-in routines around the house & reacts with telegraphed IK swat strikes
 */
export class HumanThreat {
  constructor(pbrModule) {
    this.group = new THREE.Group();
    this.group.name = 'HumanThreat';

    const skinMat = pbrModule.createSkinMaterial(0xe5b293);
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xc8bca8, roughness: 0.78 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3e526b, roughness: 0.82 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2c2826, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2a1f18, roughness: 0.85 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.25 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.2 });

    // Legs (Two distinct legs + shoes)
    const legGeo = new THREE.CylinderGeometry(0.145, 0.115, 1.42, 14);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.18, 0.74, 0);
    legL.castShadow = true;
    const legR = legL.clone();
    legR.position.x = 0.18;
    this.group.add(legL, legR);

    const shoeGeo = new THREE.BoxGeometry(0.22, 0.12, 0.36);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.position.set(-0.18, 0.06, 0.06);
    const shoeR = shoeL.clone();
    shoeR.position.x = 0.18;
    this.group.add(shoeL, shoeR);

    // Torso
    this.torso = new THREE.Group();
    this.torso.position.y = 1.45;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.06, 0.42), shirtMat);
    chest.position.y = 0.53;
    chest.castShadow = true;
    chest.receiveShadow = true;
    this.torso.add(chest);

    // Subtle warm personal key/rim light so Arthur is always clearly legible against the room
    const keyLight = new THREE.PointLight(0xffe5c8, 2.2, 6.5, 1.4);
    keyLight.position.set(0.3, 1.5, 1.2);
    this.torso.add(keyLight);

    // Exposed Neck (Primary Weak Spot)
    this.neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.16, 0.28, 16), skinMat);
    this.neckMesh.position.y = 1.16;
    this.neckMesh.castShadow = true;
    this.torso.add(this.neckMesh);

    const beaconGeo = new THREE.RingGeometry(0.16, 0.21, 24);
    this.neckBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xff4b56,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.neckBeacon = new THREE.Mesh(beaconGeo, this.neckBeaconMat);
    this.neckBeacon.position.set(0, 1.17, 0.18);
    this.torso.add(this.neckBeacon);

    // Detailed Head & Face
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 1.44;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), skinMat);
    headMesh.scale.set(0.92, 1.14, 0.98);
    headMesh.castShadow = true;

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.252, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hair.position.y = 0.035;

    // Eyes, pupils, nose, eyebrows, ears
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeWhiteMat);
    eyeL.position.set(-0.085, 0.03, 0.205);
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
    pupilL.position.set(-0.085, 0.03, 0.232);

    const eyeR = eyeL.clone();
    eyeR.position.x = 0.085;
    const pupilR = pupilL.clone();
    pupilR.position.x = 0.085;

    const browGeo = new THREE.BoxGeometry(0.085, 0.02, 0.03);
    const browL = new THREE.Mesh(browGeo, hairMat);
    browL.position.set(-0.085, 0.085, 0.215);
    const browR = browL.clone();
    browR.position.x = 0.085;

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 8), skinMat);
    nose.position.set(0, -0.02, 0.24);
    nose.rotation.x = Math.PI * 0.45;

    const earGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.scale.set(0.45, 1.0, 0.75);
    earL.position.set(-0.22, 0.0, 0);
    const earR = earL.clone();
    earR.position.x = 0.22;

    this.headGroup.add(headMesh, hair, eyeL, pupilL, eyeR, pupilR, browL, browR, nose, earL, earR);
    this.torso.add(this.headGroup);

    // Left Arm (Rolled sleeve + exposed forearm/wrist weak spot)
    const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.092, 0.46, 12), shirtMat);
    leftSleeve.position.set(-0.52, 0.78, 0.04);
    leftSleeve.rotation.z = 0.14;
    const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.56, 12), skinMat);
    leftForearm.position.set(-0.58, 0.30, 0.09);
    leftForearm.rotation.z = 0.1;
    leftForearm.castShadow = true;
    this.torso.add(leftSleeve, leftForearm);

    this.wristAnchor = new THREE.Object3D();
    this.wristAnchor.position.set(-0.62, 0.08, 0.16);
    this.torso.add(this.wristAnchor);

    this.wristBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xffa64b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.wristBeacon = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.18, 24), this.wristBeaconMat);
    this.wristBeacon.position.set(-0.62, 0.08, 0.18);
    this.torso.add(this.wristBeacon);

    // Right Swatting Arm (2-Bone Analytical IK Chain)
    this.upperLen = 0.62;
    this.foreLen = 0.58;
    this.shoulderPivot = new THREE.Group();
    this.shoulderPivot.position.set(0.51, 0.95, 0.02);
    this.torso.add(this.shoulderPivot);

    const upperArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.088, this.upperLen, 12), shirtMat);
    upperArmMesh.position.y = -this.upperLen * 0.5;
    upperArmMesh.castShadow = true;
    this.shoulderPivot.add(upperArmMesh);

    this.elbowPivot = new THREE.Group();
    this.elbowPivot.position.set(0, -this.upperLen, 0);
    this.shoulderPivot.add(this.elbowPivot);

    const foreArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.064, this.foreLen, 12), skinMat);
    foreArmMesh.position.y = -this.foreLen * 0.5;
    foreArmMesh.castShadow = true;
    this.elbowPivot.add(foreArmMesh);

    // Articulated Swatting Hand (Palm + 5 Fingers)
    this.handGroup = new THREE.Group();
    this.handGroup.position.set(0, -this.foreLen, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.065), skinMat);
    palm.position.y = -0.12;
    palm.castShadow = true;
    this.handGroup.add(palm);

    for (let f = 0; f < 5; f++) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.014, 0.18, 6), skinMat);
      finger.position.set(-0.09 + f * 0.045, -0.31, 0);
      this.handGroup.add(finger);
    }
    this.elbowPivot.add(this.handGroup);

    this.group.add(this.torso);

    // Lived-in routine waypoints inside the suburban house
    this.waypoints = [
      new THREE.Vector3(2.2, 0, -2.0), // Near kitchen counter / hot coffee mug
      new THREE.Vector3(-1.2, 0, -0.8), // Center room
      new THREE.Vector3(1.8, 0, 2.2), // Living area
      new THREE.Vector3(-1.5, 0, 2.2) // Near dining table
    ];
    this.wpIndex = 0;
    this.waitTimer = 2.4;

    this.alertLevel = 0;
    this.swatState = 'idle';
    this.swatTimer = 0;
    this.swatTarget = new THREE.Vector3();
    this.ikTargetWorld = new THREE.Vector3();
    this.handWorldPos = new THREE.Vector3();
    this.group.position.copy(this.waypoints[0]);
  }

  setWeakSpotColors({ wristDone, neckDone }) {
    this.wristBeaconMat.color.setHex(wristDone ? 0x48f59b : 0xffa64b);
    this.neckBeaconMat.color.setHex(neckDone ? 0x48f59b : 0xff4b56);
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

  _solveArmIK(worldTarget) {
    const localTarget = worldTarget.clone();
    this.torso.worldToLocal(localTarget);
    localTarget.sub(this.shoulderPivot.position);

    const maxReach = (this.upperLen + this.foreLen) * 0.96;
    const dist = THREE.MathUtils.clamp(localTarget.length(), 0.2, maxReach);
    const dir = localTarget.clone().normalize();

    const a = this.upperLen;
    const b = this.foreLen;
    const cosAngleA = THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1);
    const cosAngleB = THREE.MathUtils.clamp((a * a + b * b - dist * dist) / (2 * a * b), -1, 1);

    const angleA = Math.acos(cosAngleA);
    const elbowBend = Math.PI - Math.acos(cosAngleB);

    const down = new THREE.Vector3(0, -1, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(down, dir);
    const qBend = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -angleA);
    this.shoulderPivot.quaternion.copy(q).multiply(qBend);

    this.elbowPivot.rotation.set(elbowBend, 0, 0);
  }

  raiseClimaxHand(targetPos) {
    this.swatState = 'windup';
    this.swatTimer = 1.6;
    this.swatTarget.copy(targetPos);
    this.alertLevel = 1.0;
  }

  triggerFinalSwat(targetPos) {
    this.swatState = 'strike';
    this.swatTimer = 0.25;
    this.swatTarget.copy(targetPos);
    this.alertLevel = 1.0;
  }

  update(dt, elapsed, { playerPos, timeScale = 1.0, aggression = 1.0, onSwatHit }) {
    const simDt = dt * timeScale;
    const neckPos = this.getNeckWorldPosition();
    const distToPlayer = neckPos.distanceTo(playerPos);

    this.torso.position.y = 1.45 + Math.sin(elapsed * 2.2) * 0.018;
    const pulseOp = 0.45 + Math.sin(elapsed * 4.5) * 0.28;
    this.neckBeaconMat.opacity = pulseOp;
    this.wristBeaconMat.opacity = pulseOp;

    // 1. Patrol routine when idle
    if (this.swatState === 'idle') {
      const wp = this.waypoints[this.wpIndex];
      const toWp = wp.clone().sub(this.group.position);
      toWp.y = 0;
      if (toWp.length() < 0.25) {
        this.waitTimer -= simDt;
        if (this.waitTimer <= 0) {
          this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
          this.waitTimer = 3.0 + Math.random() * 2.2;
        }
      } else {
        toWp.normalize();
        this.group.position.addScaledVector(toWp, 0.85 * simDt);
        const targetYaw = Math.atan2(toWp.x, toWp.z);
        this.group.rotation.y = THREE.MathUtils.lerp(this.group.rotation.y, targetYaw, Math.min(1, simDt * 3.0));
      }
    }

    // 2. Awareness / Alertness when mosquito buzzes close
    const senseRadius = 3.4 * aggression;
    if (distToPlayer < senseRadius) {
      this.alertLevel = Math.min(1, this.alertLevel + simDt * (0.44 * aggression) * (1.2 - distToPlayer / senseRadius));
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
        this.swatTimer = 0.6;
        this.swatTarget.copy(playerPos);
      }
    } else if (this.swatState === 'windup') {
      const windupPos = this.group.localToWorld(new THREE.Vector3(0.95, 2.58, -0.22));
      this.ikTargetWorld.lerp(windupPos, Math.min(1, simDt * 8));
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
