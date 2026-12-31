import { RENDER_MODULE_DEFINITIONS } from '../core/Config.js';

export class GraphicsPanel {
  constructor(pipeline, onJumpAct) {
    this.pipeline = pipeline;
    this.onJumpAct = onJumpAct;
    this.panelEl = document.getElementById('graphics-panel');
    this.listEl = document.getElementById('modules-list');
    this.dbgFps = document.getElementById('dbg-fps');
    this.dbgMs = document.getElementById('dbg-ms');
    this.dbgCalls = document.getElementById('dbg-calls');
    this.dbgTris = document.getElementById('dbg-tris');

    this.controls = new Map();
    this.isOpen = false;

    this._renderModuleControls();
    this._bindButtons();
  }

  _renderModuleControls() {
    this.listEl.innerHTML = '';
    for (const def of RENDER_MODULE_DEFINITIONS) {
      const item = document.createElement('div');
      item.className = 'module-item';
      item.innerHTML = `
        <div class="module-top">
          <span class="module-name">${def.name}</span>
          <label class="toggle-switch">
            <input type="checkbox" ${def.enabled ? 'checked' : ''} data-id="${def.id}" />
            <span class="toggle-track"></span>
          </label>
        </div>
        <div class="module-desc">${def.description}</div>
        <div class="module-controls">
          <input type="range" class="module-slider" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.scale}" data-id="${def.id}" />
          <span class="module-val">${Math.round(def.scale * 100)}%</span>
        </div>
      `;

      const checkbox = item.querySelector('input[type="checkbox"]');
      const slider = item.querySelector('input[type="range"]');
      const valSpan = item.querySelector('.module-val');

      checkbox.addEventListener('change', () => {
        this.pipeline.setModuleConfig(def.id, { enabled: checkbox.checked });
      });

      slider.addEventListener('input', () => {
        const val = parseFloat(slider.value);
        valSpan.textContent = `${Math.round(val * 100)}%`;
        this.pipeline.setModuleConfig(def.id, { scale: val });
      });

      this.controls.set(def.id, { checkbox, slider, valSpan });
      this.listEl.appendChild(item);
    }
  }

  _bindButtons() {
    document.getElementById('btn-close-panel').addEventListener('click', () => this.toggle(false));
    document.getElementById('btn-hud-settings').addEventListener('click', () => this.toggle());
    document.getElementById('btn-open-graphics').addEventListener('click', () => this.toggle(true));

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const presetName = btn.dataset.preset;
        this.pipeline.applyPreset(presetName);
        this.syncFromPipeline();
      });
    });

    document.querySelectorAll('.act-jump-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = parseInt(btn.dataset.act, 10);
        this.setActiveActButton(act);
        if (this.onJumpAct) this.onJumpAct(act);
      });
    });
  }

  setActiveActButton(actNum) {
    document.querySelectorAll('.act-jump-btn').forEach((b) => {
      b.classList.toggle('active', parseInt(b.dataset.act, 10) === actNum);
    });
  }

  syncFromPipeline() {
    for (const [id, ctrl] of this.controls.entries()) {
      const mod = this.pipeline.modules[id];
      if (!mod) continue;
      ctrl.checkbox.checked = !!mod.enabled;
      ctrl.slider.value = mod.scale;
      ctrl.valSpan.textContent = `${Math.round(mod.scale * 100)}%`;
    }
  }

  toggle(forceState) {
    this.isOpen = forceState !== undefined ? forceState : !this.isOpen;
    this.panelEl.classList.toggle('panel-hidden', !this.isOpen);
    if (this.isOpen && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  updateStats(fps, frameMs, stats) {
    if (!this.isOpen) return;
    this.dbgFps.textContent = Math.round(fps);
    this.dbgMs.textContent = frameMs.toFixed(1);
    this.dbgCalls.textContent = stats.calls;
    this.dbgTris.textContent = stats.triangles > 999 ? `${(stats.triangles / 1000).toFixed(1)}k` : stats.triangles;
  }
}
