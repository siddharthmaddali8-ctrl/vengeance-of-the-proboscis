import * as THREE from 'three';
import { RenderPipeline } from './rendering/RenderPipeline.js';
import { AudioEngine } from './core/AudioEngine.js';
import { MosquitoModel } from './entities/MosquitoModel.js';
import { MosquitoController } from './physics/MosquitoController.js';
import { HumanThreat } from './entities/HumanThreat.js';
import { HazardsManager } from './entities/Hazards.js';
import { Act1House } from './world/Act1House.js';
import { Act2Pilgrimage } from './world/Act2Pilgrimage.js';
import { Act3Finale } from './world/Act3Finale.js';
import { DiegeticHUD } from './ui/DiegeticHUD.js';
import { GraphicsPanel } from './ui/GraphicsPanel.js';

class VengeanceGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.pipeline = new RenderPipeline(this.canvas);
    this.audio = new AudioEngine();
    this.hud = new DiegeticHUD();

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x1b1e28, 0.014);

    this.camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.04, 240);

    // Core sky, distant city & particle systems shared across acts
    this.scene.add(this.pipeline.modules.volumetricClouds.mesh);
    this.scene.add(this.pipeline.modules.proceduralCity.group);
    this.scene.add(this.pipeline.modules.particleSimulation.group);

    // Player mosquito model & flight physics controller
    this.mosquitoModel = new MosquitoModel(
      this.pipeline.modules.pbrMaterials,
      this.pipeline.modules.rayMarchedVapor
    );
    this.scene.add(this.mosquitoModel.group);
    this.controller = new MosquitoController(this.camera, this.mosquitoModel, this.canvas);

    // Act I / III House + Human IK Threat + Hazards
    this.act1House = new Act1House(this.pipeline);
    this.human = new HumanThreat(this.pipeline.modules.pbrMaterials);
    this.hazards = new HazardsManager(this.pipeline.modules.pbrMaterials);
    this.houseGroup = new THREE.Group();
    this.houseGroup.add(this.act1House.group, this.human.group, this.hazards.group);
    this.scene.add(this.houseGroup);

    // Act II Outdoor Pilgrimage & Ancient Mosquito Shrine
    this.act2Pilgrimage = new Act2Pilgrimage(this.pipeline);
    this.act2Pilgrimage.group.visible = false;
    this.scene.add(this.act2Pilgrimage.group);

    // Act III Finale controller
    this.act3Finale = new Act3Finale();

    // State
    this.currentAct = 1;
    this.hasStarted = false;
    this.hasPathogen = false;
    this.epilogueShown = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.fpsSmooth = 60;
    this.hazardHintTimer = 0;

    // UI overlays & Graphics Panel
    this.graphicsPanel = new GraphicsPanel(this.pipeline, (actNum) => this.loadAct(actNum));
    this._bindUI();
    this.loadAct(1, true);
    this._animate();
  }

  _bindUI() {
    const titleOverlay = document.getElementById('title-overlay');
    const epilogueOverlay = document.getElementById('epilogue-overlay');

    document.getElementById('btn-start').addEventListener('click', () => {
      this.audio.init();
      titleOverlay.classList.remove('visible');
      this.hasStarted = true;
      this.controller.enabled = true;
      if (this.canvas.requestPointerLock) {
        try {
          Promise.resolve(this.canvas.requestPointerLock()).catch(() => {});
        } catch {}
      }
    });

    document.getElementById('btn-replay').addEventListener('click', () => {
      epilogueOverlay.classList.remove('visible');
      this.epilogueShown = false;
      this.hasPathogen = false;
      this.mosquitoModel.setPathogenCoated(false);
      this.loadAct(1);
      this.controller.enabled = true;
    });

    document.getElementById('btn-epilogue-act3').addEventListener('click', () => {
      epilogueOverlay.classList.remove('visible');
      this.epilogueShown = false;
      this.loadAct(3);
      this.controller.enabled = true;
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyG' || e.code === 'Tab') {
        e.preventDefault();
        this.graphicsPanel.toggle();
      }
    });
  }

  loadAct(actNum, silent = false) {
    this.currentAct = actNum;
    this.epilogueShown = false;
    document.getElementById('epilogue-overlay').classList.remove('visible');
    this.graphicsPanel.setActiveActButton(actNum);
    this.hud.setInteractPrompt('');

    if (actNum === 1) {
      this.houseGroup.visible = true;
      this.act2Pilgrimage.group.visible = false;
      this.act3Finale.active = false;
      this.act1House.setClimaxLighting(false);
      this.act1House.weakSpotScouted = false;
      this.human.torso.rotation.x = 0;
      this.human.group.position.set(1.8, 0, -2.0);
      this.human.alertLevel = 0;
      this.human.swatState = 'idle';

      this.scene.fog = new THREE.FogExp2(0x1f1c22, 0.011);
      this.pipeline.modules.volumetricClouds.setMood(0.0);

      this.controller.reset(
        new THREE.Vector3(-4.2, 2.35, 4.6),
        -0.42,
        -0.06,
        new THREE.Box3(new THREE.Vector3(-8.1, 0.25, -8.25), new THREE.Vector3(8.1, 5.4, 8.1))
      );

      this.hud.setAct(1, 'THE SCOUTING PHASE');
      this.hud.setNarrative(
        'She was only feeding. Study his habits, mark his exposed neck, then slip out the open window.',
        'SCOUT EXPOSED NECK WEAK SPOT — OR ESCAPE THROUGH OPEN WINDOW'
      );
    } else if (actNum === 2) {
      this.houseGroup.visible = false;
      this.act2Pilgrimage.group.visible = true;
      this.act3Finale.active = false;
      this.scene.fog = new THREE.FogExp2(0x121822, 0.016);
      this.pipeline.modules.volumetricClouds.setMood(0.82);

      this.controller.reset(
        new THREE.Vector3(0, 3.2, 24),
        0,
        -0.12,
        new THREE.Box3(new THREE.Vector3(-46, 0.15, -46), new THREE.Vector3(46, 22, 30))
      );

      this.hud.setAct(2, 'THE PILGRIMAGE');
      this.hud.setNarrative(
        'Follow the flooded drainage channel across the overgrown yard to the Ancient Mosquito Shrine.',
        'REACH THE MOSQUITO SHAMAN AT THE SHRINE TO COAT YOUR PROBOSCIS'
      );
    } else if (actNum === 3) {
      this.houseGroup.visible = true;
      this.act2Pilgrimage.group.visible = false;
      this.act1House.setClimaxLighting(true);
      this.hasPathogen = true;
      this.mosquitoModel.setPathogenCoated(true);
      this.act3Finale.reset();

      this.human.torso.rotation.x = 0;
      this.human.group.position.set(0.6, 0, -1.6);
      this.human.alertLevel = 0.25;
      this.human.swatState = 'idle';

      this.scene.fog = new THREE.FogExp2(0x1b1216, 0.015);
      this.pipeline.modules.volumetricClouds.setMood(0.95);

      this.controller.reset(
        new THREE.Vector3(0, 3.1, -7.2),
        Math.PI,
        -0.12,
        new THREE.Box3(new THREE.Vector3(-8.1, 0.25, -8.1), new THREE.Vector3(8.1, 5.4, 8.1))
      );

      this.hud.setAct(3, 'THE CLIMAX');
      this.hud.setNarrative(
        'Your stinger burns with the ancient blight. Approach his neck for the final slow-motion strike.',
        'CLOSE IN ON HIS EXPOSED NECK & HOLD [F] TO INJECT THE PATHOGEN'
      );
    }

    if (!silent) {
      this.audio.init();
    }
  }

  _updateAct1(dt, elapsed) {
    this.act1House.update(dt, elapsed);

    const neckPos = this.human.getNeckWorldPosition();
    const distNeck = this.controller.position.distanceTo(neckPos);
    const distWindow = this.controller.position.distanceTo(this.act1House.openWindowPos);

    if (!this.act1House.weakSpotScouted && distNeck < 3.4) {
      this.hud.setInteractPrompt('PRESS [F] — MEMORIZE EXPOSED NECK WEAK SPOT');
      if (this.controller.keys.has('KeyF')) {
        this.act1House.weakSpotScouted = true;
        this.audio.playPathogenChime();
        this.hud.setNarrative(
          'Weak spot memorized. Now fly out through the open window into the twilight.',
          'ESCAPE THROUGH THE OPEN WINDOW (BACK WALL)'
        );
      }
    } else if (distWindow < 2.2) {
      this.hud.setInteractPrompt('PRESS [F] — ESCAPE TO ACT II (THE PILGRIMAGE)');
      if (this.controller.keys.has('KeyF')) {
        this.loadAct(2);
      }
    } else if (this.hazardHintTimer <= 0) {
      this.hud.setInteractPrompt('');
    }
  }

  _updateAct2(dt, elapsed) {
    this.act2Pilgrimage.update(dt, elapsed);

    const distShaman = this.controller.position.distanceTo(this.act2Pilgrimage.shamanPos);
    const distReturn = this.controller.position.distanceTo(this.act2Pilgrimage.returnPortalPos);

    if (!this.hasPathogen && distShaman < 4.5) {
      this.hud.setInteractPrompt('PRESS [F] — RECEIVE THE ANCIENT PATHOGEN');
      if (this.controller.keys.has('KeyF')) {
        this.hasPathogen = true;
        this.mosquitoModel.setPathogenCoated(true);
        this.audio.playPathogenChime();
        this.pipeline.modules.particleSimulation.emitSwatBurst(this.act2Pilgrimage.shamanPos, 55);
        this.hud.setNarrative(
          'The Shaman coats your proboscis in glowing ancient blight. Return to the house—or press [F] again to infiltrate.',
          'FLY BACK TO THE LIT HOUSE WINDOW TO BEGIN ACT III'
        );
      }
    } else if (this.hasPathogen && (distReturn < 4.5 || (distShaman < 4.5 && this.controller.keys.has('KeyF')))) {
      this.hud.setInteractPrompt('PRESS [F] — INFILTRATE HOUSE (ACT III CLIMAX)');
      if (this.controller.keys.has('KeyF')) {
        this.loadAct(3);
      }
    } else {
      this.hud.setInteractPrompt('');
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const rawDt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += rawDt;
    if (this.hazardHintTimer > 0) this.hazardHintTimer -= rawDt;

    const fps = rawDt > 0 ? 1 / rawDt : 60;
    this.fpsSmooth = THREE.MathUtils.lerp(this.fpsSmooth, fps, 0.08);

    let timeScale = 1.0;
    let climaxBoost = 0.0;

    // Act-specific gameplay & narrative orchestration
    if (this.currentAct === 1) {
      this._updateAct1(rawDt, this.elapsed);
    } else if (this.currentAct === 2) {
      this._updateAct2(rawDt, this.elapsed);
    } else if (this.currentAct === 3) {
      const res = this.act3Finale.update(rawDt, this.elapsed, {
        controller: this.controller,
        human: this.human,
        camera: this.camera,
        particles: this.pipeline.modules.particleSimulation,
        audio: this.audio,
        hud: this.hud,
        onEpilogue: () => {
          if (!this.epilogueShown) {
            this.epilogueShown = true;
            document.getElementById('epilogue-overlay').classList.add('visible');
            if (document.pointerLockElement) document.exitPointerLock();
          }
        }
      });
      timeScale = res.timeScale;
      climaxBoost = res.climaxBoost;
    }

    // Update indoor entities (Human IK + Ceiling Fan/Traps) during Acts I & III
    if (this.currentAct === 1 || this.currentAct === 3) {
      this.hazards.update(rawDt, this.elapsed, {
        controller: this.controller,
        timeScale,
        onHazardShock: (msg) => {
          this.hazardHintTimer = 1.4;
          this.hud.setInteractPrompt(msg);
        }
      });

      this.human.update(rawDt, this.elapsed, {
        playerPos: this.controller.position,
        timeScale,
        aggression: this.currentAct === 3 ? 1.35 : 0.95,
        onSwatHit: (handPos) => {
          if (this.currentAct === 3 && this.act3Finale.finaleTriggered) return;
          this.audio.playSwatImpact();
          this.pipeline.modules.particleSimulation.emitSwatBurst(handPos, 42);
          const knock = this.controller.position.clone().sub(handPos).normalize().multiplyScalar(8.5);
          this.controller.applyImpulse(knock);
          this.hazardHintTimer = 1.6;
          this.hud.setInteractPrompt('SWATTED! EVADE HIS HAND!');
        }
      });
    }

    // Update playable mosquito flight physics
    this.controller.update(rawDt, this.elapsed, timeScale);

    // Update all 11 rendering modules
    const alertLevel = this.currentAct === 2 ? 0 : this.human.alertLevel;
    this.pipeline.update(rawDt * timeScale, this.elapsed, {
      playerPosition: this.controller.position,
      playerSpeed: this.controller.velocity.length(),
      cameraPosition: this.camera.position,
      hasPathogen: this.hasPathogen,
      climaxBoost,
      dangerPulse: alertLevel
    });

    // Update procedural audio engine
    this.audio.update(rawDt, {
      speed: this.controller.velocity.length(),
      isDashing: this.controller.isDashing,
      isLanded: this.controller.isLanded,
      timeScale,
      act: this.currentAct,
      alertLevel
    });

    // Render scene + post-processing
    this.pipeline.render(this.scene, this.camera);

    // Update diegetic HUD & debug panel stats
    this.hud.update({
      stamina: this.controller.stamina,
      alertLevel,
      hasPathogen: this.hasPathogen,
      pathogenCharge: this.currentAct === 3 ? (1.0 - this.act3Finale.injectionProgress) : 1.0,
      inSlowMo: this.currentAct === 3 && this.act3Finale.inSlowMo,
      fps: this.fpsSmooth
    });

    this.graphicsPanel.updateStats(this.fpsSmooth, rawDt * 1000, this.pipeline.getStats());
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__vengeanceGame = new VengeanceGame();
});
