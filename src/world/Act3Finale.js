import * as THREE from 'three';

/**
 * Act III – The Climax (Ultra-Cinematic Tragic Sacrifice)
 * - High-stakes infiltration & slow-motion proximity lock on Arthur's neck
 * - Multi-beat injection (Arthur raises his palm in slow-mo at 50%)
 * - At 100%, triggers the Ultimate Sacrifice cinematic:
 *   impact flash, letterbox cinema bars, sad D-minor elegy score, tumbling mosquito,
 *   collapsing Arthur, and a 3-beat sweeping orbital pullback into the Epilogue.
 */
export class Act3Finale {
  constructor() {
    this.active = false;
    this.inSlowMo = false;
    this.isInjecting = false;
    this.injectionProgress = 0; // 0..1
    this.halfwayTriggered = false;
    this.finaleTriggered = false;
    this.finaleElapsed = 0;
    this.camStartPos = new THREE.Vector3();
    this.camLookTarget = new THREE.Vector3();

    this.elOverlay = document.getElementById('cutscene-overlay');
    this.elTag = document.getElementById('cutscene-tag');
    this.elSub = document.getElementById('cutscene-subtitle');
    this.elSkip = document.getElementById('btn-skip-cutscene');
    this.elFlash = document.getElementById('impact-flash');
  }

  reset() {
    this.active = true;
    this.inSlowMo = false;
    this.isInjecting = false;
    this.injectionProgress = 0;
    this.halfwayTriggered = false;
    this.finaleTriggered = false;
    this.finaleElapsed = 0;
    if (this.elOverlay) this.elOverlay.classList.remove('active');
    if (this.elSkip) this.elSkip.style.display = 'block';
    if (this.elFlash) this.elFlash.style.opacity = '0';
    const hudEl = document.getElementById('diegetic-hud');
    if (hudEl) hudEl.style.opacity = '1';
  }

  update(dt, elapsed, {
    controller,
    human,
    camera,
    particles,
    audio,
    hud,
    lore,
    onEpilogue
  }) {
    if (!this.active) return { timeScale: 1.0, climaxBoost: 0.0 };

    // --- ULTRA-CINEMATIC ULTIMATE SACRIFICE FINALE ---
    if (this.finaleTriggered) {
      this.finaleElapsed += dt;
      const t = this.finaleElapsed;
      controller.cinematicOverride = true;

      // Fade impact flash out smoothly
      if (this.elFlash) {
        this.elFlash.style.opacity = Math.max(0, 0.9 - t * 2.2).toFixed(2);
      }

      // Protagonist mosquito slowly tumbles downward to the floor in mournful slow-mo
      const mGroup = controller.model.group;
      if (mGroup.position.y > 0.14) {
        mGroup.position.y = Math.max(0.14, mGroup.position.y - dt * 0.42);
        mGroup.rotation.z += dt * 1.4;
        mGroup.rotation.x += dt * 0.9;
      }

      // Arthur slowly collapses forward onto the floor as the blight takes hold
      human.torso.rotation.x = THREE.MathUtils.lerp(human.torso.rotation.x, 1.05, Math.min(1, dt * 0.65));
      human.group.position.y = THREE.MathUtils.lerp(human.group.position.y, -0.78, Math.min(1, dt * 0.48));

      // 3-Beat Sweeping Cinematic Orbital Pullback
      const angle = 0.25 + Math.min(1, t / 8.5) * 1.15;
      const radius = 1.6 + Math.min(1, t / 8.5) * 5.2;
      const height = 1.65 + Math.min(1, t / 8.5) * 2.35;
      const targetCam = new THREE.Vector3(
        this.camLookTarget.x + Math.sin(angle) * radius,
        height,
        this.camLookTarget.z + Math.cos(angle) * radius
      );
      camera.position.lerp(targetCam, Math.min(1, dt * 1.8));
      const look = this.camLookTarget.clone();
      look.y = THREE.MathUtils.lerp(look.y, 0.85, Math.min(1, t / 6.0));
      camera.lookAt(look);

      // Cinematic FOV widen during pullback
      camera.fov = THREE.MathUtils.lerp(camera.fov, 50, Math.min(1, dt * 1.2));
      camera.updateProjectionMatrix();

      // 3-Beat Poetic Subtitles
      if (this.elTag && this.elSub) {
        if (t < 2.8) {
          this.elTag.textContent = 'ACT III · THE ULTIMATE SACRIFICE';
          this.elSub.textContent = '“The ancient blight floods his veins at the exact instant his palm crushes my wings.”';
        } else if (t < 5.8) {
          this.elTag.textContent = 'ACT III · SILENCE IN THE HOUSE';
          this.elSub.textContent = '“Hunter and prey... neither walks away from vengeance.”';
        } else {
          this.elTag.textContent = 'ACT III · FOR LYRA';
          this.elSub.textContent = '“Rest now, Lyra. The debt is paid.”';
        }
      }

      if (t > 8.4 && onEpilogue) {
        if (this.elOverlay) this.elOverlay.classList.remove('active');
        onEpilogue();
      }
      return { timeScale: 0.14, climaxBoost: 1.25 };
    }

    const neckPos = human.getNeckWorldPosition();
    const dist = controller.position.distanceTo(neckPos);

    this.inSlowMo = dist < 2.35 || this.isInjecting;
    const timeScale = this.inSlowMo ? 0.24 : 1.0;
    const climaxBoost = this.inSlowMo ? (0.45 + this.injectionProgress * 0.55) : 0.15;

    hud.setChecklist([
      { label: 'Approach Arthur’s exposed neck', done: this.inSlowMo || this.injectionProgress > 0 },
      { label: 'Hold [F] to inject the Ancient Blight (50% — Point of No Return)', done: this.halfwayTriggered },
      { label: 'Hold steady as his palm rises — complete 100% sacrifice', done: this.finaleTriggered }
    ]);

    const holdingInteract = controller.keys.has('KeyF');

    if (dist < 1.35 && holdingInteract) {
      this.isInjecting = true;
      controller.isLanded = true;
      const latchPos = neckPos.clone().add(new THREE.Vector3(0, 0.04, 0.22));
      controller.position.lerp(latchPos, Math.min(1, dt * 10));

      this.injectionProgress = Math.min(1, this.injectionProgress + dt * 0.20);
      if (Math.random() < 0.28) {
        particles.emitBloodDroplets(neckPos, 3);
      }

      if (!this.halfwayTriggered && this.injectionProgress >= 0.5) {
        this.halfwayTriggered = true;
        human.raiseClimaxHand(controller.position);
        if (lore) lore.unlock('climaxHalfway');
        hud.setNarrative(
          'He feels the burning sting and whips his hand up in slow motion — DO NOT LET GO!',
          'FINISH THE INJECTION BEFORE THE PALM LANDS'
        );
      }

      hud.setInteractPrompt(`INJECTING ANCIENT BLIGHT — ${Math.round(this.injectionProgress * 100)}%`);

      if (this.injectionProgress >= 1.0) {
        // Trigger the Ultimate Sacrifice cinematic!
        this.finaleTriggered = true;
        this.finaleElapsed = 0;
        controller.isAlive = false;
        this.camStartPos.copy(camera.position);
        this.camLookTarget.copy(neckPos);

        human.setBeaconsVisible(false);
        human.triggerFinalSwat(controller.position);
        particles.emitSwatBurst(controller.position, 110);
        particles.emitBloodDroplets(neckPos, 45);
        audio.playSwatImpact();
        audio.playTragicElegy();

        hud.setInteractPrompt('');
        const hudEl = document.getElementById('diegetic-hud');
        if (hudEl) hudEl.style.opacity = '0';
        if (this.elSkip) this.elSkip.style.display = 'none';
        if (this.elOverlay) this.elOverlay.classList.add('active');
        if (this.elFlash) this.elFlash.style.opacity = '0.92';
      }
    } else {
      if (this.isInjecting) {
        this.isInjecting = false;
        controller.isLanded = false;
      }
      if (dist < 1.45) {
        hud.setInteractPrompt('HOLD [F] — LAND ON NECK & INJECT PATHOGEN');
      } else {
        hud.setInteractPrompt('');
      }
    }

    return { timeScale, climaxBoost };
  }
}
