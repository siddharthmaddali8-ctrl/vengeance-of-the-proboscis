import * as THREE from 'three';

/**
 * Act III – The Climax (Tragic Finale)
 * Manages the high-stakes infiltration, proximity slow-motion sequence,
 * pathogen injection on the human's exposed neck, and the emotional tragic finale
 * where the human swats you at the moment the injection completes as the camera pulls back.
 */
export class Act3Finale {
  constructor() {
    this.active = false;
    this.inSlowMo = false;
    this.isInjecting = false;
    this.injectionProgress = 0; // 0..1
    this.finaleTriggered = false;
    this.finaleElapsed = 0;
    this.camStartPos = new THREE.Vector3();
    this.camLookTarget = new THREE.Vector3();
  }

  reset() {
    this.active = true;
    this.inSlowMo = false;
    this.isInjecting = false;
    this.injectionProgress = 0;
    this.finaleTriggered = false;
    this.finaleElapsed = 0;
  }

  update(dt, elapsed, {
    controller,
    human,
    camera,
    particles,
    audio,
    hud,
    onEpilogue
  }) {
    if (!this.active) return { timeScale: 1.0, climaxBoost: 0.0 };

    // Emotional tragic pullback sequence after the final swat
    if (this.finaleTriggered) {
      this.finaleElapsed += dt;
      controller.cinematicOverride = true;

      // Pull camera back slowly with mournful elevation
      const t = Math.min(1, this.finaleElapsed / 4.2);
      const ease = 1 - Math.pow(1 - t, 3);
      const pullbackPos = this.camStartPos.clone().add(new THREE.Vector3(2.4 * ease, 1.4 * ease, 4.2 * ease));
      camera.position.lerp(pullbackPos, Math.min(1, dt * 2.5));
      camera.lookAt(this.camLookTarget);

      // Human slowly collapses / slumps as the ancient pathogen takes hold
      human.torso.rotation.x = THREE.MathUtils.lerp(human.torso.rotation.x, 0.72, Math.min(1, dt * 0.9));
      human.group.position.y = THREE.MathUtils.lerp(human.group.position.y, -0.55, Math.min(1, dt * 0.7));

      if (this.finaleElapsed > 3.6 && onEpilogue) {
        onEpilogue();
      }
      return { timeScale: 0.18, climaxBoost: 1.0 };
    }

    const neckPos = human.getNeckWorldPosition();
    const dist = controller.position.distanceTo(neckPos);

    // Enter tense slow-motion when closing in on the exposed neck
    this.inSlowMo = dist < 2.2 || this.isInjecting;
    const timeScale = this.inSlowMo ? 0.24 : 1.0;
    const climaxBoost = this.inSlowMo ? (0.45 + this.injectionProgress * 0.55) : 0.15;

    const holdingInteract = controller.keys.has('KeyF') || controller.isDragging;

    if (dist < 1.15 && holdingInteract) {
      // Latch onto the human's exposed neck and inject the ancient pathogen
      this.isInjecting = true;
      controller.isLanded = true;
      const latchPos = neckPos.clone().add(new THREE.Vector3(0, 0.04, 0.22));
      controller.position.lerp(latchPos, Math.min(1, dt * 10));

      this.injectionProgress = Math.min(1, this.injectionProgress + dt * 0.34);
      if (Math.random() < 0.25) {
        particles.emitBloodDroplets(neckPos, 3);
      }

      hud.setInteractPrompt(`INJECTING ANCIENT PATHOGEN — ${Math.round(this.injectionProgress * 100)}%`);

      if (this.injectionProgress >= 1.0) {
        // Trigger the tragic climax: the human spots you and swats as injection finishes!
        this.finaleTriggered = true;
        this.finaleElapsed = 0;
        controller.isAlive = false;
        this.camStartPos.copy(camera.position);
        this.camLookTarget.copy(neckPos);

        human.triggerFinalSwat(controller.position);
        particles.emitSwatBurst(controller.position, 85);
        audio.playSwatImpact();
        hud.setInteractPrompt('');
        hud.setNarrative(
          'The pathogen surges into the vein as the palm crashes down. Both of you fall silent together.',
          'TRAGIC FINALE'
        );
      }
    } else {
      if (this.isInjecting) {
        this.isInjecting = false;
        controller.isLanded = false;
      }
      if (dist < 1.35) {
        hud.setInteractPrompt('HOLD [F] OR CLICK — LAND & INJECT PATHOGEN');
      } else {
        hud.setInteractPrompt('');
      }
    }

    return { timeScale, climaxBoost };
  }
}
