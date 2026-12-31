/**
 * Lore & Narrative Progression System for Vengeance of the Proboscis
 * Manages emotional memories, Act I scouting intel, Act II ancient waystones,
 * Shaman dialogue, and Act III tragic climax beats.
 */
export const LORE_ENTRIES = {
  prologue: {
    id: 'prologue',
    tag: 'MEMORY I · THE NIGHT SHE FELL',
    title: 'Lyra’s Last Flight',
    text: 'We only needed a single drop to carry our brood through the frost. One careless palm from Arthur Vance turned her into a smear on the kitchen granite.'
  },
  lyraMemorial: {
    id: 'lyraMemorial',
    tag: 'MEMORY II · THE COUNTERTOP',
    title: 'Where Her Wings Stopped',
    text: 'A faint crimson smudge beside the coffee mug—wiped half-clean with a paper towel. He didn’t even pause his morning routine.'
  },
  arthurJournal: {
    id: 'arthurJournal',
    tag: 'INTEL · DINING TABLE NOTE',
    title: 'Arthur Vance’s Insomnia',
    text: '“Day 14 without sleep. Keep hearing that damn buzzing by the sink. Bought a UV zapper and sticky strips.” — He is already on edge.'
  },
  wristScouted: {
    id: 'wristScouted',
    tag: 'WEAK SPOT I · EXPOSED WRIST',
    title: 'Pulse Near the Cuff',
    text: 'When he pauses by the counter, his rolled sleeve exposes the radial vein. Too close to his swatting hand—risky, but valuable.'
  },
  neckScouted: {
    id: 'neckScouted',
    tag: 'WEAK SPOT II · CAROTID NECK',
    title: 'The Unprotected Throat',
    text: 'Beneath his jaw, the skin is warm and thin. If the ancient blight enters here, it will reach his heart in seconds.'
  },
  waystone1: {
    id: 'waystone1',
    tag: 'WAYSTONE I · FLOODED DRAIN',
    title: 'The First Blood Oath',
    text: '“When a giant crushes one of the Swarm without mercy, the bereaved may walk the Rain-Cut Trench to the Elder.”'
  },
  waystone2: {
    id: 'waystone2',
    tag: 'WAYSTONE II · WEATHERED BIRDBATH',
    title: 'The Blight of the Marsh',
    text: '“Brewed from stagnant millennia beneath the shrine roots. One drop fells a titan—yet no stinger survives the fever it carries.”'
  },
  waystone3: {
    id: 'waystone3',
    tag: 'WAYSTONE III · SHRINE THRESHOLD',
    title: 'The Price of Vengeance',
    text: '“To coat thy proboscis is to accept thy own end. Vengeance is not survival; it is a final song.”'
  },
  shamanRitual: {
    id: 'shamanRitual',
    tag: 'ELDER VEXIS · MOSQUITO SHAMAN',
    title: 'Anointed in Ancient Blight',
    text: '“Drink deep of the emerald rot, grieving one. Your stinger now burns with the wrath of a thousand swatted kin. Fly home—and do not flinch when his palm falls.”'
  },
  climaxHalfway: {
    id: 'climaxHalfway',
    tag: 'ACT III · POINT OF NO RETURN',
    title: 'He Feels the Burn',
    text: 'Arthur gasps and whips his palm upward in slow motion—HOLD STEADY! Finish the injection before impact!'
  }
};

export class LoreSystem {
  constructor() {
    this.discovered = new Set();
    this.toastEl = document.getElementById('lore-toast');
    this.tagEl = document.getElementById('lore-tag');
    this.titleEl = document.getElementById('lore-title');
    this.bodyEl = document.getElementById('lore-body');
    this.countEl = document.getElementById('lore-counter');
    this.hideTimer = null;
  }

  unlock(id) {
    const entry = LORE_ENTRIES[id];
    if (!entry) return false;
    const isNew = !this.discovered.has(id);
    this.discovered.add(id);

    if (this.toastEl) {
      this.tagEl.textContent = entry.tag;
      this.titleEl.textContent = entry.title;
      this.bodyEl.textContent = entry.text;
      this.toastEl.classList.add('visible');

      if (this.hideTimer) clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => {
        this.toastEl.classList.remove('visible');
      }, 7500);
    }

    if (this.countEl) {
      this.countEl.textContent = `${this.discovered.size} / ${Object.keys(LORE_ENTRIES).length} LORE`;
    }
    return isNew;
  }

  has(id) {
    return this.discovered.has(id);
  }

  reset() {
    this.discovered.clear();
    if (this.toastEl) this.toastEl.classList.remove('visible');
    if (this.countEl) {
      this.countEl.textContent = `0 / ${Object.keys(LORE_ENTRIES).length} LORE`;
    }
  }
}
