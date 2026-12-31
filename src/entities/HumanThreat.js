import * as THREE from 'three';

/**
 * Sculpted Anatomical Human Threat (Arthur Vance) with 2-Bone Analytical IK Swatting Arm
 * - Sculpted LatheGeometry torso, natural broad shoulders, belt & henley placket
 * - Anatomical tapered legs with walking stride, sculpted head/jaw/stubble/hair
 * - Rolled-sleeve left forearm with wristwatch (wrist weak spot) & carotid neck weak spot
 * - Articulated 2-bone IK right swatting arm with curved palm, thumb & 4 fingers
 */
export class HumanThreat {
  constructor(pbrModule) {
    this.group = new THREE.Group();
    this.group.name = 'HumanThreat';

    const skinMat = pbrModule.createSkinMaterial(0xe5b08f);
    const stubbleMat = pbrModule.createSkinMaterial(0xc49275);
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xcabfa8, roughness: 0.82 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xb6a991, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x354961, roughness: 0.85 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x2f1e14, roughness: 0.55 });
    const metalMat = pbrModule.createMetalMaterial(0xc2b280, 0.25);
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x282624, roughness: 0.65 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x241a13, roughness: 0.88 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.2 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x3a5266, roughness: 0.2 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.1 });

    // --- Pelvis / Hips ---
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 14), pantsMat);
    pelvis.scale.set(1.22, 0.72, 0.78);
    pelvis.position.y = 1.42;
    this.group.add(pelvis);

    // --- Anatomical Articulated Legs (Left & Right Pivots for Walking Stride) ---
    const buildLeg = (side) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.17, 1.38, 0);

      // Sculpted thigh -> knee -> calf
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.52, 8, 14), pantsMat);
      thigh.position.y = -0.34;
      thigh.castShadow = true;

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.52, 8, 14), pantsMat);
      calf.position.y = -0.94;
      calf.castShadow = true;

      // Layered sneaker with white rubber sole
      const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 6, 10), shoeMat);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.position.set(0, -1.29, 0.06);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.34), soleMat);
      sole.position.set(0, -1.35, 0.06);

      legPivot.add(thigh, calf, shoeUpper, sole);
      return legPivot;
    };

    this.legL = buildLeg(-1);
    this.legR = buildLeg(1);
    this.group.add(this.legL, this.legR);

    // --- Sculpted Muscular Torso (LatheGeometry profile) ---
    this.torso = new THREE.Group();
    this.torso.position.y = 1.44;

    const torsoProfile = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.28, 0.04),  // Waist
      new THREE.Vector2(0.29, 0.28),  // Mid-abdomen
      new THREE.Vector2(0.34, 0.62),  // Lower ribcage
      new THREE.Vector2(0.39, 0.88),  // Broad chest/pectorals
      new THREE.Vector2(0.35, 1.02),  // Upper traps/shoulders
      new THREE.Vector2(0.16, 1.08),  // Collar base
      new THREE.Vector2(0.01, 1.08)
    ];
    const chestGeo = new THREE.LatheGeometry(torsoProfile, 22);
    chestGeo.scale(1.18, 1.0, 0.64);
    const chest = new THREE.Mesh(chestGeo, shirtMat);
    chest.castShadow = true;
    chest.receiveShadow = true;
    this.torso.add(chest);

    // Leather belt + brass buckle
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.032, 8, 24), beltMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.16, 0.68, 1);
    belt.position.y = 0.05;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.03), metalMat);
    buckle.position.set(0, 0.05, 0.21);
    this.torso.add(belt, buckle);

    // Henley collar & button placket
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.02), collarMat);
    placket.position.set(0, 0.90, 0.24);
    this.torso.add(placket);
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), beltMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, 0.98 - b * 0.075, 0.255);
      this.torso.add(btn);
    }

    // Rounded Shoulder Deltoids
    const deltoidL = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), shirtMat);
    deltoidL.position.set(-0.46, 0.92, 0.0);
    const deltoidR = deltoidL.clone();
    deltoidR.position.x = 0.46;
    this.torso.add(deltoidL, deltoidR);

    // --- Exposed Carotid Neck (Primary Weak Spot) ---
    this.neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.28, 18), skinMat);
    this.neckMesh.position.y = 1.16;
    this.neckMesh.castShadow = true;
    this.torso.add(this.neckMesh);

    this.neckBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xff4b56,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.neckBeacon = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.195, 24), this.neckBeaconMat);
    this.neckBeacon.position.set(0, 1.17, 0.16);
    this.torso.add(this.neckBeacon);

    // --- Sculpted Head & Expressive Face ---
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 1.44;

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 22, 18), skinMat);
    cranium.scale.set(0.92, 1.08, 1.0);
    cranium.position.y = 0.04;
    cranium.castShadow = true;

    // Sculpted jaw & stubble chin
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), stubbleMat);
    jaw.scale.set(0.88, 0.92, 0.92);
    jaw.position.set(0, -0.09, 0.04);

    // Layered dark hair (crown + side sweeps)
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.224, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairTop.scale.set(0.95, 1.05, 1.04);
    hairTop.position.set(0, 0.07, -0.01);
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), hairMat);
    hairBack.scale.set(0.9, 0.95, 0.7);
    hairBack.position.set(0, 0.02, -0.06);

    // Eyes (sclera + iris + pupil), brows, nose bridge, mouth, ears
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), eyeWhiteMat);
    eyeL.position.set(-0.076, 0.03, 0.185);
    const irisL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), irisMat);
    irisL.position.set(-0.076, 0.03, 0.206);
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pupilMat);
    pupilL.position.set(-0.076, 0.03, 0.218);

    const eyeR = eyeL.clone(); eyeR.position.x = 0.076;
    const irisR = irisL.clone(); irisR.position.x = 0.076;
    const pupilR = pupilL.clone(); pupilR.position.x = 0.076;

    const browGeo = new THREE.BoxGeometry(0.078, 0.018, 0.028);
    const browL = new THREE.Mesh(browGeo, hairMat);
    browL.position.set(-0.076, 0.08, 0.195);
    browL.rotation.z = -0.08;
    const browR = browL.clone();
    browR.position.x = 0.076;
    browR.rotation.z = 0.08;

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.085, 8), skinMat);
    nose.position.set(0, -0.015, 0.218);
    nose.rotation.x = Math.PI * 0.44;

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.02), new THREE.MeshStandardMaterial({ color: 0x99584a, roughness: 0.7 }));
    mouth.position.set(0, -0.105, 0.192);

    const earGeo = new THREE.SphereGeometry(0.042, 8, 8);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.scale.set(0.4, 1.05, 0.72);
    earL.position.set(-0.20, 0.01, 0);
    const earR = earL.clone();
    earR.position.x = 0.20;

    this.headGroup.add(cranium, jaw, hairTop, hairBack, eyeL, irisL, pupilL, eyeR, irisR, pupilR, browL, browR, nose, mouth, earL, earR);
    this.torso.add(this.headGroup);

    // --- Left Resting Arm (Rolled sleeve + anatomical forearm + wristwatch weak spot) ---
    const leftUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.36, 8, 12), shirtMat);
    leftUpper.position.set(-0.50, 0.68, 0.03);
    leftUpper.rotation.z = 0.12;
    const leftCuff = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 14), collarMat);
    leftCuff.rotation.x = Math.PI / 2;
    leftCuff.position.set(-0.53, 0.48, 0.05);

    const leftForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 8, 12), skinMat);
    leftForearm.position.set(-0.56, 0.22, 0.10);
    leftForearm.rotation.x = -0.18;
    leftForearm.castShadow = true;

    // Wristwatch band + face
    const watchBand = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.014, 8, 14), beltMat);
    watchBand.rotation.x = Math.PI / 2;
    watchBand.position.set(-0.57, 0.08, 0.13);
    const watchFace = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.015, 12), metalMat);
    watchFace.rotation.x = Math.PI / 2;
    watchFace.position.set(-0.57, 0.08, 0.19);

    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
    leftHand.scale.set(0.8, 1.15, 0.55);
    leftHand.position.set(-0.58, -0.05, 0.15);

    this.torso.add(leftUpper, leftCuff, leftForearm, watchBand, watchFace, leftHand);

    this.wristAnchor = new THREE.Object3D();
    this.wristAnchor.position.set(-0.58, 0.08, 0.18);
    this.torso.add(this.wristAnchor);

    this.wristBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xffa64b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.wristBeacon = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.175, 24), this.wristBeaconMat);
    this.wristBeacon.position.set(-0.58, 0.08, 0.20);
    this.torso.add(this.wristBeacon);

    // --- Right Swatting Arm (2-Bone Analytical IK Chain) ---
    this.upperLen = 0.58;
    this.foreLen = 0.54;
    this.shoulderPivot = new THREE.Group();
    this.shoulderPivot.position.set(0.49, 0.92, 0.02);
    this.torso.add(this.shoulderPivot);

    const upperArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.42, 8, 12), shirtMat);
    upperArmMesh.position.y = -this.upperLen * 0.5;
    upperArmMesh.castShadow = true;
    this.shoulderPivot.add(upperArmMesh);

    this.elbowPivot = new THREE.Group();
    this.elbowPivot.position.set(0, -this.upperLen, 0);
    this.shoulderPivot.add(this.elbowPivot);

    const foreArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.38, 8, 12), skinMat);
    foreArmMesh.position.y = -this.foreLen * 0.5;
    foreArmMesh.castShadow = true;
    this.elbowPivot.add(foreArmMesh);

    // Sculpted Swatting Hand (Curved Palm + Thumb + 4 Fingers)
    this.handGroup = new THREE.Group();
    this.handGroup.position.set(0, -this.foreLen, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.055), skinMat);
    palm.position.y = -0.11;
    palm.castShadow = true;
    this.handGroup.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 6, 8), skinMat);
    thumb.position.set(-0.13, -0.14, 0.02);
    thumb.rotation.z = 0.55;
    this.handGroup.add(thumb);

    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.14 + (f === 1 ? 0.02 : 0), 6, 8), skinMat);
      finger.position.set(-0.075 + f * 0.05, -0.29, 0);
      this.handGroup.add(finger);
    }
    this.elbowPivot.add(this.handGroup);

    this.group.add(this.torso);

    // Lived-in routine waypoints
    this.waypoints = [
      new THREE.Vector3(2.4, 0, -2.0),
      new THREE.Vector3(-0.8, 0, -0.8),
      new THREE.Vector3(1.8, 0, 2.2),
      new THREE.Vector3(-1.4, 0, 2.0)
    ];
    this.wpIndex = 0;
    this.waitTimer = 2.4;
    this.walkPhase = 0;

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

  setBeaconsVisible(visible) {
    this.neckBeacon.visible = visible;
    this.wristBeacon.visible = visible;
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

  update(dt, elapsed, { playerPos, timeScale = 1.0, aggression = 1.0, onSwatHit, freezePatrol = false }) {
    const simDt = dt * timeScale;
    const neckPos = this.getNeckWorldPosition();
    const distToPlayer = neckPos.distanceTo(playerPos);

    this.torso.position.y = 1.44 + Math.sin(elapsed * 2.2) * 0.016;
    const pulseOp = 0.45 + Math.sin(elapsed * 4.5) * 0.28;
    this.neckBeaconMat.opacity = pulseOp;
    this.wristBeaconMat.opacity = pulseOp;

    let isWalking = false;
    if (this.swatState === 'idle' && !freezePatrol) {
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
        isWalking = true;
        toWp.normalize();
        this.group.position.addScaledVector(toWp, 0.85 * simDt);
        const targetYaw = Math.atan2(toWp.x, toWp.z);
        this.group.rotation.y = THREE.MathUtils.lerp(this.group.rotation.y, targetYaw, Math.min(1, simDt * 3.0));
      }
    }

    // Natural leg stride animation
    if (isWalking) {
      this.walkPhase += simDt * 5.2;
      this.legL.rotation.x = Math.sin(this.walkPhase) * 0.34;
      this.legR.rotation.x = -Math.sin(this.walkPhase) * 0.34;
    } else {
      this.legL.rotation.x = THREE.MathUtils.lerp(this.legL.rotation.x, 0, Math.min(1, simDt * 6));
      this.legR.rotation.x = THREE.MathUtils.lerp(this.legR.rotation.x, 0, Math.min(1, simDt * 6));
    }

    // Awareness / Alertness
    if (!freezePatrol) {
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
    }

    const restPos = this.group.localToWorld(new THREE.Vector3(0.55, 1.50, 0.24));

    if (this.swatState === 'idle') {
      this.ikTargetWorld.lerp(restPos, Math.min(1, simDt * 6));
      if (!freezePatrol && this.alertLevel >= 0.92 && distToPlayer < 2.6) {
        this.swatState = 'windup';
        this.swatTimer = 0.6;
        this.swatTarget.copy(playerPos);
      }
    } else if (this.swatState === 'windup') {
      const windupPos = this.group.localToWorld(new THREE.Vector3(0.95, 2.58, -0.22));
      this.ikTargetWorld.lerp(windupPos, Math.min(1, simDt * 8));
      if (!freezePatrol) this.swatTarget.lerp(playerPos, Math.min(1, simDt * 5));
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
