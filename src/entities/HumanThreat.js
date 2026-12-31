import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Normal Civilian 3D Human Threat (Arthur Vance) powered by rigged GLB SkinnedMesh
 * (assets/models/arthur.glb — CesiumMan casual male human in jacket, shirt & trousers)
 * with skeletal walking animation, bone-attached Neck & Wrist weak spots, and swatting arm.
 */
export class HumanThreat {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'HumanThreat';

    // Root container rotated during Act III tragic collapse
    this.torso = new THREE.Group();
    this.group.add(this.torso);

    // Fallback anchors until GLB finishes loading
    this.neckAnchor = new THREE.Object3D();
    this.neckAnchor.position.set(0, 2.32, 0.08);
    this.torso.add(this.neckAnchor);

    this.wristAnchor = new THREE.Object3D();
    this.wristAnchor.position.set(-0.52, 1.35, 0.16);
    this.torso.add(this.wristAnchor);

    this.handAnchor = new THREE.Object3D();
    this.handAnchor.position.set(0.52, 1.35, 0.25);
    this.torso.add(this.handAnchor);

    // Weak-spot beacons (synced to live Neck & LeftHand bones)
    this.neckBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xff4b56,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthTest: false
    });
    this.neckBeacon = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.185, 24), this.neckBeaconMat);
    this.neckAnchor.add(this.neckBeacon);

    this.wristBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xffa64b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthTest: false
    });
    this.wristBeacon = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.165, 24), this.wristBeaconMat);
    this.wristAnchor.add(this.wristBeacon);

    this.modelLoaded = false;
    this.mixer = null;
    this.walkAction = null;
    this.bones = {
      neck: null,
      head: null,
      leftHand: null,
      rightArm: null,
      rightForeArm: null,
      rightHand: null
    };

    // Routine waypoints inside the suburban house
    this.waypoints = [
      new THREE.Vector3(2.4, 0, -2.0),
      new THREE.Vector3(-0.8, 0, -0.8),
      new THREE.Vector3(1.8, 0, 2.2),
      new THREE.Vector3(-1.4, 0, 2.0)
    ];
    this.wpIndex = 0;
    this.waitTimer = 2.4;

    this.alertLevel = 0;
    this.swatState = 'idle'; // idle | windup | strike | recover
    this.swatTimer = 0;
    this.swatBlend = 0;
    this.swatTarget = new THREE.Vector3();
    this.handWorldPos = new THREE.Vector3();
    this.headYawCurrent = 0;

    this.group.position.copy(this.waypoints[0]);
    this._loadGLB();
  }

  _loadGLB() {
    const loader = new GLTFLoader();
    loader.load(
      './assets/models/arthur.glb',
      (gltf) => {
        const model = gltf.scene;

        // Auto-scale to realistic micro-scale house human height (~2.78 units) & ground on y = 0
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.01 ? 2.78 / size.y : 1.72;
        model.scale.setScalar(scale);

        // CesiumMan faces +X by default -> rotate -PI/2 so Arthur faces +Z
        model.rotation.y = -Math.PI / 2;

        // Recompute box to plant feet cleanly on floor y = 0
        model.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(model);
        model.position.y -= scaledBox.min.y;

        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            if (obj.material) {
              obj.material.roughness = 0.72;
              obj.material.metalness = 0.04;
            }
          }
          if (obj.isBone) {
            const n = obj.name;
            if (n === 'Skeleton_neck_joint_1') this.bones.neck = obj;
            else if (n === 'Skeleton_neck_joint_2') this.bones.head = obj;
            else if (n === 'Skeleton_arm_joint_L__2_') this.bones.leftHand = obj;
            else if (n === 'Skeleton_arm_joint_R') this.bones.rightArm = obj;
            else if (n === 'Skeleton_arm_joint_R__2_') this.bones.rightForeArm = obj;
            else if (n === 'Skeleton_arm_joint_R__3_') this.bones.rightHand = obj;
          }
        });

        this.torso.add(model);

        if (gltf.animations && gltf.animations.length > 0) {
          this.mixer = new THREE.AnimationMixer(model);
          this.walkAction = this.mixer.clipAction(gltf.animations[0]);
          this.walkAction.play();
        }

        this.modelLoaded = true;
      },
      undefined,
      (err) => {
        console.error('Failed to load arthur.glb:', err);
      }
    );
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
    if (this.bones.neck) {
      this.bones.neck.getWorldPosition(out);
      return out;
    }
    this.neckAnchor.getWorldPosition(out);
    return out;
  }

  getWristWorldPosition(out = new THREE.Vector3()) {
    if (this.bones.leftHand) {
      this.bones.leftHand.getWorldPosition(out);
      return out;
    }
    this.wristAnchor.getWorldPosition(out);
    return out;
  }

  getHandWorldPosition(out = new THREE.Vector3()) {
    if (this.bones.rightHand) {
      this.bones.rightHand.getWorldPosition(out);
      return out;
    }
    this.handAnchor.getWorldPosition(out);
    return out;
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

    const pulseOp = 0.48 + Math.sin(elapsed * 4.5) * 0.26;
    this.neckBeaconMat.opacity = pulseOp;
    this.wristBeaconMat.opacity = pulseOp;

    // 1. Patrol routine & skeletal walking animation speed
    let isWalking = false;
    if (this.swatState === 'idle' && !freezePatrol) {
      const wp = this.waypoints[this.wpIndex];
      const toWp = wp.clone().sub(this.group.position);
      toWp.y = 0;
      if (toWp.length() < 0.28) {
        this.waitTimer -= simDt;
        if (this.waitTimer <= 0) {
          this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
          this.waitTimer = 3.0 + Math.random() * 2.2;
        }
      } else {
        isWalking = true;
        toWp.normalize();
        this.group.position.addScaledVector(toWp, 0.92 * simDt);
        const targetYaw = Math.atan2(toWp.x, toWp.z);
        this.group.rotation.y = THREE.MathUtils.lerp(this.group.rotation.y, targetYaw, Math.min(1, simDt * 3.5));
      }
    }

    if (this.mixer && this.walkAction) {
      const targetAnimSpeed = isWalking ? 0.95 : 0.0;
      this.walkAction.timeScale = THREE.MathUtils.lerp(this.walkAction.timeScale, targetAnimSpeed, Math.min(1, dt * 6));
      this.mixer.update(simDt);
    }

    // 2. Awareness & Head tracking toward mosquito
    let targetHeadYaw = 0;
    if (!freezePatrol) {
      const senseRadius = 3.4 * aggression;
      if (distToPlayer < senseRadius) {
        this.alertLevel = Math.min(1, this.alertLevel + simDt * (0.44 * aggression) * (1.2 - distToPlayer / senseRadius));
        const lookLocal = playerPos.clone();
        this.group.worldToLocal(lookLocal);
        targetHeadYaw = THREE.MathUtils.clamp(Math.atan2(lookLocal.x, lookLocal.z), -0.7, 0.7);
      } else {
        this.alertLevel = Math.max(0, this.alertLevel - simDt * 0.28);
      }
    }
    this.headYawCurrent = THREE.MathUtils.lerp(this.headYawCurrent, targetHeadYaw, Math.min(1, simDt * 5.5));
    if (this.bones.head) {
      this.bones.head.rotation.z += this.headYawCurrent * 0.65;
    }

    // 3. Swat state machine driving Arthur's right arm bones
    if (this.swatState === 'idle') {
      this.swatBlend = THREE.MathUtils.lerp(this.swatBlend, 0, Math.min(1, simDt * 6));
      if (!freezePatrol && this.alertLevel >= 0.92 && distToPlayer < 2.6) {
        this.swatState = 'windup';
        this.swatTimer = 0.6;
        this.swatTarget.copy(playerPos);
      }
    } else if (this.swatState === 'windup') {
      this.swatBlend = THREE.MathUtils.lerp(this.swatBlend, 1, Math.min(1, simDt * 8));
      if (!freezePatrol) this.swatTarget.lerp(playerPos, Math.min(1, simDt * 5));
      this.swatTimer -= simDt;
      if (this.swatTimer <= 0) {
        this.swatState = 'strike';
        this.swatTimer = 0.24;
      }
    } else if (this.swatState === 'strike') {
      this.swatTimer -= simDt;
      this.getHandWorldPosition(this.handWorldPos);
      if (this.handWorldPos.distanceTo(playerPos) < 0.95 && onSwatHit) {
        onSwatHit(this.handWorldPos.clone());
        this.swatState = 'recover';
        this.swatTimer = 1.1;
      } else if (this.swatTimer <= 0) {
        this.swatState = 'recover';
        this.swatTimer = 1.0;
      }
    } else if (this.swatState === 'recover') {
      this.swatBlend = THREE.MathUtils.lerp(this.swatBlend, 0, Math.min(1, simDt * 4));
      this.alertLevel = Math.max(0.25, this.alertLevel - simDt * 0.45);
      this.swatTimer -= simDt;
      if (this.swatTimer <= 0) {
        this.swatState = 'idle';
      }
    }

    if (this.bones.rightArm && this.bones.rightForeArm && this.swatBlend > 0.01) {
      if (this.swatState === 'windup') {
        this.bones.rightArm.rotation.y += 1.45 * this.swatBlend;
        this.bones.rightForeArm.rotation.y += 0.95 * this.swatBlend;
      } else if (this.swatState === 'strike') {
        this.bones.rightArm.rotation.y -= 1.25;
        this.bones.rightArm.rotation.z += 0.85;
        this.bones.rightForeArm.rotation.y -= 0.45;
      } else if (this.swatState === 'recover') {
        this.bones.rightArm.rotation.y += 0.55 * this.swatBlend;
      }
    }

    // Sync weak-spot visual beacons onto the live animated bones
    if (this.modelLoaded) {
      const nPos = this.getNeckWorldPosition();
      const wPos = this.getWristWorldPosition();
      this.torso.worldToLocal(nPos);
      this.torso.worldToLocal(wPos);
      this.neckAnchor.position.copy(nPos);
      this.neckAnchor.position.z += 0.14;
      this.wristAnchor.position.copy(wPos);
    }
  }
}
