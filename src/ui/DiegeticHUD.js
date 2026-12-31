export class DiegeticHUD {
  constructor() {
    this.elActLabel = document.getElementById('act-label');
    this.elActTitle = document.getElementById('act-title');
    this.elFps = document.getElementById('fps-val');
    this.elStaminaArc = document.getElementById('stamina-arc');
    this.elPathogenArc = document.getElementById('pathogen-arc');
    this.elStaminaFill = document.getElementById('stamina-fill');
    this.elPathogenFill = document.getElementById('pathogen-fill');
    this.elPathogenPill = document.getElementById('pathogen-meter-pill');
    this.elAlertFill = document.getElementById('alert-fill');
    this.elDangerVig = document.getElementById('danger-vignette');
    this.elSlowMoVig = document.getElementById('slowmo-vignette');
    this.elPathogenVig = document.getElementById('pathogen-vignette');
    this.elPrompt = document.getElementById('interact-prompt');
    this.elWhisper = document.getElementById('narrative-whisper');
    this.elObjective = document.getElementById('objective-line');
    this.elChecklist = document.getElementById('mission-checklist');
    this._lastChecklistKey = '';
  }

  setAct(num, title) {
    const roman = num === 1 ? 'ACT I' : (num === 2 ? 'ACT II' : 'ACT III');
    this.elActLabel.textContent = roman;
    this.elActTitle.textContent = title;
  }

  setNarrative(whisper, objective) {
    if (whisper !== undefined) this.elWhisper.textContent = whisper;
    if (objective !== undefined) this.elObjective.textContent = objective;
  }

  setChecklist(items) {
    if (!this.elChecklist) return;
    const key = items.map((i) => `${i.done ? '1' : '0'}:${i.label}`).join('|');
    if (key === this._lastChecklistKey) return;
    this._lastChecklistKey = key;

    this.elChecklist.innerHTML = items
      .map(
        (item) =>
          `<div class="mission-step ${item.done ? 'done' : ''}"><span>${item.done ? '✓' : '◇'}</span><span>${item.label}</span></div>`
      )
      .join('');
  }

  setInteractPrompt(text) {
    if (text) {
      this.elPrompt.textContent = text;
      this.elPrompt.classList.add('visible');
    } else {
      this.elPrompt.classList.remove('visible');
    }
  }

  update({ stamina, alertLevel, hasPathogen, pathogenCharge, inSlowMo, fps }) {
    const s = Math.max(0, Math.min(1, stamina));
    this.elStaminaArc.style.strokeDashoffset = (113.1 * (1 - s)).toFixed(2);
    this.elStaminaFill.style.width = `${Math.round(s * 100)}%`;

    if (hasPathogen) {
      this.elPathogenPill.style.display = 'flex';
      const p = Math.max(0, Math.min(1, pathogenCharge));
      this.elPathogenArc.style.strokeDashoffset = (131.95 * (1 - p)).toFixed(2);
      this.elPathogenFill.style.width = `${Math.round(p * 100)}%`;
      this.elPathogenVig.style.opacity = (0.35 + p * 0.45).toFixed(2);
    } else {
      this.elPathogenPill.style.display = 'none';
      this.elPathogenArc.style.strokeDashoffset = '131.95';
      this.elPathogenVig.style.opacity = '0';
    }

    const a = Math.max(0, Math.min(1, alertLevel));
    this.elAlertFill.style.width = `${Math.round(a * 100)}%`;
    this.elDangerVig.style.opacity = (Math.pow(a, 1.5) * 0.92).toFixed(2);

    this.elSlowMoVig.style.opacity = inSlowMo ? '0.88' : '0';

    if (fps !== undefined) {
      this.elFps.textContent = Math.round(fps);
    }
  }
}
