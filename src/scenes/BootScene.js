/* ═══════════════════════════════════════════════════════
   BootScene.js — Asset Loading & Initialization
   ═══════════════════════════════════════════════════════ */
'use strict';

class BootScene extends Phaser.Scene {
  constructor() { super({ key:'BootScene' }); }

  preload() {
    // Phaser has no external images to load — all generated procedurally.
    // We use preload() to initialize systems and show fake progress.
    let pct = 0;
    const steps = [
      [10,  'Initializing Echo systems...'],
      [25,  'Building world atlas...'],
      [40,  'Forging weapons...'],
      [55,  'Summoning enemies...'],
      [68,  'Carving dungeons...'],
      [80,  'Composing ancient music...'],
      [90,  'Binding Echoes...'],
      [98,  'Almost ready...'],
    ];

    let stepIdx = 0;
    const tick = () => {
      if (stepIdx < steps.length) {
        const [p, msg] = steps[stepIdx++];
        GPE.setLoadProgress(p, msg);
      }
    };

    // Simulated async load ticks
    this.time.addEvent({ delay:120, repeat:7, callback:tick });

    // Load settings from storage
    const settings = GPE.save.loadSettings();
    GPE.audio.setMusicVol(settings.musicVol ?? .35);
    GPE.audio.setSfxVol(settings.sfxVol ?? .6);
  }

  create() {
    GPE.setLoadProgress(100, 'Ready!');

    // Generate ALL procedural textures here (one-time, shared across scenes)
    GPE.AssetGenerator.generateAll(this);

    // Generate NPC textures
    GPE.AssetGenerator.genNPCs(this, Object.keys(GPE.Data.NPCS));

    // Pre-generate maps (all of them) and cache them
    GPE._mapCache = {};
    const allMaps = Object.values(GPE.MapGen.MAPS).flat();
    for (const mapId of allMaps) {
      GPE._mapCache[mapId] = GPE.MapGen.generate(mapId);
    }

    // Fade out loading screen then go to main menu
    this.time.delayedCall(600, () => {
      const screen = document.getElementById('loading-screen');
      if (screen) { screen.style.opacity='0'; setTimeout(()=>screen.style.display='none',850); }
      this.time.delayedCall(800, () => {
        this.scene.start('MainMenuScene');
      });
    });
  }
}
