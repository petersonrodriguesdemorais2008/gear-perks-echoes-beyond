/* ═══════════════════════════════════════════════════════
   SaveManager.js — LocalStorage Save System (4 slots)
   ═══════════════════════════════════════════════════════ */
'use strict';

GPE.SaveManager = class {
  constructor() {
    this.KEY_PREFIX = 'gpeb_save_';
    this.SLOTS = ['auto', '1', '2', '3'];
    this.VERSION = 1;
  }

  // ─── SAVE ────────────────────────────────────────────────────
  /** Save player state to a slot. Slot: 'auto','1','2','3' */
  save(slot, player) {
    if (!this.SLOTS.includes(slot)) { console.warn('[Save] Bad slot:', slot); return false; }
    try {
      const payload = {
        version:   this.VERSION,
        timestamp: Date.now(),
        playtime:  player.playtime || 0,
        level:     player.level,
        data:      this._serialize(player)
      };
      localStorage.setItem(this.KEY_PREFIX + slot, JSON.stringify(payload));
      if (slot !== 'auto') GPE.audio.sfx.save();
      console.log(`[Save] Saved to slot "${slot}"`);
      return true;
    } catch(e) {
      console.error('[Save] Save failed:', e);
      GPE.notify('Save failed! Storage full?', 'warn');
      return false;
    }
  }

  /** Autosave shorthand */
  autosave(player) {
    return this.save('auto', player);
  }

  // ─── LOAD ────────────────────────────────────────────────────
  load(slot) {
    try {
      const raw = localStorage.getItem(this.KEY_PREFIX + slot);
      if (!raw) return null;
      const payload = JSON.parse(raw);
      if (!payload || payload.version !== this.VERSION) {
        console.warn('[Save] Version mismatch in slot', slot);
        return null;
      }
      const player = this._deserialize(payload.data);
      console.log(`[Save] Loaded slot "${slot}" (level ${player.level})`);
      return player;
    } catch(e) {
      console.error('[Save] Load failed:', e);
      return null;
    }
  }

  // ─── SLOT INFO ────────────────────────────────────────────────
  slotInfo(slot) {
    try {
      const raw = localStorage.getItem(this.KEY_PREFIX + slot);
      if (!raw) return null;
      const p = JSON.parse(raw);
      return {
        slot,
        timestamp: p.timestamp,
        playtime:  p.playtime || 0,
        level:     p.level || 1,
        dateStr:   new Date(p.timestamp).toLocaleString()
      };
    } catch(e) { return null; }
  }

  allSlotInfos() {
    return this.SLOTS.map(s => ({ slot: s, info: this.slotInfo(s) }));
  }

  hasSave(slot) { return localStorage.getItem(this.KEY_PREFIX + slot) !== null; }
  hasAnySave()  { return this.SLOTS.some(s => this.hasSave(s)); }

  deleteSave(slot) {
    localStorage.removeItem(this.KEY_PREFIX + slot);
    console.log(`[Save] Deleted slot "${slot}"`);
  }

  // ─── ACHIEVEMENTS ─────────────────────────────────────────────
  saveAchievements(data) {
    try { localStorage.setItem('gpeb_achievements', JSON.stringify(data)); } catch(e) {}
  }

  loadAchievements() {
    try {
      const raw = localStorage.getItem('gpeb_achievements');
      return raw ? JSON.parse(raw) : {};
    } catch(e) { return {}; }
  }

  // ─── SETTINGS ────────────────────────────────────────────────
  saveSettings(s) { try { localStorage.setItem('gpeb_settings', JSON.stringify(s)); } catch(e) {} }
  loadSettings() {
    try {
      const raw = localStorage.getItem('gpeb_settings');
      return raw ? JSON.parse(raw) : { musicVol:.35, sfxVol:.6 };
    } catch(e) { return { musicVol:.35, sfxVol:.6 }; }
  }

  // ─── SERIALIZE / DESERIALIZE ──────────────────────────────────
  _serialize(player) {
    return JSON.parse(JSON.stringify({
      name:            player.name,
      level:           player.level,
      xp:              player.xp,
      attributes:      player.attributes,
      attrPts:         player.attrPts,
      skillPts:        player.skillPts,
      gold:            player.gold,
      hp:              player.hp,
      stamina:         player.stamina,
      equipment:       player.equipment,
      inventory:       player.inventory,
      echoInv:         player.echoInv,
      equippedEchoes:  player.equippedEchoes,
      skills:          player.skills,
      unlockedSkills:  player.unlockedSkills,
      skillTree:       player.skillTree,
      quests:          player.quests,
      achievements:    player.achievements,
      bestiary:        player.bestiary,
      waypointsUnlocked: player.waypointsUnlocked,
      mapRevealed:     player.mapRevealed,
      playtime:        player.playtime,
      currentMap:      player.currentMap,
      currentBiome:    player.currentBiome,
      pos:             player.pos,
    }));
  }

  _deserialize(data) {
    const def = GPE.defaultPlayer();
    return Object.assign(def, data, {
      // Ensure arrays are arrays
      inventory:       Array.isArray(data.inventory)      ? data.inventory      : new Array(GPE.INV_SLOTS).fill(null),
      echoInv:         Array.isArray(data.echoInv)        ? data.echoInv        : new Array(GPE.ECHO_SLOTS).fill(null),
      equippedEchoes:  Array.isArray(data.equippedEchoes) ? data.equippedEchoes : [],
      skills:          Array.isArray(data.skills)         ? data.skills         : ['slash','fireball'],
      unlockedSkills:  Array.isArray(data.unlockedSkills) ? data.unlockedSkills : ['slash','fireball'],
      statusFx:        [],
      derived:         {}
    });
  }
};

GPE.save = new GPE.SaveManager();
