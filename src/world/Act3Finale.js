import * as THREE from 'three';

/**
 * Act III – The Climax (Tragic Finale)
 * High-stakes stealth infiltration, proximity slow-motion sequence,
 * multi-beat pathogen injection (Arthur notices at 50% and raises his palm in slow-mo),
 * and the emotional tragic finale where both meet their end as the camera pulls back.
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
  }

  reset() {
    this.active = true;
    this.inSlowMo = false;
    this.isInjecting = false;
    this.injectionProgress = 0;
    this.halfwayTriggered = false;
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
    lore,
    onEpilogue
  }) {
    if (!this.active) return { timeScale: 1.0, climaxBoost: 0.0 };

    if (this.finaleTriggered) {
      this.finaleElapsed += dt;
      controller.cinematicOverride = true;

      const t = Math.min(1, this.finaleElapsed / 4.6);
      const ease = 1 - Math.pow(1 - t, 3);
      const pullbackPos = this.camStartPos.clone().add(new THREE.Vector3(2.4 * ease, 1.5 * ease, 4.4 * ease));
      camera.position.lerp(pullbackPos, Math.min(1, dt * 2.5));
      camera.lookAt(this.camLookTarget);

      human.torso.rotation.x = THREE.MathUtils.lerp(human.torso.rotation.x, 0.72, Math.min(1, dt * 0.85));
      human.group.position.y = THREE.MathUtils.lerp(human.group.position.y, -0.55, Math.min(1, dt * 0.65));

      if (this.finaleElapsed > 4.0 && onEpilogue) {
        onEpilogue();
      }
      return { timeScale: 0.16, climaxBoost: 1.0 };
    }

    const neckPos = human.getNeckWorldPosition();
    const dist = controller.position.distanceTo(neckPos);

    this.inSlowMo = dist < 2.35 || this.isInjecting;
    const timeScale = this.inSlowMo ? 0.24 : 1.0;
    const climaxBoost = this.inSlowMo ? (0.45 + this.injectionProgress * 0.55) : 0.15;

    hud.setChecklist([
      { label: 'Approach Arthur’s exposed neck', done: this.inSlowMo || this.injectionProgress > 0 },
      { label: 'Hold [F] to inject the Ancient Blight (50% — Point of No Return)', done: this.halfwayTriggered },
      { label: 'Hold steady as his palm rises — complete 100% injection', done: this.finaleTriggered }
    ]);

    const holdingInteract = controller.keys.has('KeyF');

    if (dist < 1.35 && holdingInteract) {
      this.isInjecting = true;
      controller.isLanded = true;
      const latchPos = neckPos.clone().add(new THREE.Vector3(0, 0.04, 0.22));
      controller.position.lerp(latchPos, Math.min(1, dt * 10));

      // Deliberate ~5.2s tense injection so the climax has real weight
      this.injectionProgress = Math.min(1, this.injectionProgress + dt * 0.19);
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
        this.finaleTriggered = true;
        this.finaleElapsed = 0;
        controller.isAlive = false;
        this.camStartPos.copy(camera.position);
        this.camLookTarget.copy(neckPos);

        human.triggerFinalSwat(controller.position);
        particles.emitSwatBurst(controller.position, 90);
        audio.playSwatImpact();
        hud.setInteractPrompt('');
        hud.setNarrative(
          'The ancient blight floods his veins as his palm crushes you. For Lyra — both fall silent together.',
          'TRAGIC FINALE'
        );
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
