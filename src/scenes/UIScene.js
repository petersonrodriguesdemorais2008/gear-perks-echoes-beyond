/* ═══════════════════════════════════════════════════════
   UIScene.js — HUD, Minimap, Boss Bar, Shop Overlay
   ═══════════════════════════════════════════════════════ */
'use strict';

class UIScene extends Phaser.Scene {
  constructor() { super({ key:'UIScene' }); }

  create() {
    this._W = this.scale.width;
    this._H = this.scale.height;
    this._minimapDirty = true;
    this._shopOpen = false;
    this._bossBarVisible = false;

    this._buildHUD();
    this._buildMinimap();
    this._buildBossBar();
    this._buildSkillBar();
    this._buildInteractHint();

    // Refresh on events
    GPE.bus.on('stats_changed', () => this.refresh());

    this.time.addEvent({ delay: 100, loop: true, callback: () => {
      if (!GPE.G.paused) this.refreshBars();
    }});
  }

  // ── HUD ───────────────────────────────────────────────────────
  _buildHUD() {
    const W = this._W, H = this._H;
    const pad = 12;

    // Background panel
    const panel = this.add.graphics().setDepth(50);
    panel.fillStyle(0x000000, .65);
    panel.fillRoundedRect(pad, pad, 200, 76, 4);
    panel.lineStyle(1, 0x224488, .5);
    panel.strokeRoundedRect(pad, pad, 200, 76, 4);

    // HP bar
    this._hpBarBg = this.add.graphics().setDepth(51);
    this._hpBarFg = this.add.graphics().setDepth(52);
    this._hpText  = this.add.text(18, 20, 'HP', { fontFamily:'Courier New', fontSize:10, color:'#ff6666' }).setDepth(53);

    // Stamina bar
    this._stBarBg = this.add.graphics().setDepth(51);
    this._stBarFg = this.add.graphics().setDepth(52);
    this._stText  = this.add.text(18, 40, 'ST', { fontFamily:'Courier New', fontSize:10, color:'#44ff88' }).setDepth(53);

    // XP bar
    this._xpBarBg = this.add.graphics().setDepth(51);
    this._xpBarFg = this.add.graphics().setDepth(52);
    this._xpText  = this.add.text(18, 58, 'XP', { fontFamily:'Courier New', fontSize:10, color:'#ffcc00' }).setDepth(53);

    // Level & Gold
    this._levelText = this.add.text(W - pad - 4, pad + 6, 'Lv.1', {
      fontFamily:'Courier New', fontSize:13, color:'#4488ff', fontStyle:'bold'
    }).setOrigin(1, 0).setDepth(53);

    this._goldText = this.add.text(W - pad - 4, pad + 24, '💰 0g', {
      fontFamily:'Courier New', fontSize:12, color:'#ffcc44'
    }).setOrigin(1, 0).setDepth(53);

    // Map label
    this._mapLabel = this.add.text(W/2, 10, '', {
      fontFamily:'Courier New', fontSize:11, color:'#446688', letterSpacing:2
    }).setOrigin(.5, 0).setDepth(51);

    // Key hints
    this.add.text(pad + 4, H - 20, '[E] Interact  [I] Inventory  [ESC] Menu  [1-5] Skills  [SPACE] Dodge', {
      fontFamily:'Courier New', fontSize:9, color:'#223344'
    }).setDepth(50);

    this.refreshBars();
  }

  refreshBars() {
    const pl = GPE.G.player;
    if (!pl || !pl.derived) return;
    const d = pl.derived;
    const BW = 150, pad = 12;

    const drawBar = (bg, fg, x, y, w, h, pct, bgCol, fgCol) => {
      bg.clear(); fg.clear();
      bg.fillStyle(bgCol, .7); bg.fillRect(x, y, w, h);
      fg.fillStyle(fgCol);     fg.fillRect(x, y, Math.max(0, w * Math.min(1, pct)), h);
    };

    const hpPct = pl.hp / d.maxHp;
    const stPct = pl.stamina / d.maxStamina;
    const xpPct = pl.xp / GPE.xpForLevel(pl.level + 1);

    drawBar(this._hpBarBg, this._hpBarFg, 32, 20, BW, 10, hpPct, 0x330000, hpPct>.5 ? 0xff3333 : hpPct>.25 ? 0xff8800 : 0xff0000);
    drawBar(this._stBarBg, this._stBarFg, 32, 38, BW, 8,  stPct, 0x002200, 0x44ff88);
    drawBar(this._xpBarBg, this._xpBarFg, 32, 56, BW, 5,  xpPct, 0x111100, 0xffcc00);

    this._hpText.setText(`HP ${pl.hp}/${d.maxHp}`);
    this._stText.setText(`ST ${Math.round(pl.stamina)}/${d.maxStamina}`);
    this._xpText.setText(`XP ${pl.xp}/${GPE.xpForLevel(pl.level + 1)}`);
    this._levelText.setText(`Lv.${pl.level}`);
    this._goldText.setText(`💰 ${pl.gold}g`);

    const mapId = pl.currentMap || '';
    this._mapLabel.setText(mapId.replace(/_/g, ' ').toUpperCase());

    // Update skill bar cooldowns
    this._updateSkillBar();
  }

  refresh() { this.refreshBars(); }

  // ── SKILL BAR ────────────────────────────────────────────────
  _buildSkillBar() {
    const W = this._W, H = this._H;
    const slots = 5;
    const size  = Math.min(44, W / 10);
    const gap   = 4;
    const totalW = slots * (size + gap) - gap;
    const startX = W/2 - totalW/2;
    const y = H - size - 16;

    this._skillSlots = [];
    for (let i = 0; i < slots; i++) {
      const x = startX + i * (size + gap);
      const bg = this.add.graphics().setDepth(50);
      bg.fillStyle(0x000000, .7);
      bg.fillRoundedRect(x, y, size, size, 4);
      bg.lineStyle(1, 0x224488, .6);
      bg.strokeRoundedRect(x, y, size, size, 4);

      const icon = this.add.text(x + size/2, y + size/2 - 6, '', {
        fontFamily:'Courier New', fontSize:14
      }).setOrigin(.5).setDepth(52);

      const numLabel = this.add.text(x + 3, y + size - 12, `${i+1}`, {
        fontFamily:'Courier New', fontSize:8, color:'#446688'
      }).setDepth(53);

      const cdOverlay = this.add.graphics().setDepth(53);
      const cdText    = this.add.text(x + size/2, y + size/2, '', {
        fontFamily:'Courier New', fontSize:9, color:'#aaaaaa'
      }).setOrigin(.5).setDepth(54);

      this._skillSlots.push({ bg, icon, numLabel, cdOverlay, cdText, x, y, size, maxCd:0, cd:0 });
    }

    this._updateSkillBar();
  }

  _updateSkillBar() {
    const pl = GPE.G.player;
    if (!pl || !this._skillSlots) return;
    const gs = this.scene.get('GameScene');

    this._skillSlots.forEach((slot, i) => {
      const skillId = pl.skills[i];
      const skill   = GPE.SKILLS[skillId];
      slot.icon.setText(skill ? skill.icon : '');

      const cd = gs ? (gs._skillCds?.[skillId] || 0) : 0;
      slot.cdOverlay.clear();
      if (cd > 0 && slot.maxCd > 0) {
        const pct = cd / slot.maxCd;
        slot.cdOverlay.fillStyle(0x000000, .6);
        slot.cdOverlay.fillRoundedRect(slot.x, slot.y + slot.size * (1 - pct), slot.size, slot.size * pct, 4);
        slot.cdText.setText((cd / 1000).toFixed(1) + 's');
      } else {
        slot.cdText.setText('');
      }
    });
  }

  showSkillCd(index, maxCd) {
    if (this._skillSlots && this._skillSlots[index]) {
      this._skillSlots[index].maxCd = maxCd;
    }
  }

  // ── BOSS BAR ─────────────────────────────────────────────────
  _buildBossBar() {
    const W = this._W;
    const bw = Math.min(500, W * .65);
    const x  = W/2 - bw/2;
    const y  = 88;

    this._bossBarGroup = this.add.group();
    this._bossBarBg  = this.add.graphics().setDepth(55);
    this._bossBarFg  = this.add.graphics().setDepth(56);
    this._bossName   = this.add.text(W/2, y - 14, '', {
      fontFamily:'Courier New', fontSize:12, color:'#ff6644', letterSpacing:2, fontStyle:'bold'
    }).setOrigin(.5).setDepth(57);

    this._bossBarW = bw;
    this._bossBarX = x;
    this._bossBarY = y;
    this.hideBossBar();
  }

  showBossBar(name, maxHp) {
    this._bossMaxHp = maxHp;
    this._bossName.setText(`⚠ ${name} ⚠`);
    this._bossBarVisible = true;
    this.updateBossBar(maxHp, maxHp);
  }

  updateBossBar(hp, maxHp) {
    if (!this._bossBarVisible) return;
    const bw = this._bossBarW, x = this._bossBarX, y = this._bossBarY;
    const pct = Math.max(0, hp / maxHp);
    this._bossBarBg.clear();
    this._bossBarFg.clear();
    this._bossBarBg.fillStyle(0x110000, .85);
    this._bossBarBg.fillRoundedRect(x, y, bw, 14, 3);
    this._bossBarBg.lineStyle(1, 0xff2200, .7);
    this._bossBarBg.strokeRoundedRect(x, y, bw, 14, 3);
    this._bossBarFg.fillStyle(pct > .5 ? 0xff2200 : pct > .25 ? 0xff8800 : 0xffcc00);
    this._bossBarFg.fillRoundedRect(x + 1, y + 1, Math.max(0, (bw - 2) * pct), 12, 2);
    // Phase markers
    this._bossBarBg.lineStyle(1, 0xffffff, .25);
    this._bossBarBg.lineBetween(x + bw * .33, y, x + bw * .33, y + 14);
    this._bossBarBg.lineBetween(x + bw * .66, y, x + bw * .66, y + 14);
  }

  hideBossBar() {
    this._bossBarVisible = false;
    this._bossBarBg.clear();
    this._bossBarFg.clear();
    this._bossName.setText('');
  }

  // ── MINIMAP ───────────────────────────────────────────────────
  _buildMinimap() {
    const W = this._W, H = this._H;
    const SIZE = 130;
    const x = W - SIZE - 10, y = H - SIZE - 10;
    this._mmX = x; this._mmY = y; this._mmSize = SIZE;

    this._mmBg = this.add.graphics().setDepth(50);
    this._mmBg.fillStyle(0x000000, .75); this._mmBg.fillRect(x, y, SIZE, SIZE);
    this._mmBg.lineStyle(1, 0x224488, .7); this._mmBg.strokeRect(x, y, SIZE, SIZE);

    this._mmGfx     = this.add.graphics().setDepth(51);
    this._mmPlayer  = this.add.graphics().setDepth(53);
    this._mmEnemies = this.add.graphics().setDepth(52);

    this.add.text(x + 4, y + 2, 'MAP', { fontFamily:'Courier New', fontSize:8, color:'#224488' }).setDepth(54);
  }

  updateMinimap(mapData, revealed, playerTX, playerTY) {
    if (!mapData || !revealed) return;
    const W = mapData.w, H = mapData.h;
    const cellW = this._mmSize / W, cellH = this._mmSize / H;
    const ox = this._mmX, oy = this._mmY;

    this._mmGfx.clear();
    this._mmPlayer.clear();
    this._mmEnemies.clear();

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!revealed[`${x},${y}`]) continue;
        const px = ox + x * cellW, py = oy + y * cellH;
        const isWall = mapData.layers.walls[y]?.[x] === GPE.MapGen.T.WALL;
        this._mmGfx.fillStyle(isWall ? 0x445566 : 0x223322, .9);
        this._mmGfx.fillRect(px, py, Math.max(1, cellW), Math.max(1, cellH));
      }
    }

    // Player dot
    const ppx = ox + playerTX * cellW + cellW/2;
    const ppy = oy + playerTY * cellH + cellH/2;
    this._mmPlayer.fillStyle(0x4488ff, 1);
    this._mmPlayer.fillCircle(ppx, ppy, 3);

    // Enemies
    const gs = this.scene.get('GameScene');
    if (gs && gs._enemies) {
      const TS = GPE.TILE * GPE.SCALE;
      for (const e of gs._enemies) {
        if (!e.alive || !e.sprite) continue;
        const ex = ox + (e.sprite.x / TS) * cellW;
        const ey = oy + (e.sprite.y / TS) * cellH;
        this._mmEnemies.fillStyle(0xff3333, .8);
        this._mmEnemies.fillRect(ex - 1, ey - 1, 2, 2);
      }
    }
  }

  // ── INTERACT HINT ─────────────────────────────────────────────
  _buildInteractHint() {
    const W = this._W, H = this._H;
    this._interactHint = this.add.text(W/2, H - 50, '', {
      fontFamily:'Courier New', fontSize:11, color:'#88aacc',
      backgroundColor:'rgba(0,4,18,.7)', padding:{ x:8, y:4 }
    }).setOrigin(.5).setDepth(55);

    this.time.addEvent({ delay:200, loop:true, callback:() => {
      const gs = this.scene.get('GameScene');
      if (!gs || GPE.G.paused) { this._interactHint.setText(''); return; }
      if      (gs._nearbyNPC)                        this._interactHint.setText('[E] Talk');
      else if (gs._nearbyInteract?.type==='chest')   this._interactHint.setText('[E] Open Chest');
      else if (gs._nearbyInteract?.type==='waypoint')this._interactHint.setText('[E] Fast Travel');
      else                                            this._interactHint.setText('');
    }});
  }

  // ── SHOP OVERLAY ─────────────────────────────────────────────
  openShop(biome) {
    if (this._shopOpen) return;
    this._shopOpen = true;
    GPE.G.paused = true;
    GPE.audio.sfx.menuSel();

    const shopDef = GPE.Data.SHOPS[biome + '_shop'] || GPE.Data.SHOPS['verdant_shop'];
    const W = this._W, H = this._H;

    const overlay = this.add.graphics().setDepth(200);
    overlay.fillStyle(0x000000, .85); overlay.fillRect(0, 0, W, H);

    const pw = Math.min(700, W - 40), ph = Math.min(500, H - 40);
    const px = W/2 - pw/2, py = H/2 - ph/2;

    const panel = this.add.graphics().setDepth(201);
    panel.fillStyle(0x000814, .98); panel.fillRoundedRect(px, py, pw, ph, 6);
    panel.lineStyle(2, 0x2244aa, .9); panel.strokeRoundedRect(px, py, pw, ph, 6);

    const title = this.add.text(W/2, py + 18, '🛒 MERCHANT GUILD', {
      fontFamily:'Courier New', fontSize:16, color:'#4488ff', fontStyle:'bold', letterSpacing:3
    }).setOrigin(.5).setDepth(202);

    const goldInfo = this.add.text(px + pw - 12, py + 18, `Your Gold: ${GPE.G.player.gold}g`, {
      fontFamily:'Courier New', fontSize:12, color:'#ffcc44'
    }).setOrigin(1, .5).setDepth(202);

    // Build shop items from defs
    const allItems = [];
    const addItems = (ids, type) => {
      for (const id of (ids || [])) {
        const base = GPE.Data.ALL_BASES.find(b => b.id === id);
        if (base) {
          const item = GPE.ItemFactory.createFromBase(id, 'COMMON');
          allItems.push({ ...item, _shopType:'gear' });
        }
        const cons = GPE.Data.CONSUMABLES[id];
        if (cons) allItems.push({ ...cons, _shopType:'consumable', buyPrice:cons.sellPrice * 2 });
        // Echoes
        const allEchoes = Object.values(GPE.Data.ECHOES).flat();
        const echo = allEchoes.find(e => e.id === id);
        if (echo) allItems.push({ ...echo, _shopType:'echo', buyPrice: echo.tier * 120 + 60 });
      }
    };
    addItems(shopDef.weapons);
    addItems(shopDef.armor);
    addItems(shopDef.helmets);
    addItems(shopDef.boots);
    addItems(shopDef.consumables);
    addItems(shopDef.echoes);

    const cols  = 5;
    const cellW = Math.floor((pw - 24) / cols);
    const cellH = 56;
    const listH = Math.ceil(allItems.length / cols) * cellH;
    const startX = px + 12, startY = py + 50;

    const shopObjs = [];
    allItems.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const ix = startX + col * cellW;
      const iy = startY + row * cellH;

      const bg = this.add.graphics().setDepth(202);
      bg.fillStyle(0x111a2a, .9); bg.fillRoundedRect(ix, iy, cellW - 4, cellH - 4, 3);
      bg.lineStyle(1, item.rarity?.col || 0x223344, .5);
      bg.strokeRoundedRect(ix, iy, cellW - 4, cellH - 4, 3);

      const icon = this.add.text(ix + 10, iy + 8, item.icon || '?', { fontFamily:'Courier New', fontSize:16 }).setDepth(203);
      const name = this.add.text(ix + 30, iy + 8, (item.name || '?').slice(0, 14), {
        fontFamily:'Courier New', fontSize:9, color: item.rarity?.txt || '#aaaaaa'
      }).setDepth(203);
      const price = this.add.text(ix + 10, iy + cellH - 16, `${item.buyPrice || 0}g`, {
        fontFamily:'Courier New', fontSize:10, color:'#ffcc44'
      }).setDepth(203);

      // Hover
      const zone = this.add.zone(ix, iy, cellW - 4, cellH - 4).setOrigin(0).setInteractive({ useHandCursor:true }).setDepth(204);
      zone.on('pointerover', () => {
        bg.clear();
        bg.fillStyle(0x1a2a4a, .95); bg.fillRoundedRect(ix, iy, cellW - 4, cellH - 4, 3);
        bg.lineStyle(1, item.rarity?.col || 0x4488ff); bg.strokeRoundedRect(ix, iy, cellW - 4, cellH - 4, 3);
        this._showShopTooltip(item, ix + cellW, iy);
      });
      zone.on('pointerout', () => {
        bg.clear();
        bg.fillStyle(0x111a2a, .9); bg.fillRoundedRect(ix, iy, cellW - 4, cellH - 4, 3);
        bg.lineStyle(1, item.rarity?.col || 0x223344, .5); bg.strokeRoundedRect(ix, iy, cellW - 4, cellH - 4, 3);
        this._hideTooltip();
      });
      zone.on('pointerdown', () => {
        const pl = GPE.G.player;
        const cost = item.buyPrice || 0;
        if (pl.gold < cost) { GPE.notify('Not enough gold!', 'warn'); GPE.audio.sfx.error(); return; }
        pl.gold -= cost;
        goldInfo.setText(`Your Gold: ${pl.gold}g`);
        GPE.audio.sfx.pickup();
        if (item._shopType === 'echo') {
          const slot = pl.echoInv.findIndex(s => !s);
          if (slot < 0) { GPE.notify('Echo inventory full!', 'warn'); pl.gold += cost; return; }
          pl.echoInv[slot] = { ...item, uid:`echo_shop_${Date.now()}` };
          GPE.notify(`✨ Bought: ${item.name}`, 'item');
        } else {
          const slot = pl.inventory.findIndex(s => !s);
          if (slot < 0) { GPE.notify('Inventory full!', 'warn'); pl.gold += cost; return; }
          pl.inventory[slot] = { ...item, uid:`shop_${Date.now()}` };
          GPE.notify(`🛒 Bought: ${item.name}`, 'item');
        }
        goldInfo.setText(`Your Gold: ${pl.gold}g`);
      });

      shopObjs.push(bg, icon, name, price, zone);
    });

    // Close button
    const closeBtn = this.add.text(px + pw - 12, py + ph - 12, '[ CLOSE ]', {
      fontFamily:'Courier New', fontSize:12, color:'#4488ff'
    }).setOrigin(1).setInteractive({ useHandCursor:true }).setDepth(205);
    closeBtn.on('pointerdown', () => closeShop());
    closeBtn.on('pointerover', () => closeBtn.setColor('#88ccff'));
    closeBtn.on('pointerout',  () => closeBtn.setColor('#4488ff'));

    const onEsc = (e) => { if (e.code === 'Escape' || e.code === 'KeyI') closeShop(); };
    document.addEventListener('keydown', onEsc);

    const allObjs = [overlay, panel, title, goldInfo, ...shopObjs, closeBtn];

    const closeShop = () => {
      document.removeEventListener('keydown', onEsc);
      allObjs.forEach(o => o.destroy());
      this._hideTooltip();
      this._shopOpen = false;
      GPE.G.paused = false;
    };
  }

  _showShopTooltip(item, x, y) {
    this._hideTooltip();
    const W = this._W, H = this._H;
    const tw = 200, th = 160;
    const tx = Math.min(x, W - tw - 4), ty = Math.min(y, H - th - 4);

    const bg = this.add.graphics().setDepth(300);
    bg.fillStyle(0x000814, .97); bg.fillRoundedRect(tx, ty, tw, th, 4);
    bg.lineStyle(1, item.rarity?.col || 0x2244aa); bg.strokeRoundedRect(tx, ty, tw, th, 4);

    const lines = [
      { t:`${item.icon || '?'} ${item.name}`, col: item.rarity?.txt || '#aaaaaa', sz:12 },
      { t: item.rarity?.name || 'Common', col: item.rarity?.txt || '#888', sz:10 },
      { t:'', col:'#000', sz:8 },
      { t: item.desc || '', col:'#889aaa', sz:9 },
    ];
    if (item.stats) {
      lines.push({ t:'Stats:', col:'#aaccdd', sz:10 });
      for (const [k, v] of Object.entries(item.stats)) {
        lines.push({ t:`  ${k}: +${v}`, col:'#88cc88', sz:9 });
      }
    }
    if (item.perks) {
      for (const p of item.perks) {
        lines.push({ t:`★ ${p.name}`, col:'#ccaa44', sz:9 });
      }
    }
    lines.push({ t:`Price: ${item.buyPrice || 0}g`, col:'#ffcc44', sz:10 });

    this._tooltipObjs = [bg];
    let lineY = ty + 10;
    for (const l of lines) {
      if (!l.t) { lineY += 4; continue; }
      const txt = this.add.text(tx + 8, lineY, l.t, {
        fontFamily:'Courier New', fontSize:l.sz, color:l.col, wordWrap:{ width:tw - 16 }
      }).setDepth(301);
      this._tooltipObjs.push(txt);
      lineY += l.sz + 3;
    }
  }

  _hideTooltip() {
    if (this._tooltipObjs) {
      this._tooltipObjs.forEach(o => o.destroy());
      this._tooltipObjs = null;
    }
  }
}
