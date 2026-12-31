import * as THREE from 'three';
import { RenderPipeline } from './rendering/RenderPipeline.js';
import { AudioEngine } from './core/AudioEngine.js';
import { LoreSystem } from './core/LoreSystem.js';
import { MosquitoModel } from './entities/MosquitoModel.js';
import { MosquitoController } from './physics/MosquitoController.js';
import { HumanThreat } from './entities/HumanThreat.js';
import { HazardsManager } from './entities/Hazards.js';
import { Act1House } from './world/Act1House.js';
import { Act2Pilgrimage } from './world/Act2Pilgrimage.js';
import { Act3Finale } from './world/Act3Finale.js';
import { IntroCutscene } from './world/IntroCutscene.js';
import { DiegeticHUD } from './ui/DiegeticHUD.js';
import { GraphicsPanel } from './ui/GraphicsPanel.js';

class VengeanceGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.pipeline = new RenderPipeline(this.canvas);
    this.audio = new AudioEngine();
    this.hud = new DiegeticHUD();
    this.lore = new LoreSystem();

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x3a3430, 0.0055);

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

    // Act III Finale & Opening Intro Cutscene
    this.act3Finale = new Act3Finale();
    this.introCutscene = new IntroCutscene(this.scene, this.pipeline.modules.pbrMaterials);

    // State
    this.currentAct = 1;
    this.hasStarted = false;
    this.hasPathogen = false;
    this.epilogueShown = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.fpsSmooth = 60;
    this.hazardHintTimer = 0;
    this.wristScanProgress = 0;
    this.neckScanProgress = 0;

    // UI overlays & Graphics Panel
    this.graphicsPanel = new GraphicsPanel(this.pipeline, (actNum) => this.loadAct(actNum));
    this._bindUI();
    this.loadAct(1, true);
    this._animate();
  }

  _bindUI() {
    const titleOverlay = document.getElementById('title-overlay');
    const epilogueOverlay = document.getElementById('epilogue-overlay');

    document.getElementById('btn-start').addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!titleOverlay.classList.contains('visible')) return;
      this.audio.init();
      titleOverlay.classList.remove('visible');
      this.hasStarted = true;
      this.loadAct(1, true);
      // Play the 4-shot opening grief & revenge cutscene before Act I gameplay starts!
      this.introCutscene.start({
        human: this.human,
        act1House: this.act1House,
        controller: this.controller,
        onComplete: () => {
          this.human.setBeaconsVisible(true);
          if (this.act1House.lyraCorpse) this.act1House.lyraCorpse.visible = true;
          this.loadAct(1, true);
          this.controller.enabled = true;
          this.lore.unlock('prologue');
          if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
          }
          if (this.canvas.requestPointerLock) {
            try {
              Promise.resolve(this.canvas.requestPointerLock()).catch(() => {});
            } catch {}
          }
        }
      });
    });

    document.getElementById('btn-replay').addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!epilogueOverlay.classList.contains('visible')) return;
      epilogueOverlay.classList.remove('visible');
      this.epilogueShown = false;
      this.hasPathogen = false;
      this.lore.reset();
      this.mosquitoModel.setPathogenCoated(false);
      this.loadAct(1);
      this.lore.unlock('prologue');
      this.controller.enabled = true;
    });

    document.getElementById('btn-epilogue-act3').addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!epilogueOverlay.classList.contains('visible')) return;
      epilogueOverlay.classList.remove('visible');
      this.epilogueShown = false;
      this.loadAct(3);
      this.controller.enabled = true;
    });

    const btnReturnHouse = document.getElementById('btn-return-house');
    if (btnReturnHouse) {
      btnReturnHouse.addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (this.currentAct === 2 && this.hasPathogen) {
          this.loadAct(3);
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyG' || e.code === 'Tab') {
        e.preventDefault();
        this.graphicsPanel.toggle();
      } else if (e.code === 'KeyR' && this.currentAct === 2 && this.hasPathogen) {
        this.loadAct(3);
      }
    });
  }

  loadAct(actNum, silent = false) {
    this.currentAct = actNum;
    this.epilogueShown = false;
    document.getElementById('epilogue-overlay').classList.remove('visible');
    this.graphicsPanel.setActiveActButton(actNum);
    this.hud.setInteractPrompt('');

    const btnReturn = document.getElementById('btn-return-house');
    if (btnReturn) btnReturn.style.display = 'none';

    if (actNum === 1) {
      this.houseGroup.visible = true;
      this.act2Pilgrimage.group.visible = false;
      this.act3Finale.active = false;
      this.act1House.setClimaxLighting(false);
      this.act1House.lyraVisited = false;
      this.act1House.journalRead = false;
      this.act1House.wristScouted = false;
      this.act1House.neckScouted = false;
      this.wristScanProgress = 0;
      this.neckScanProgress = 0;

      this.human.torso.rotation.x = 0;
      this.human.group.position.set(1.8, 0, -1.6);
      this.human.alertLevel = 0;
      this.human.swatState = 'idle';
      this.human.setWeakSpotColors({ wristDone: false, neckDone: false });

      // Light, clear indoor warm fog so the house and human are vividly visible
      this.scene.fog = new THREE.FogExp2(0x3f3730, 0.005);
      this.pipeline.modules.volumetricClouds.setMood(0.0);

      // Spawn facing Arthur Vance directly across the sunlit room
      this.controller.reset(
        new THREE.Vector3(-2.6, 2.35, 3.8),
        -0.55,
        -0.06,
        new THREE.Box3(new THREE.Vector3(-8.1, 0.25, -8.25), new THREE.Vector3(8.1, 5.4, 8.1)),
        null
      );

      this.hud.setAct(1, 'THE SCOUTING PHASE');
      this.hud.setNarrative(
        'Visit where Lyra fell, study Arthur Vance’s weak spots without getting swatted, then escape.',
        'COMPLETE SCOUTING INTEL TO UNLOCK THE OPEN WINDOW'
      );
    } else if (actNum === 2) {
      this.houseGroup.visible = false;
      this.act2Pilgrimage.group.visible = true;
      this.act3Finale.active = false;
      this.scene.fog = new THREE.FogExp2(0x141b26, 0.011);
      this.pipeline.modules.volumetricClouds.setMood(0.75);

      const terrain = this.pipeline.modules.ridgedTerrain;
      this.controller.reset(
        new THREE.Vector3(0, 3.2, 24),
        0,
        -0.12,
        new THREE.Box3(new THREE.Vector3(-46, 0.15, -46), new THREE.Vector3(46, 22, 30)),
        (x, z) => terrain.sampleHeight(x, z) * terrain.scale
      );

      this.hud.setAct(2, 'THE PILGRIMAGE');
      this.hud.setNarrative(
        'Follow the glowing Ancient Waystones down the flooded trench to Elder Vexis at the Shrine.',
        'DISCOVER WAYSTONES & RECEIVE THE ANCIENT BLIGHT'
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
      this.human.setWeakSpotColors({ wristDone: true, neckDone: false });

      this.scene.fog = new THREE.FogExp2(0x2c1b1e, 0.008);
      this.pipeline.modules.volumetricClouds.setMood(0.95);

      this.controller.reset(
        new THREE.Vector3(0, 3.1, -6.8),
        Math.PI,
        -0.10,
        new THREE.Box3(new THREE.Vector3(-8.1, 0.25, -8.1), new THREE.Vector3(8.1, 5.4, 8.1)),
        null
      );

      this.hud.setAct(3, 'THE CLIMAX');
      this.hud.setNarrative(
        'Your proboscis burns with Elder Vexis’s blight. Close in on Arthur’s neck for the final strike.',
        'ENTER SLOW-MOTION NEAR HIS NECK & HOLD [F] TO INJECT'
      );
    }

    if (!silent) {
      this.audio.init();
    }
  }

  _updateAct1(dt, elapsed) {
    this.act1House.update(dt, elapsed);

    const p = this.controller.position;
    const neckPos = this.human.getNeckWorldPosition();
    const wristPos = this.human.getWristWorldPosition();

    const distLyra = p.distanceTo(this.act1House.lyraMemorialPos);
    const distJournal = p.distanceTo(this.act1House.journalPos);
    const distWrist = p.distanceTo(wristPos);
    const distNeck = p.distanceTo(neckPos);
    const distWindow = p.distanceTo(this.act1House.openWindowPos);

    const holdingF = this.controller.keys.has('KeyF');
    const intelComplete = this.act1House.wristScouted && this.act1House.neckScouted;

    this.hud.setChecklist([
      { label: 'Visit Lyra’s Memorial on kitchen counter [F]', done: this.act1House.lyraVisited },
      { label: 'Read Arthur’s Insomnia Note on table [F]', done: this.act1House.journalRead },
      { label: 'Scout Arthur’s Exposed Wrist (hold [F])', done: this.act1House.wristScouted },
      { label: 'Scout Arthur’s Exposed Neck (hold [F])', done: this.act1House.neckScouted },
      { label: 'Escape through Open Window into Act II', done: false }
    ]);

    if (!this.act1House.lyraVisited && distLyra < 2.2) {
      this.hud.setInteractPrompt('PRESS [F] — REMEMBER LYRA (COUNTERTOP MEMORIAL)');
      if (holdingF) {
        this.act1House.lyraVisited = true;
        this.audio.playPathogenChime();
        this.lore.unlock('lyraMemorial');
      }
    } else if (!this.act1House.journalRead && distJournal < 2.2) {
      this.hud.setInteractPrompt('PRESS [F] — INSPECT ARTHUR VANCE’S JOURNAL');
      if (holdingF) {
        this.act1House.journalRead = true;
        this.audio.playPathogenChime();
        this.lore.unlock('arthurJournal');
      }
    } else if (!this.act1House.wristScouted && distWrist < 2.8) {
      if (holdingF) {
        this.wristScanProgress = Math.min(1, this.wristScanProgress + dt * 0.55);
        this.hud.setInteractPrompt(`SCOUTING EXPOSED WRIST — ${Math.round(this.wristScanProgress * 100)}%`);
        if (this.wristScanProgress >= 1) {
          this.act1House.wristScouted = true;
          this.human.setWeakSpotColors({ wristDone: true, neckDone: this.act1House.neckScouted });
          this.audio.playPathogenChime();
          this.lore.unlock('wristScouted');
        }
      } else {
        this.hud.setInteractPrompt('HOLD [F] — SCOUT EXPOSED WRIST WEAK SPOT');
      }
    } else if (!this.act1House.neckScouted && distNeck < 3.0) {
      if (holdingF) {
        this.neckScanProgress = Math.min(1, this.neckScanProgress + dt * 0.5);
        this.hud.setInteractPrompt(`SCOUTING EXPOSED NECK — ${Math.round(this.neckScanProgress * 100)}%`);
        if (this.neckScanProgress >= 1) {
          this.act1House.neckScouted = true;
          this.human.setWeakSpotColors({ wristDone: this.act1House.wristScouted, neckDone: true });
          this.audio.playPathogenChime();
          this.lore.unlock('neckScouted');
          if (this.act1House.wristScouted) {
            this.hud.setNarrative(
              'Both weak spots mapped. Now slip out through the open window to seek the Ancient Shrine.',
              'ESCAPE THROUGH THE OPEN WINDOW (BACK WALL)'
            );
          }
        }
      } else {
        this.hud.setInteractPrompt('HOLD [F] — SCOUT EXPOSED NECK WEAK SPOT');
      }
    } else if (distWindow < 2.4) {
      if (intelComplete) {
        this.hud.setInteractPrompt('PRESS [F] — ESCAPE INTO ACT II (THE PILGRIMAGE)');
        if (holdingF) this.loadAct(2);
      } else {
        this.hud.setInteractPrompt('SCOUT BOTH WRIST & NECK WEAK SPOTS BEFORE ESCAPING');
      }
    } else if (this.hazardHintTimer <= 0) {
      this.hud.setInteractPrompt('');
    }
  }

  _updateAct2(dt, elapsed) {
    this.act2Pilgrimage.update(dt, elapsed);

    const p = this.controller.position;
    const holdingF = this.controller.keys.has('KeyF');

    let wsCount = 0;
    let nearWaystone = null;
    for (const ws of this.act2Pilgrimage.waystones) {
      if (ws.discovered) wsCount++;
      else if (p.distanceTo(ws.pos) < 3.8) nearWaystone = ws;
    }

    const btnReturn = document.getElementById('btn-return-house');
    if (btnReturn) {
      btnReturn.style.display = this.hasPathogen ? 'inline-block' : 'none';
    }

    this.hud.setChecklist([
      { label: `Read Ancient Waystones along the trench (${wsCount}/3)`, done: wsCount === 3 },
      { label: 'Receive the Ancient Blight from Elder Vexis [F]', done: this.hasPathogen },
      { label: 'Press [R] or click RETURN TO HOUSE to begin Act III', done: false }
    ]);

    const distShaman = p.distanceTo(this.act2Pilgrimage.shamanPos);
    const distReturn = p.distanceTo(this.act2Pilgrimage.returnPortalPos);

    if (nearWaystone) {
      this.hud.setInteractPrompt('PRESS [F] — COMMUNE WITH ANCIENT WAYSTONE');
      if (holdingF) {
        nearWaystone.discovered = true;
        this.controller.stamina = 1.0;
        this.audio.playPathogenChime();
        this.lore.unlock(nearWaystone.id);
      }
    } else if (!this.hasPathogen && distShaman < 5.0) {
      this.hud.setInteractPrompt('PRESS [F] — RECEIVE THE ANCIENT BLIGHT FROM ELDER VEXIS');
      if (holdingF) {
        this.hasPathogen = true;
        this.mosquitoModel.setPathogenCoated(true);
        this.audio.playPathogenChime();
        this.lore.unlock('shamanRitual');
        this.pipeline.modules.particleSimulation.emitSwatBurst(this.act2Pilgrimage.shamanPos, 65);
        this.hud.setNarrative(
          'Your proboscis glows with lethal emerald blight. Press [R] or click RETURN TO HOUSE anytime to begin Act III.',
          'PRESS [R] OR CLICK "RETURN TO HOUSE" FOR THE FINAL STRIKE'
        );
      }
    } else if (this.hasPathogen && distReturn < 5.2) {
      this.hud.setInteractPrompt('PRESS [F] — INFILTRATE HOUSE (ACT III CLIMAX)');
      if (holdingF) {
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

    // If opening cinematic cutscene is playing, drive cutscene cameras & actors
    if (this.introCutscene.active) {
      this.introCutscene.update(rawDt, this.elapsed, {
        camera: this.camera,
        human: this.human,
        act1House: this.act1House,
        controller: this.controller,
        particles: this.pipeline.modules.particleSimulation,
        audio: this.audio
      });
      this.pipeline.update(rawDt, this.elapsed, {
        playerPosition: this.controller.model.group.position,
        playerSpeed: 1.5,
        cameraPosition: this.camera.position,
        hasPathogen: false,
        climaxBoost: 0.25,
        dangerPulse: 0
      });
      this.pipeline.render(this.scene, this.camera);
      return;
    }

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
        lore: this.lore,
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
        aggression: this.currentAct === 3 ? 1.3 : 0.9,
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

    this.controller.update(rawDt, this.elapsed, timeScale);

    const alertLevel = this.currentAct === 2 ? 0 : this.human.alertLevel;
    this.pipeline.update(rawDt * timeScale, this.elapsed, {
      playerPosition: this.controller.position,
      playerSpeed: this.controller.velocity.length(),
      cameraPosition: this.camera.position,
      hasPathogen: this.hasPathogen,
      climaxBoost,
      dangerPulse: alertLevel
    });

    this.audio.update(rawDt, {
      speed: this.controller.velocity.length(),
      isDashing: this.controller.isDashing,
      isLanded: this.controller.isLanded,
      timeScale,
      act: this.currentAct,
      alertLevel
    });

    this.pipeline.render(this.scene, this.camera);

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
