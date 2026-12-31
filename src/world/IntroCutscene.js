import * as THREE from 'three';
import { MosquitoModel } from '../entities/MosquitoModel.js';

/**
 * Opening 4-Shot Real-Time 3D Cinematic Cutscene
 * Shot 1 (0.0 - 4.6s): Lyra approaches Arthur Vance to feed.
 * Shot 2 (4.6 - 8.2s): Arthur spots her and fatally swats her onto the granite counter.
 * Shot 3 (8.2 - 12.6s): Protagonist mosquito waits at the window, then flies inside looking for her.
 * Shot 4 (12.6 - 17.6s): Protagonist finds Lyra's mutilated body, grieves, and vows revenge -> Act I begins.
 */
export class IntroCutscene {
  constructor(scene, pbrModule) {
    this.scene = scene;
    this.active = false;
    this.elapsed = 0;
    this.duration = 17.6;
    this.swatFired = false;

    // Create Lyra (wife mosquito) for Shots 1 & 2 (no extra PointLight)
    this.lyraModel = new MosquitoModel(pbrModule, null, false);
    this.lyraModel.group.scale.setScalar(1.05);
    this.lyraModel.group.visible = false;
    this.scene.add(this.lyraModel.group);

    this.elOverlay = document.getElementById('cutscene-overlay');
    this.elShotTag = document.getElementById('cutscene-tag');
    this.elSubtitle = document.getElementById('cutscene-subtitle');
    this.elSkipBtn = document.getElementById('btn-skip-cutscene');
    this.onComplete = null;

    if (this.elSkipBtn) {
      this.elSkipBtn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.finish();
      });
    }
  }

  start({ human, act1House, controller, onComplete }) {
    this.active = true;
    this.elapsed = 0;
    this.swatFired = false;
    this.onComplete = onComplete;

    // Position Arthur beside the kitchen counter for the feeding/swat scene
    human.group.position.set(4.65, 0, -2.25);
    human.group.rotation.y = Math.PI * 0.45;
    human.swatState = 'idle';
    human.alertLevel = 0;
    human.setBeaconsVisible(false);

    // Hide Lyra's corpse until Shot 2 swat lands
    if (act1House.lyraCorpse) act1House.lyraCorpse.visible = false;
    if (act1House.lyraBeacon) act1House.lyraBeacon.visible = false;

    this.lyraModel.group.visible = true;
    this.lyraModel.group.position.set(3.4, 2.55, -2.4);

    controller.cinematicOverride = true;
    controller.enabled = false;

    if (this.elOverlay) this.elOverlay.classList.add('active');
    document.getElementById('diegetic-hud').style.opacity = '0';
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.lyraModel.group.visible = false;
    if (this.elOverlay) this.elOverlay.classList.remove('active');
    document.getElementById('diegetic-hud').style.opacity = '1';
    if (this.onComplete) this.onComplete();
  }

  update(dt, globalElapsed, { camera, human, act1House, controller, particles, audio }) {
    if (!this.active) return false;

    this.elapsed += dt;
    const t = this.elapsed;

    // Allow Space / Escape to skip cutscene
    if (controller.keys.has('Escape')) {
      this.finish();
      return false;
    }

    const neckPos = human.getNeckWorldPosition();
    const corpsePos = new THREE.Vector3(5.9, 1.84, -2.1);

    if (t < 4.6) {
      // --- SHOT 1: Lyra flies nervously toward Arthur's exposed neck ---
      const p = t / 4.6;
      const lyraPos = new THREE.Vector3(
        THREE.MathUtils.lerp(3.2, neckPos.x - 0.35, p),
        THREE.MathUtils.lerp(2.75, neckPos.y + 0.05, p) + Math.sin(t * 5.0) * 0.06,
        THREE.MathUtils.lerp(-2.6, neckPos.z + 0.25, p)
      );
      this.lyraModel.group.position.copy(lyraPos);
      this.lyraModel.group.lookAt(neckPos);
      this.lyraModel.update(dt, globalElapsed, { speed: 2.0, isDashing: false, isLanded: false });

      // Protagonist stays hidden outside window during Shots 1-2
      controller.model.group.position.set(0, 3.1, -9.0);

      // Cinematic close-up tracking shot on Lyra & Arthur
      camera.position.set(lyraPos.x - 0.9, lyraPos.y + 0.28, lyraPos.z + 1.35);
      camera.lookAt(neckPos.clone().lerp(lyraPos, 0.45));

      this.elShotTag.textContent = 'PROLOGUE · THE FEEDING';
      this.elSubtitle.textContent = '“Lyra only needed a single drop to carry our brood through the coming frost...”';
    } else if (t < 8.2) {
      // --- SHOT 2: Arthur spots Lyra and delivers the fatal swat ---
      const localT = t - 4.6;
      const targetPos = neckPos.clone().add(new THREE.Vector3(-0.22, 0.02, 0.22));

      if (localT < 1.35) {
        this.lyraModel.group.position.copy(targetPos);
        this.lyraModel.update(dt, globalElapsed, { speed: 1.0, isDashing: false, isLanded: true });
        if (human.swatState === 'idle') {
          human.raiseClimaxHand(targetPos);
        }
        camera.position.set(3.2, 2.55, -0.7);
        camera.lookAt(targetPos);
      } else {
        if (!this.swatFired) {
          this.swatFired = true;
          human.triggerFinalSwat(targetPos);
          audio.playSwatImpact();
          particles.emitSwatBurst(targetPos, 75);
          particles.emitBloodDroplets(corpsePos, 28);
          this.lyraModel.group.visible = false;
          if (act1House.lyraCorpse) act1House.lyraCorpse.visible = true;
        }
        // Impact shake & slow cut toward counter
        const shake = Math.max(0, 1 - (localT - 1.35) * 1.4) * 0.14;
        camera.position.set(
          3.4 + (Math.random() - 0.5) * shake,
          2.45 + (Math.random() - 0.5) * shake,
          -0.8
        );
        camera.lookAt(corpsePos);
      }

      this.elShotTag.textContent = 'PROLOGUE · THE FATAL PALM';
      this.elSubtitle.textContent = '“One careless slap from Arthur Vance ended everything in an instant.”';
    } else if (t < 12.6) {
      // --- SHOT 3: Protagonist waits by the twilight window, then flies inside ---
      const p = (t - 8.2) / 4.4;
      const protagPos = new THREE.Vector3(
        THREE.MathUtils.lerp(-0.4, 2.8, Math.max(0, (p - 0.25) / 0.75)),
        THREE.MathUtils.lerp(3.15, 2.65, p) + Math.sin(t * 6.0) * 0.05,
        THREE.MathUtils.lerp(-8.2, -3.8, Math.max(0, (p - 0.25) / 0.75))
      );
      controller.model.group.position.copy(protagPos);
      controller.model.group.lookAt(corpsePos);
      controller.model.update(dt, globalElapsed, { speed: 3.2, isDashing: false, isLanded: false });

      camera.position.set(protagPos.x - 1.1, protagPos.y + 0.35, protagPos.z - 1.0);
      camera.lookAt(protagPos.clone().lerp(corpsePos, 0.35));

      this.elShotTag.textContent = 'PROLOGUE · THE SEARCH';
      this.elSubtitle.textContent = '“I waited at the eaves until dusk bled out. When she never came back, I flew inside to find her.”';
    } else if (t < this.duration) {
      // --- SHOT 4: Discovery of Lyra's mutilated body, grief & vow of revenge ---
      const p = (t - 12.6) / (this.duration - 12.6);
      const hoverPos = corpsePos.clone().add(new THREE.Vector3(-0.34, 0.22 + Math.sin(t * 3.5) * 0.02, 0.14));
      controller.model.group.position.copy(hoverPos);
      controller.model.group.lookAt(corpsePos);
      controller.model.update(dt, globalElapsed, { speed: 0.4, isDashing: false, isLanded: false });

      // Slow mournful orbital close-up around Lyra's broken body & grieving husband
      const orbitAngle = -0.5 + p * 1.15;
      camera.position.set(
        corpsePos.x - Math.cos(orbitAngle) * 1.15,
        corpsePos.y + 0.42 + p * 0.18,
        corpsePos.z + Math.sin(orbitAngle) * 1.15
      );
      camera.lookAt(corpsePos);

      this.elShotTag.textContent = 'PROLOGUE · VOW OF VENGEANCE';
      this.elSubtitle.textContent = '“He didn’t even wipe the counter clean. Rest now, Lyra... I swear by the Swarm, Arthur Vance will pay.”';
    } else {
      this.finish();
      return false;
    }

    // Keep Arthur's IK arm updating smoothly during cutscene
    human.update(dt, globalElapsed, {
      playerPos: this.lyraModel.group.position,
      timeScale: 1.0,
      aggression: 1.0,
      freezePatrol: true
    });

    return true;
  }
}
