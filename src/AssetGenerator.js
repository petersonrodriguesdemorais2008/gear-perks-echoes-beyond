/* ═══════════════════════════════════════════════════════
   AssetGenerator.js — Procedural Sprite Textures (Phaser Graphics)
   ═══════════════════════════════════════════════════════ */
'use strict';

GPE.AssetGenerator = {

  /** Generate ALL game textures into the Phaser texture manager. */
  generateAll(scene) {
    console.log('[Assets] Generating procedural textures...');
    this._scene = scene;
    this.genTiles(scene);
    this.genPlayer(scene);
    this.genEnemies(scene);
    this.genBosses(scene);
    this.genUI(scene);
    this.genParticles(scene);
    this.genItems(scene);
    console.log('[Assets] All textures generated.');
  },

  /** Helper: create a RenderTexture, draw with Graphics, save as named texture. */
  _make(scene, key, w, h, drawFn) {
    if (scene.textures.exists(key)) return;
    const rt = scene.add.renderTexture(0, 0, w, h);
    const g  = scene.add.graphics();
    drawFn(g, w, h);
    rt.draw(g);
    rt.saveTexture(key);
    g.destroy();
    rt.destroy();
  },

  // ── TILES ─────────────────────────────────────────────────────
  genTiles(scene) {
    const S = GPE.TILE * GPE.SCALE;   // 32px rendered tile

    // Ground tiles per biome
    const grounds = {
      verdant_ground: [0x2a5a1a, 0x254f16, 0x2f6520, 0x336622],
      ashen_ground:   [0x5a4020, 0x6b4c28, 0x50381a, 0x7a5530],
      frost_ground:   [0xaaccdd, 0x88aacc, 0xbbd8e8, 0x99bbcc],
      nyzul_ground:   [0x112244, 0x0d1c3a, 0x142850, 0x1a3060],
      void_ground:    [0x0a0014, 0x0d0018, 0x07000e, 0x110022],
    };

    for (const [key, cols] of Object.entries(grounds)) {
      this._make(scene, key, S, S, (g) => {
        g.fillStyle(cols[0]); g.fillRect(0,0,S,S);
        // Pixel detail
        for (let i = 0; i < 8; i++) {
          const x = GPE.rand.int(0,S-4), y = GPE.rand.int(0,S-4);
          g.fillStyle(cols[GPE.rand.int(1,cols.length-1)], .4);
          g.fillRect(x,y,GPE.rand.int(2,5),GPE.rand.int(2,5));
        }
      });
    }

    // Wall tiles
    const walls = {
      verdant_wall: [0x1a3a0a, 0x234d10],
      ashen_wall:   [0x3a2010, 0x4a2c14],
      frost_wall:   [0x6688aa, 0x7799bb],
      nyzul_wall:   [0x080e22, 0x0c1530],
      void_wall:    [0x050008, 0x0a0014],
    };

    for (const [key, cols] of Object.entries(walls)) {
      this._make(scene, key, S, S, (g) => {
        g.fillStyle(cols[0]); g.fillRect(0,0,S,S);
        // Brick pattern
        for (let row=0; row<2; row++) for (let col=0; col<2; col++) {
          const ox = (row%2)*(S/2);
          g.lineStyle(1,cols[1],.7);
          g.strokeRect(col*S/2 + ox%S*.5, row*S/2, S/2-1, S/2-1);
        }
        g.fillStyle(cols[1], .3);
        g.fillRect(0,0,S,4);
      });
    }

    // Water tile (nyzul)
    this._make(scene, 'water', S, S, (g) => {
      g.fillStyle(0x0a2a5a); g.fillRect(0,0,S,S);
      for (let i=0;i<5;i++){
        g.fillStyle(0x1a4a8a,.5);
        g.fillRect(GPE.rand.int(0,S-8),GPE.rand.int(0,S-4),GPE.rand.int(6,14),2);
      }
    });

    // Door
    this._make(scene, 'door', S, S*1.5, (g) => {
      g.fillStyle(0x4a3020); g.fillRect(4,0,S-8,S*1.5);
      g.lineStyle(2,0x6a5040); g.strokeRect(4,0,S-8,S*1.5);
      g.fillStyle(0xffcc44); g.fillCircle(S-10,S*.5,3);
    });

    // Chest
    this._make(scene, 'chest', S, S*.7, (g) => {
      g.fillStyle(0x6a3a10); g.fillRect(0,0,S,S*.7);
      g.fillStyle(0x8a5030); g.fillRect(0,0,S,S*.3);
      g.lineStyle(2,0x4a2008); g.strokeRect(0,0,S,S*.7);
      g.lineStyle(1,0xffaa33); g.strokeRect(0,S*.3,S,1);
      g.fillStyle(0xffcc44); g.fillCircle(S*.5,S*.5,4);
    });

    // Waypoint
    this._make(scene, 'waypoint', S, S*1.5, (g) => {
      g.fillStyle(0x2244aa,.8); g.fillTriangle(S*.5,0, 0,S*.8, S,S*.8);
      g.fillStyle(0x4488ff); g.fillCircle(S*.5,S*.5,8);
      g.fillStyle(0x88ccff); g.fillCircle(S*.5,S*.5,4);
    });

    // NPC interaction indicator
    this._make(scene, 'npc_arrow', 20, 20, (g) => {
      g.fillStyle(0xffcc00);
      g.fillTriangle(10,0, 0,15, 20,15);
    });
  },

  // ── PLAYER ────────────────────────────────────────────────────
  genPlayer(scene) {
    const S = 28;
    // Walk frames (4 directions × 2 frames)
    const dirs = { down:[0,0], up:[1,0], left:[2,0], right:[3,0] };

    for (const [dir, _] of Object.entries(dirs)) {
      for (const frame of [0,1]) {
        this._make(scene, `player_${dir}_${frame}`, S, S, (g) => {
          const legOff = (frame === 1) ? 2 : 0;
          // Shadow
          g.fillStyle(0x000000,.25); g.fillEllipse(S/2,S-3,S*.6,6);
          // Body
          g.fillStyle(0x4466cc); g.fillRect(8,10,12,12);
          // Head
          g.fillStyle(0xddbb88); g.fillCircle(S/2,9,7);
          // Eyes
          const eyeDx = dir==='left'?-2:dir==='right'?2:0;
          if (dir!=='up'){
            g.fillStyle(0x223388); g.fillCircle(S/2+eyeDx-2,9,1.5); g.fillCircle(S/2+eyeDx+2,9,1.5);
          }
          // Hair
          g.fillStyle(0x884422); g.fillRect(S/2-5,3,10,4);
          // Legs
          g.fillStyle(0x225588);
          g.fillRect(8,22,5,5+legOff); g.fillRect(15,22,5,5-(legOff>0?legOff:0));
          // Sword
          if (dir==='right'){
            g.lineStyle(2,0xdddddd); g.lineBetween(20,14,S-2,10);
          } else if (dir==='left'){
            g.lineStyle(2,0xdddddd); g.lineBetween(8,14,2,10);
          } else {
            g.lineStyle(2,0xdddddd); g.lineBetween(S/2+8,12,S/2+10,4);
          }
        });
      }
    }

    // Attack frame
    this._make(scene, 'player_attack', S, S, (g) => {
      g.fillStyle(0x000000,.25); g.fillEllipse(S/2,S-3,S*.6,6);
      g.fillStyle(0x4466cc); g.fillRect(8,10,12,12);
      g.fillStyle(0xddbb88); g.fillCircle(S/2,9,7);
      g.fillStyle(0x884422); g.fillRect(S/2-5,3,10,4);
      g.fillStyle(0x225588); g.fillRect(8,22,5,7); g.fillRect(15,22,5,7);
      // Big sword swing
      g.lineStyle(3,0xdddddd); g.lineBetween(S/2,S/2,S-2,2);
      g.fillStyle(0xffffff,.5); g.fillTriangle(S/2,S/2,S-5,4,S-2,8);
    });
  },

  // ── ENEMIES ───────────────────────────────────────────────────
  genEnemies(scene) {
    for (const [id, def] of Object.entries(GPE.Data.ENEMIES)) {
      this._makeEnemy(scene, id, def);
    }
    // Generic enemy fallback
    this._make(scene, 'enemy_default', 28, 28, (g) => {
      g.fillStyle(0xff4444); g.fillCircle(14,14,12);
      g.fillStyle(0xdd2222); g.fillRect(8,10,4,8); g.fillRect(16,10,4,8);
      g.fillStyle(0xffffff); g.fillCircle(11,12,3); g.fillCircle(17,12,3);
      g.fillStyle(0x000000); g.fillCircle(11,12,1.5); g.fillCircle(17,12,1.5);
    });
  },

  _makeEnemy(scene, id, def) {
    const key = 'enemy_' + id;
    if (scene.textures.exists(key)) return;
    const S = def.size * 2;
    this._make(scene, key, S, S, (g) => {
      const c = def.col;
      const dark = Phaser.Display.Color.IntegerToColor(c);
      dark.darken(30);
      const darkCol = dark.color;

      if (def.shape === 'circle') {
        g.fillStyle(0x000000,.3); g.fillEllipse(S/2,S-4,S*.7,8);
        g.fillStyle(c); g.fillCircle(S/2, S/2-2, S/2-3);
        g.fillStyle(darkCol,.8); g.fillCircle(S/2, S/2-2, S/2-8);
        // Eyes
        g.fillStyle(0xff2222); g.fillCircle(S/2-5,S/2-4,3); g.fillCircle(S/2+5,S/2-4,3);
        g.fillStyle(0xffffff,.9); g.fillCircle(S/2-4,S/2-3,1.5); g.fillCircle(S/2+6,S/2-3,1.5);
      } else if (def.shape === 'quad') {
        g.fillStyle(0x000000,.3); g.fillEllipse(S/2,S-4,S*.7,8);
        g.fillStyle(c); g.fillRect(4,4,S-8,S-8);
        g.fillStyle(darkCol,.7); g.fillRect(4,4,S-8,8);
        g.lineStyle(2,darkCol,.8); g.strokeRect(4,4,S-8,S-8);
        // Eyes
        g.fillStyle(0xff4400); g.fillRect(S/2-8,S/2-6,6,6); g.fillRect(S/2+2,S/2-6,6,6);
        g.fillStyle(0xffff00,.8); g.fillRect(S/2-7,S/2-5,4,4); g.fillRect(S/2+3,S/2-5,4,4);
      } else {
        // Triangle shape
        g.fillStyle(0x000000,.3); g.fillEllipse(S/2,S-4,S*.7,8);
        g.fillStyle(c); g.fillTriangle(S/2,4, 4,S-6, S-4,S-6);
        g.fillStyle(darkCol,.7); g.fillTriangle(S/2,4, S/2-6,S-10, S/2+6,S-10);
        g.fillStyle(0xff0000); g.fillCircle(S/2,S/2,3);
      }
    });
  },

  // ── BOSSES ────────────────────────────────────────────────────
  genBosses(scene) {
    for (const [id, def] of Object.entries(GPE.Data.BOSSES)) {
      const key = 'boss_' + id;
      const S = def.size * 2;
      this._make(scene, key, S, S, (g) => {
        const c = def.col;
        // Glow ring
        g.fillStyle(c, .15); g.fillCircle(S/2,S/2,S/2);
        g.fillStyle(c, .25); g.fillCircle(S/2,S/2,S/2-4);
        // Body
        g.fillStyle(c); g.fillCircle(S/2,S/2,S/2-10);
        // Core detail
        g.fillStyle(0xffffff,.3); g.fillCircle(S/2-8,S/2-8,S/8);
        // Eyes (3 for bosses)
        g.fillStyle(0xff0000); g.fillCircle(S/2-10,S/2-5,5); g.fillCircle(S/2+10,S/2-5,5); g.fillCircle(S/2,S/2-14,4);
        g.fillStyle(0xffffff); g.fillCircle(S/2-9,S/2-4,2.5); g.fillCircle(S/2+11,S/2-4,2.5); g.fillCircle(S/2+1,S/2-13,2);
        // Crown / horns
        g.lineStyle(3,0xffd700); g.strokeTriangle(S/2-14,S/2-S*.3, S/2-8,4, S/2-2,S/2-S*.28);
        g.lineStyle(3,0xffd700); g.strokeTriangle(S/2+14,S/2-S*.3, S/2+8,4, S/2+2,S/2-S*.28);
        // Border
        g.lineStyle(3,0xffd700,.8); g.strokeCircle(S/2,S/2,S/2-8);
      });
    }
  },

  // ── UI ELEMENTS ───────────────────────────────────────────────
  genUI(scene) {
    // Health bar segments
    this._make(scene,'bar_hp', 100, 12, (g) => {
      g.fillStyle(0x220000); g.fillRect(0,0,100,12);
      g.fillStyle(0xff3333); g.fillRect(1,1,98,10);
      g.fillStyle(0xff6666,.5); g.fillRect(1,1,98,4);
    });
    this._make(scene,'bar_stam', 100, 8, (g) => {
      g.fillStyle(0x002200); g.fillRect(0,0,100,8);
      g.fillStyle(0x44ff88); g.fillRect(1,1,98,6);
    });
    this._make(scene,'bar_xp', 100, 6, (g) => {
      g.fillStyle(0x111100); g.fillRect(0,0,100,6);
      g.fillStyle(0xffcc00); g.fillRect(1,1,98,4);
    });
    this._make(scene,'bar_boss', 400, 18, (g) => {
      g.fillStyle(0x110000); g.fillRect(0,0,400,18);
      g.fillStyle(0xff2200); g.fillRect(2,2,396,14);
      g.fillStyle(0xff6600,.5); g.fillRect(2,2,396,5);
      g.lineStyle(2,0xff4400); g.strokeRect(0,0,400,18);
    });

    // Minimap overlay
    this._make(scene,'minimap_bg', 132, 132, (g) => {
      g.fillStyle(0x000000,.8); g.fillRect(0,0,132,132);
      g.lineStyle(2,0x2244aa); g.strokeRect(0,0,132,132);
    });
    this._make(scene,'minimap_player', 6, 6, (g) => {
      g.fillStyle(0x4488ff); g.fillCircle(3,3,3);
    });
    this._make(scene,'minimap_wall', 4, 4, (g) => {
      g.fillStyle(0x334455); g.fillRect(0,0,4,4);
    });
    this._make(scene,'minimap_floor', 4, 4, (g) => {
      g.fillStyle(0x223322,.9); g.fillRect(0,0,4,4);
    });
    this._make(scene,'minimap_enemy', 4, 4, (g) => {
      g.fillStyle(0xff3333); g.fillRect(0,0,4,4);
    });
    this._make(scene,'minimap_npc', 4, 4, (g) => {
      g.fillStyle(0xffcc00); g.fillRect(0,0,4,4);
    });
  },

  // ── PARTICLES & FX ───────────────────────────────────────────
  genParticles(scene) {
    // Generic spark
    this._make(scene,'spark', 6, 6, (g) => {
      g.fillStyle(0xffffff); g.fillCircle(3,3,3);
    });
    this._make(scene,'spark_fire', 6, 6, (g) => {
      g.fillStyle(0xff6600); g.fillCircle(3,3,3);
      g.fillStyle(0xffcc00,.7); g.fillCircle(3,3,2);
    });
    this._make(scene,'spark_ice', 6, 6, (g) => {
      g.fillStyle(0x88ddff); g.fillCircle(3,3,3);
      g.fillStyle(0xffffff,.8); g.fillCircle(3,3,1.5);
    });
    this._make(scene,'spark_lightning', 6, 6, (g) => {
      g.fillStyle(0xffff44); g.fillRect(0,0,6,6);
      g.fillStyle(0xffffff,.7); g.fillRect(1,1,4,4);
    });
    this._make(scene,'spark_void', 6, 6, (g) => {
      g.fillStyle(0xaa44ff); g.fillCircle(3,3,3);
      g.fillStyle(0x6600cc,.8); g.fillCircle(3,3,1.5);
    });
    // Smoke
    this._make(scene,'smoke', 12, 12, (g) => {
      g.fillStyle(0x888888,.4); g.fillCircle(6,6,6);
    });
    // Blood
    this._make(scene,'blood', 5, 5, (g) => {
      g.fillStyle(0xcc1111); g.fillCircle(2.5,2.5,2.5);
    });
    // Gold coin
    this._make(scene,'gold_particle', 7, 7, (g) => {
      g.fillStyle(0xffcc00); g.fillCircle(3.5,3.5,3.5);
      g.fillStyle(0xffee88,.8); g.fillCircle(2.5,2.5,2);
    });
    // Pickup glow
    this._make(scene,'pickup_glow', 24, 24, (g) => {
      g.fillStyle(0xffcc00,.18); g.fillCircle(12,12,12);
      g.fillStyle(0xffcc00,.35); g.fillCircle(12,12,7);
    });
    // Void tear (for void skills)
    this._make(scene,'void_tear', 10, 10, (g) => {
      g.fillStyle(0xaa00ff,.8); g.fillEllipse(5,5,10,5);
      g.fillStyle(0x000000); g.fillEllipse(5,5,6,3);
    });
  },

  // ── ITEM ICONS ────────────────────────────────────────────────
  genItems(scene) {
    const items = [
      ['item_weapon',  0xdddddd, (g,S) => { g.lineStyle(3,0xdddddd); g.lineBetween(4,S-4,S-4,4); g.lineStyle(2,0x888888); g.lineBetween(2,S-6,6,S-2); }],
      ['item_armor',   0x4466aa, (g,S) => { g.fillStyle(0x4466aa); g.fillRect(4,8,S-8,S-12); g.fillStyle(0x2244cc); g.fillTriangle(S/2,4, 4,8, S-4,8); }],
      ['item_helmet',  0x888888, (g,S) => { g.fillStyle(0x888888); g.fillEllipse(S/2,S/2-2,S-8,S-8); g.fillStyle(0x555555); g.fillRect(4,S/2-2,S-8,8); }],
      ['item_boots',   0x664422, (g,S) => { g.fillStyle(0x664422); g.fillRect(4,S/2,S-8,S/2-4); g.fillStyle(0x442210); g.fillRect(4,S/2,S-8,6); }],
      ['item_accessory',0xffcc00,(g,S) => { g.lineStyle(2,0xffcc00); g.strokeCircle(S/2,S/2,S/2-4); g.fillStyle(0x88aaff); g.fillCircle(S/2,S/2,4); }],
      ['item_potion',  0xff4444, (g,S) => { g.fillStyle(0xffffff); g.fillRect(S/2-3,2,6,6); g.fillStyle(0xff4444); g.fillEllipse(S/2,S/2+2,S-8,S-8); }],
      ['item_echo',    0xaa44ff, (g,S) => { g.fillStyle(0xaa44ff,.7); g.fillDiamond(S/2,S/2,S-8,S-8); g.fillStyle(0xcc88ff); g.fillDiamond(S/2,S/2,S/2-2,S/2-2); }],
    ];
    for (const [key, col, fn] of items) {
      this._make(scene, key, 24, 24, (g) => fn(g, 24));
    }

    // Biome-specific item tints handled in game by just tinting sprites
    // Chest glow
    this._make(scene,'item_glow', 32, 32, (g) => {
      g.fillStyle(0xffcc00,.12); g.fillCircle(16,16,16);
      g.fillStyle(0xffcc00,.2);  g.fillCircle(16,16,10);
    });
  },

  // ── NPC SPRITES ───────────────────────────────────────────────
  genNPCs(scene, npcIds) {
    for (const id of npcIds) {
      const key = 'npc_' + id;
      if (scene.textures.exists(key)) continue;
      const npc = GPE.Data.NPCS[id];
      if (!npc) continue;
      const hue = Math.abs(id.charCodeAt(0) * 77 + id.charCodeAt(id.length-1) * 33) % 360;
      const col = Phaser.Display.Color.HSVToRGB(hue/360, .5, .8).color;
      this._make(scene, key, 28, 36, (g) => {
        // Shadow
        g.fillStyle(0x000000,.25); g.fillEllipse(14,33,20,6);
        // Robe/Body
        g.fillStyle(col); g.fillRect(6,16,16,18);
        // Head
        g.fillStyle(0xddbb88); g.fillCircle(14,12,9);
        // Simple eyes
        g.fillStyle(0x222222); g.fillCircle(11,12,1.5); g.fillCircle(17,12,1.5);
        // Hair color based on id char
        const hairCol = (id.charCodeAt(1)%4 === 0) ? 0x442200 : (id.charCodeAt(1)%4===1) ? 0x221100 : 0x888888;
        g.fillStyle(hairCol); g.fillRect(6,5,16,6);
        // Quest marker area above head (yellow dot if has quest)
        if (npc.questId) { g.fillStyle(0xffcc00); g.fillCircle(14,2,3); }
      });
    }
  },

  /** Tint a color darker by pct [0,1] */
  _darken(col, pct) {
    const r = ((col>>16)&0xff) * (1-pct);
    const g2 = ((col>>8)&0xff) * (1-pct);
    const b  = (col&0xff) * (1-pct);
    return (r<<16)|(g2<<8)|b;
  },
};
