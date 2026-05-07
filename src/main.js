/* ═══════════════════════════════════════════════════════
   main.js — Phaser 3 Game Configuration & Bootstrap
   ═══════════════════════════════════════════════════════ */
'use strict';

// ── PHASER CONFIG ─────────────────────────────────────────────
const phaserConfig = {
  type: Phaser.AUTO,
  width:  GPE.VIEW_W,
  height: GPE.VIEW_H,
  backgroundColor: '#000000',
  parent: 'game-container',

  scale: {
    mode:         Phaser.Scale.FIT,
    autoCenter:   Phaser.Scale.CENTER_BOTH,
    width:        GPE.VIEW_W,
    height:       GPE.VIEW_H,
    min: { width: 320, height: 240 },
  },

  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug:   GPE.DEBUG,
    },
  },

  render: {
    pixelArt:       true,
    antialias:      false,
    roundPixels:    true,
  },

  scene: [
    BootScene,
    MainMenuScene,
    GameScene,
    UIScene,
    PauseScene,
  ],
};

// ── LAUNCH GAME ───────────────────────────────────────────────
const game = new Phaser.Game(phaserConfig);

// ── RESIZE HANDLER ────────────────────────────────────────────
window.addEventListener('resize', () => {
  game.scale.refresh();
});

// ── PREVENT CONTEXT MENU ──────────────────────────────────────
document.addEventListener('contextmenu', e => e.preventDefault());

// ── WAKE AUDIO ON FIRST INTERACTION ─────────────────────────
document.addEventListener('pointerdown', () => GPE.audio.resume(), { once: true });
document.addEventListener('keydown',     () => GPE.audio.resume(), { once: true });
document.addEventListener('touchstart',  () => GPE.audio.resume(), { once: true, passive:true });

// ── HANDLE VISIBILITY CHANGE (auto-pause) ─────────────────────
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    GPE.audio.setMusicVol(0);
  } else {
    const settings = GPE.save.loadSettings();
    GPE.audio.setMusicVol(settings.musicVol ?? 0.35);
    GPE.audio.resume();
  }
});

// ── COLOR HELPER (for GPE.color.fromHex) ────────────────────
GPE.color.fromHex = function(hex) {
  return parseInt((hex||'#000000').replace('#',''), 16);
};

console.log('[GPE] Game launched — Gear Perks: Echoes Beyond v' + GPE.VERSION);
