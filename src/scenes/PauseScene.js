/* ═══════════════════════════════════════════════════════
   PauseScene.js — Pause Menu (Inventory, Equipment,
   Echoes, Skills, Quests, Bestiary, Save/Quit)
   ═══════════════════════════════════════════════════════ */
'use strict';

class PauseScene extends Phaser.Scene {
  constructor() { super({ key:'PauseScene' }); }

  init(data) { this._startTab = data?.tab || 'inventory'; }

  create() {
    this._W = this.scale.width;
    this._H = this.scale.height;
    this._currentTab = this._startTab;
    this._tabObjs    = [];
    this._tooltipObjs= [];
    this._selectedEchoSlot = null;

    GPE.audio.sfx.menu();
    GPE.G.paused = true;

    const W = this._W, H = this._H;

    // Dimmed overlay
    this._overlay = this.add.graphics().setDepth(100);
    this._overlay.fillStyle(0x000000, .78);
    this._overlay.fillRect(0, 0, W, H);
    this._overlay.setInteractive(); // block clicks through

    // Main panel
    const PW = Math.min(760, W - 24), PH = Math.min(520, H - 24);
    this._PX = W/2 - PW/2; this._PY = H/2 - PH/2;
    this._PW = PW; this._PH = PH;

    this._panel = this.add.graphics().setDepth(101);
    this._panel.fillStyle(0x000610, .98);
    this._panel.fillRoundedRect(this._PX, this._PY, PW, PH, 6);
    this._panel.lineStyle(2, 0x2244aa, .9);
    this._panel.strokeRoundedRect(this._PX, this._PY, PW, PH, 6);

    this._buildTabs();
    this._openTab(this._currentTab);
    this._setupKeys();
  }

  // ── TAB NAVIGATION ────────────────────────────────────────────
  _buildTabs() {
    const tabs = [
      { id:'inventory', label:'INVENTORY' },
      { id:'equipment', label:'EQUIPMENT' },
      { id:'echoes',    label:'ECHOES'    },
      { id:'skills',    label:'SKILLS'    },
      { id:'quests',    label:'QUESTS'    },
      { id:'bestiary',  label:'BESTIARY'  },
      { id:'save',      label:'SAVE'      },
    ];
    const tabW = this._PW / tabs.length;
    this._tabBtns = tabs.map((tab, i) => {
      const x = this._PX + i * tabW + tabW/2;
      const y = this._PY + 18;
      const btn = this.add.text(x, y, tab.label, {
        fontFamily:'Courier New', fontSize:Math.min(10, this._PW/80),
        color: this._currentTab === tab.id ? '#ffffff' : '#446688',
        letterSpacing:1,
      }).setOrigin(.5).setDepth(102).setInteractive({ useHandCursor:true });
      btn.on('pointerdown', () => { GPE.audio.sfx.menu(); this._openTab(tab.id); });
      btn.on('pointerover', () => btn.setColor('#88bbdd'));
      btn.on('pointerout',  () => btn.setColor(this._currentTab===tab.id?'#ffffff':'#446688'));
      return { btn, id:tab.id };
    });

    // Underline
    this._tabLine = this.add.graphics().setDepth(102);
    this._updateTabLine();
  }

  _updateTabLine() {
    this._tabLine.clear();
    const tabs = ['inventory','equipment','echoes','skills','quests','bestiary','save'];
    const idx  = tabs.indexOf(this._currentTab);
    const tabW = this._PW / tabs.length;
    const x    = this._PX + idx * tabW;
    const y    = this._PY + 30;
    this._tabLine.lineStyle(2, 0x4488ff, .9);
    this._tabLine.lineBetween(x + 4, y, x + tabW - 4, y);
    // Update tab label colours
    this._tabBtns?.forEach(t => t.btn.setColor(t.id === this._currentTab ? '#ffffff' : '#446688'));
  }

  _clearTabObjs() {
    this._tabObjs.forEach(o => o?.destroy?.());
    this._tabObjs = [];
    this._hideTooltip();
  }

  _openTab(id) {
    this._clearTabObjs();
    this._currentTab = id;
    this._updateTabLine();
    const handlers = {
      inventory: () => this._buildInventory(),
      equipment: () => this._buildEquipment(),
      echoes:    () => this._buildEchoes(),
      skills:    () => this._buildSkills(),
      quests:    () => this._buildQuests(),
      bestiary:  () => this._buildBestiary(),
      save:      () => this._buildSave(),
    };
    if (handlers[id]) handlers[id]();
  }

  // ── INVENTORY ────────────────────────────────────────────────
  _buildInventory() {
    const pl = GPE.G.player;
    const cols = 8, rows = 6;
    const cw = 48, ch = 48, gap = 4;
    const startX = this._PX + (this._PW - (cols*(cw+gap)-gap))/2;
    const startY = this._PY + 44;

    this._add(this._label('INVENTORY  (' + pl.inventory.filter(Boolean).length + '/' + GPE.INV_SLOTS + ')', this._PX + 12, this._PY + 40));

    for (let i = 0; i < GPE.INV_SLOTS; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const x = startX + col*(cw+gap), y = startY + 18 + row*(ch+gap);
      const item = pl.inventory[i];

      const bg = this.add.graphics().setDepth(103);
      bg.fillStyle(0x0a1020, .9); bg.fillRoundedRect(x, y, cw, ch, 3);
      bg.lineStyle(1, item ? (item.rarity?.col || 0x334455) : 0x1a2a3a, .7);
      bg.strokeRoundedRect(x, y, cw, ch, 3);
      this._tabObjs.push(bg);

      if (item) {
        const iconKey = 'item_' + (item.slot?.startsWith('accessory') ? 'accessory' : item.slot==='consume' ? 'potion' : item.slot || 'weapon');
        const icon = this.add.image(x + cw/2, y + ch/2, iconKey).setDisplaySize(28,28).setDepth(104);
        if (item.rarity?.col) icon.setTint(item.rarity.col);
        this._tabObjs.push(icon);

        // Qty badge for consumables
        if (item.qty && item.qty > 1) {
          const qty = this.add.text(x + cw - 3, y + ch - 3, `x${item.qty}`, {
            fontFamily:'Courier New', fontSize:8, color:'#ffcc44'
          }).setOrigin(1).setDepth(105);
          this._tabObjs.push(qty);
        }

        const zone = this.add.zone(x, y, cw, ch).setOrigin(0).setInteractive({ useHandCursor:true }).setDepth(106);
        zone.on('pointerover', () => { bg.clear(); bg.fillStyle(0x1a3060,.95); bg.fillRoundedRect(x,y,cw,ch,3); bg.lineStyle(1,0x4488ff); bg.strokeRoundedRect(x,y,cw,ch,3); this._showItemTooltip(item, x + cw + 4, y); });
        zone.on('pointerout',  () => { bg.clear(); bg.fillStyle(0x0a1020,.9); bg.fillRoundedRect(x,y,cw,ch,3); bg.lineStyle(1,item.rarity?.col||0x334455,.7); bg.strokeRoundedRect(x,y,cw,ch,3); this._hideTooltip(); });
        zone.on('pointerdown', () => { GPE.audio.sfx.menuSel(); this._inventoryItemAction(item, i); });
        this._tabObjs.push(zone);
      }
    }
  }

  _inventoryItemAction(item, idx) {
    const pl = GPE.G.player;
    if (item.type === 'consume') {
      // Use consumable
      const gs = this.scene.get('GameScene');
      if (gs?._useConsumable) { gs._useConsumable(item, idx); this._openTab('inventory'); }
      return;
    }
    // Equip gear
    const slot = item.slot;
    if (!slot) return;
    // Swap with current equipped
    const current = pl.equipment[slot];
    pl.equipment[slot] = item;
    pl.inventory[idx] = current; // swap (null if nothing equipped)
    GPE.deriveStats(pl);
    GPE.audio.sfx.menuSel();
    GPE.notify(`Equipped: ${item.name}`, 'item');
    // Update HP/stamina to not exceed new max
    pl.hp      = Math.min(pl.hp,      pl.derived.maxHp);
    pl.stamina = Math.min(pl.stamina,  pl.derived.maxStamina);
    this._openTab('inventory');
  }

  // ── EQUIPMENT ────────────────────────────────────────────────
  _buildEquipment() {
    const pl = GPE.G.player;
    GPE.deriveStats(pl);
    const d = pl.derived;
    const PX = this._PX, PY = this._PY, PW = this._PW, PH = this._PH;

    this._add(this._label('EQUIPMENT', PX + 12, PY + 40));

    const slots = [
      { id:'weapon',    label:'WEAPON',    x:PX+20,       y:PY+60  },
      { id:'armor',     label:'ARMOR',     x:PX+20,       y:PY+120 },
      { id:'helmet',    label:'HELMET',    x:PX+20,       y:PY+180 },
      { id:'boots',     label:'BOOTS',     x:PX+20,       y:PY+240 },
      { id:'accessory1',label:'ACCESSORY', x:PX+20,       y:PY+300 },
      { id:'accessory2',label:'ACCESSORY2',x:PX+20,       y:PY+360 },
    ];

    slots.forEach(({ id, label, x, y }) => {
      const item = pl.equipment[id];
      const bg = this.add.graphics().setDepth(103);
      bg.fillStyle(0x0a1020, .9); bg.fillRoundedRect(x, y, PW*.38, 48, 4);
      bg.lineStyle(1, item ? (item.rarity?.col || 0x334455) : 0x1a2a3a, .6);
      bg.strokeRoundedRect(x, y, PW*.38, 48, 4);
      this._add(bg);

      this._add(this.add.text(x + 8, y + 6, label, { fontFamily:'Courier New', fontSize:9, color:'#446688' }).setDepth(104));

      if (item) {
        this._add(this.add.text(x + 8, y + 20, `${item.icon||'?'} ${item.name}`, {
          fontFamily:'Courier New', fontSize:11, color: item.rarity?.txt || '#aaaaaa'
        }).setDepth(104));
        this._add(this.add.text(x + 8, y + 33, item.perks?.map(p=>p.name).join(' | ').slice(0,40) || '', {
          fontFamily:'Courier New', fontSize:8, color:'#ccaa44'
        }).setDepth(104));

        // Unequip button
        const unBtn = this.add.text(x + PW*.38 - 10, y + 6, 'X', {
          fontFamily:'Courier New', fontSize:11, color:'#aa4444'
        }).setOrigin(1, 0).setInteractive({ useHandCursor:true }).setDepth(105);
        unBtn.on('pointerdown', () => {
          const freeSlot = pl.inventory.findIndex(s => !s);
          if (freeSlot < 0) { GPE.notify('Inventory full!', 'warn'); return; }
          pl.inventory[freeSlot] = item;
          pl.equipment[id] = null;
          GPE.deriveStats(pl);
          GPE.audio.sfx.menu();
          this._openTab('equipment');
        });
        this._add(unBtn);

        // Tooltip zone
        const zone = this.add.zone(x, y, PW*.38, 48).setOrigin(0).setInteractive().setDepth(104);
        zone.on('pointerover', () => this._showItemTooltip(item, x + PW*.38 + 8, y));
        zone.on('pointerout',  () => this._hideTooltip());
        this._add(zone);
      } else {
        this._add(this.add.text(x + 8, y + 24, '— Empty —', { fontFamily:'Courier New', fontSize:10, color:'#334455' }).setDepth(104));
      }
    });

    // Stats panel (right side)
    const sx = PX + PW*.45, sy = PY + 44;
    this._add(this._label('DERIVED STATS', sx, sy));
    const stats = [
      ['Max HP',       d.maxHp],
      ['Max Stamina',  d.maxStamina],
      ['Attack',       d.attack],
      ['Defense',      d.defense],
      ['Speed',        d.speed],
      ['Crit Chance',  (d.critChance*100).toFixed(1)+'%'],
      ['Crit Damage',  (d.critDmg*100).toFixed(0)+'%'],
      ['Fire Power',   d.firePow],
      ['Ice Power',    d.icePow],
      ['Lightning',    d.lightPow],
      ['Void Power',   d.voidPow],
      ['Lifesteal',    (d.lifesteal*100).toFixed(1)+'%'],
      ['Dmg Reduce',   (d.damageReduction*100).toFixed(1)+'%'],
      ['Gold Find',    (d.goldFind*100).toFixed(0)+'%'],
    ];
    stats.forEach(([k, v], i) => {
      const lx = sx, ly = sy + 18 + i * 20;
      this._add(this.add.text(lx, ly, k+':', { fontFamily:'Courier New', fontSize:10, color:'#556677' }).setDepth(103));
      this._add(this.add.text(lx + 130, ly, String(v), { fontFamily:'Courier New', fontSize:10, color:'#88bbdd' }).setDepth(103));
    });

    // Attribute points
    if (pl.attrPts > 0) {
      this._add(this.add.text(sx, sy + 18 + stats.length*20 + 10, `★ ${pl.attrPts} Attribute Points available!`, {
        fontFamily:'Courier New', fontSize:10, color:'#ffcc44'
      }).setDepth(103));
    }

    // Attr allocation
    const attrs = [['str','Strength',sx+PW*.15,sy],['dex','Dexterity',sx+PW*.15,sy+100],['int','Intelligence',sx+PW*.15,sy+200],['vit','Vitality',sx+PW*.15,sy+300]];
    attrs.forEach(([key, name, ax, ay]) => {
      this._add(this.add.text(ax, ay, `${name}: ${pl.attributes[key]}`, { fontFamily:'Courier New', fontSize:11, color:'#7799bb' }).setDepth(103));
      if (pl.attrPts > 0) {
        const btn = this.add.text(ax + 130, ay, '[+]', { fontFamily:'Courier New', fontSize:11, color:'#44ff88' }).setInteractive({ useHandCursor:true }).setDepth(104);
        btn.on('pointerdown', () => {
          pl.attributes[key]++;
          pl.attrPts--;
          GPE.deriveStats(pl);
          GPE.audio.sfx.menuSel();
          this._openTab('equipment');
        });
        this._add(btn);
      }
    });
  }

  // ── ECHOES ────────────────────────────────────────────────────
  _buildEchoes() {
    const pl = GPE.G.player;
    const PX = this._PX, PY = this._PY, PW = this._PW, PH = this._PH;

    this._add(this._label('ECHOES', PX + 12, PY + 40));
    this._add(this.add.text(PX + 12, PY + 54, 'Click inventory echo → equip. Click equipped → unequip.', {
      fontFamily:'Courier New', fontSize:9, color:'#446688'
    }).setDepth(103));

    // Equipped echoes (top row)
    const maxEquipped = 6;
    const ew = 52, eh = 52, gap = 6;
    const eStartX = PX + (PW - (maxEquipped*(ew+gap)-gap))/2;
    const eY = PY + 72;

    this._add(this._label('EQUIPPED', PX + 12, eY - 2, 9));
    for (let i = 0; i < maxEquipped; i++) {
      const ex = eStartX + i*(ew+gap);
      const echo = pl.equippedEchoes[i] || null;
      const bg = this.add.graphics().setDepth(103);
      const typeCol = { warrior:0xffaa44, mage:0x4488ff, shadow:0x888888, guardian:0x44cc88, void:0xaa44ff };
      bg.fillStyle(0x0a1020, .9); bg.fillRoundedRect(ex, eY+12, ew, eh, 4);
      bg.lineStyle(2, echo ? (typeCol[echo.type]||0x4488ff) : 0x1a2a3a, echo?1:.4);
      bg.strokeRoundedRect(ex, eY+12, ew, eh, 4);
      this._add(bg);

      if (echo) {
        this._add(this.add.text(ex + ew/2, eY + 26, '✨', { fontFamily:'Courier New', fontSize:18 }).setOrigin(.5).setDepth(104));
        this._add(this.add.text(ex + ew/2, eY + 46, echo.type.slice(0,3).toUpperCase(), {
          fontFamily:'Courier New', fontSize:8, color: GPE.color.toHex(typeCol[echo.type]||0x4488ff)
        }).setOrigin(.5).setDepth(104));
        this._add(this.add.text(ex + ew/2, eY + 56, `T${echo.tier}`, { fontFamily:'Courier New', fontSize:8, color:'#ccaa44' }).setOrigin(.5).setDepth(104));
        const zone = this.add.zone(ex, eY+12, ew, eh).setOrigin(0).setInteractive({ useHandCursor:true }).setDepth(105);
        zone.on('pointerover', () => this._showEchoTooltip(echo, ex+ew+4, eY));
        zone.on('pointerout',  () => this._hideTooltip());
        zone.on('pointerdown', () => {
          pl.equippedEchoes.splice(i, 1);
          const s = pl.echoInv.findIndex(e => !e);
          if (s >= 0) pl.echoInv[s] = echo;
          GPE.deriveStats(pl);
          GPE.audio.sfx.menu();
          this._openTab('echoes');
        });
        this._add(zone);
      } else {
        this._add(this.add.text(ex+ew/2, eY+38, '＋', { fontFamily:'Courier New', fontSize:20, color:'#1a2a3a' }).setOrigin(.5).setDepth(103));
      }
    }

    // Set bonuses info
    const echoCounts = {};
    pl.equippedEchoes.forEach(e => { if (e) echoCounts[e.type] = (echoCounts[e.type]||0)+1; });
    let setBonusY = eY + eh + 22;
    this._add(this._label('ACTIVE SET BONUSES', PX + 12, setBonusY, 9));
    setBonusY += 14;
    const typeNames = { warrior:'Warrior', mage:'Mage', shadow:'Shadow', guardian:'Guardian', void:'Void' };
    let hasAny = false;
    for (const [type, count] of Object.entries(echoCounts)) {
      const bonusTiers = [2,4,6].filter(t => count >= t);
      for (const tier of bonusTiers) {
        this._add(this.add.text(PX + 16, setBonusY, `★ ${typeNames[type]} ×${tier}: active`, {
          fontFamily:'Courier New', fontSize:9, color:'#ffcc44'
        }).setDepth(103));
        setBonusY += 14;
        hasAny = true;
      }
    }
    if (!hasAny) {
      this._add(this.add.text(PX + 16, setBonusY, 'No active set bonuses. Equip 2+ Echoes of same type.', {
        fontFamily:'Courier New', fontSize:9, color:'#334455'
      }).setDepth(103));
    }

    // Echo inventory
    const invY = eY + eh + 80;
    this._add(this._label('ECHO INVENTORY', PX + 12, invY));
    const icols = 8;
    const iw = 44, ih = 44, igap = 4;
    const iStartX = PX + 12;

    for (let i = 0; i < GPE.ECHO_SLOTS; i++) {
      const ic = i % icols, ir = Math.floor(i / icols);
      const ix = iStartX + ic*(iw+igap), iy = invY + 16 + ir*(ih+igap);
      const echo = pl.echoInv[i];

      const ibg = this.add.graphics().setDepth(103);
      const typeCol = { warrior:0xffaa44, mage:0x4488ff, shadow:0x888888, guardian:0x44cc88, void:0xaa44ff };
      ibg.fillStyle(0x0a1020,.9); ibg.fillRoundedRect(ix,iy,iw,ih,3);
      ibg.lineStyle(1,echo?(typeCol[echo.type]||0x334455):0x1a2a3a,.6);
      ibg.strokeRoundedRect(ix,iy,iw,ih,3);
      this._add(ibg);

      if (echo) {
        this._add(this.add.text(ix+iw/2, iy+12, '✨', { fontFamily:'Courier New', fontSize:14 }).setOrigin(.5).setDepth(104));
        this._add(this.add.text(ix+iw/2, iy+28, echo.type.slice(0,3).toUpperCase(), {
          fontFamily:'Courier New', fontSize:7, color: GPE.color.toHex(typeCol[echo.type]||0x4488ff)
        }).setOrigin(.5).setDepth(104));
        this._add(this.add.text(ix+iw/2, iy+ih-8, `T${echo.tier}`, { fontFamily:'Courier New', fontSize:7, color:'#ccaa44' }).setOrigin(.5).setDepth(104));

        const zone = this.add.zone(ix,iy,iw,ih).setOrigin(0).setInteractive({ useHandCursor:true }).setDepth(105);
        zone.on('pointerover', () => { ibg.clear(); ibg.fillStyle(0x1a3060,.95); ibg.fillRoundedRect(ix,iy,iw,ih,3); ibg.lineStyle(1,0x4488ff); ibg.strokeRoundedRect(ix,iy,iw,ih,3); this._showEchoTooltip(echo, ix+iw+4, iy); });
        zone.on('pointerout',  () => { ibg.clear(); ibg.fillStyle(0x0a1020,.9); ibg.fillRoundedRect(ix,iy,iw,ih,3); ibg.lineStyle(1,typeCol[echo.type]||0x334455,.6); ibg.strokeRoundedRect(ix,iy,iw,ih,3); this._hideTooltip(); });
        zone.on('pointerdown', () => {
          if (pl.equippedEchoes.length >= maxEquipped) { GPE.notify('All echo slots filled!','warn'); return; }
          pl.equippedEchoes.push(echo);
          pl.echoInv[i] = null;
          GPE.deriveStats(pl);
          GPE.audio.sfx.menuSel();
          this._checkEchoAchievements();
          this._openTab('echoes');
        });
        this._add(zone);
      }
    }
  }

  _checkEchoAchievements() {
    const pl = GPE.G.player;
    const gs = this.scene.get('GameScene');
    const counts = {};
    pl.equippedEchoes.forEach(e => { if(e) counts[e.type]=(counts[e.type]||0)+1; });
    const max = Math.max(0, ...Object.values(counts));
    if (max >= 2) gs?._checkAchievement?.('echo_set_2');
    if (max >= 4) gs?._checkAchievement?.('echo_set_4');
    if (max >= 6) gs?._checkAchievement?.('echo_set_6');
  }

  // ── SKILLS ───────────────────────────────────────────────────
  _buildSkills() {
    const pl = GPE.G.player;
    const PX = this._PX, PY = this._PY, PW = this._PW, PH = this._PH;

    this._add(this._label('SKILLS  — Skill Points: ' + pl.skillPts, PX + 12, PY + 40));

    const allSkills = Object.values(GPE.SKILLS);
    const cols = 3;
    const cw = (PW - 32) / cols, ch = 72;

    allSkills.forEach((skill, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = PX + 14 + col * cw, y = PY + 60 + row * ch;
      const unlocked = pl.unlockedSkills.includes(skill.id);
      const equipped  = pl.skills.includes(skill.id);

      const bg = this.add.graphics().setDepth(103);
      bg.fillStyle(unlocked ? 0x0a1825 : 0x080d14, .9);
      bg.fillRoundedRect(x, y, cw - 6, ch - 6, 4);
      bg.lineStyle(1, equipped ? 0x4488ff : unlocked ? (skill.col||0x334455) : 0x1a2a2a, .7);
      bg.strokeRoundedRect(x, y, cw - 6, ch - 6, 4);
      this._add(bg);

      this._add(this.add.text(x + 8, y + 8, skill.icon + ' ' + skill.name, {
        fontFamily:'Courier New', fontSize:11, color: unlocked ? (GPE.color.toHex(skill.col)||'#aaccdd') : '#334455', fontStyle:'bold'
      }).setDepth(104));
      this._add(this.add.text(x + 8, y + 24, skill.desc, {
        fontFamily:'Courier New', fontSize:8, color: unlocked ? '#7799aa' : '#2a3a3a',
        wordWrap:{ width:cw - 20 }
      }).setDepth(104));
      this._add(this.add.text(x + 8, y + ch - 20, `CD: ${(skill.cd/1000).toFixed(1)}s  ST: ${skill.stam}`, {
        fontFamily:'Courier New', fontSize:8, color: unlocked ? '#556677' : '#222'
      }).setDepth(104));

      // Unlock / Equip buttons
      if (!unlocked) {
        if (pl.skillPts > 0) {
          const btn = this.add.text(x + cw - 14, y + 8, '[LEARN]', {
            fontFamily:'Courier New', fontSize:8, color:'#44ff88'
          }).setOrigin(1, 0).setInteractive({ useHandCursor:true }).setDepth(105);
          btn.on('pointerdown', () => {
            pl.unlockedSkills.push(skill.id);
            pl.skillPts--;
            GPE.audio.sfx.menuSel();
            GPE.notify(`Learned: ${skill.name}`, 'item');
            this._openTab('skills');
          });
          this._add(btn);
        }
      } else if (!equipped && pl.skills.length < 5) {
        const btn = this.add.text(x + cw - 14, y + 8, '[EQUIP]', {
          fontFamily:'Courier New', fontSize:8, color:'#4488ff'
        }).setOrigin(1,0).setInteractive({ useHandCursor:true }).setDepth(105);
        btn.on('pointerdown', () => {
          pl.skills.push(skill.id);
          GPE.audio.sfx.menuSel();
          this._openTab('skills');
        });
        this._add(btn);
      } else if (equipped) {
        const btn = this.add.text(x + cw - 14, y + 8, '[UNEQUIP]', {
          fontFamily:'Courier New', fontSize:8, color:'#aa4444'
        }).setOrigin(1,0).setInteractive({ useHandCursor:true }).setDepth(105);
        btn.on('pointerdown', () => {
          pl.skills = pl.skills.filter(s => s !== skill.id);
          GPE.audio.sfx.menu();
          this._openTab('skills');
        });
        this._add(btn);
        // Equipped indicator
        const slot = pl.skills.indexOf(skill.id);
        if (slot >= 0) {
          this._add(this.add.text(x + cw - 14, y + ch - 18, `SLOT [${slot+1}]`, {
            fontFamily:'Courier New', fontSize:8, color:'#4488ff'
          }).setOrigin(1).setDepth(104));
        }
      }
    });
  }

  // ── QUESTS ───────────────────────────────────────────────────
  _buildQuests() {
    const pl = GPE.G.player;
    const PX = this._PX, PY = this._PY, PW = this._PW;

    this._add(this._label('QUEST LOG', PX + 12, PY + 40));

    let y = PY + 58;

    const sections = [
      { label:'ACTIVE QUESTS',    ids: pl.quests.active    },
      { label:'COMPLETED QUESTS', ids: pl.quests.completed },
    ];

    for (const section of sections) {
      this._add(this._label(section.label, PX + 12, y, 10, '#4488ff'));
      y += 18;
      if (!section.ids?.length) {
        this._add(this.add.text(PX + 20, y, '— None —', { fontFamily:'Courier New', fontSize:10, color:'#334455' }).setDepth(103));
        y += 18;
      } else {
        for (const qId of section.ids) {
          const quest = GPE.Data.QUESTS[qId];
          if (!quest) continue;
          const completed = pl.quests.completed.includes(qId);
          const typeCol = quest.type === 'main' ? '#ffcc44' : '#88aacc';

          this._add(this.add.text(PX + 18, y, (completed ? '✅ ' : '▶ ') + quest.name, {
            fontFamily:'Courier New', fontSize:11, color: completed ? '#44aa44' : typeCol, fontStyle:'bold'
          }).setDepth(103));
          y += 16;
          this._add(this.add.text(PX + 26, y, quest.desc, {
            fontFamily:'Courier New', fontSize:9, color:'#556677', wordWrap:{ width:PW - 40 }
          }).setDepth(103));
          y += 14;
          for (const obj of quest.objectives) {
            const prog = obj.progress || 0;
            const done = prog >= obj.count;
            this._add(this.add.text(PX + 30, y, `${done?'✓':'-'} ${obj.label} (${prog}/${obj.count})`, {
              fontFamily:'Courier New', fontSize:9, color: done ? '#44ff44' : '#7799bb'
            }).setDepth(103));
            y += 12;
          }
          this._add(this.add.text(PX + 26, y, `Rewards: ${quest.rewards.xp} XP, ${quest.rewards.gold}g${quest.rewards.item?' + Echo':''} | NPC: ${quest.npcId||'?'}`, {
            fontFamily:'Courier New', fontSize:8, color:'#ccaa44'
          }).setDepth(103));
          y += 18;
        }
      }
      y += 4;
    }
  }

  // ── BESTIARY ─────────────────────────────────────────────────
  _buildBestiary() {
    const pl = GPE.G.player;
    const PX = this._PX, PY = this._PY, PW = this._PW;

    this._add(this._label('BESTIARY', PX + 12, PY + 40));

    const enemies = Object.values(GPE.Data.ENEMIES);
    const bosses  = Object.values(GPE.Data.BOSSES);
    const all     = [...enemies, ...bosses];

    const cols = 4;
    const cw   = (PW - 24) / cols, ch = 60;
    const startY = PY + 58;

    all.forEach((def, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = PX + 12 + col * cw, y = startY + row * ch;
      const kills = pl.bestiary[def.id] || 0;
      const seen  = kills > 0;

      const bg = this.add.graphics().setDepth(103);
      bg.fillStyle(seen ? 0x0a1420 : 0x060c10, .9);
      bg.fillRoundedRect(x, y, cw - 4, ch - 4, 3);
      bg.lineStyle(1, seen ? (def.col||0x334455) : 0x111, .5);
      bg.strokeRoundedRect(x, y, cw - 4, ch - 4, 3);
      this._add(bg);

      this._add(this.add.text(x + 8, y + 8, seen ? def.name : '???', {
        fontFamily:'Courier New', fontSize:9, color: seen ? GPE.color.toHex(def.col||0x888888) : '#1a2a2a', fontStyle:'bold'
      }).setDepth(104));

      if (seen) {
        this._add(this.add.text(x + 8, y + 22, def.biome.toUpperCase(), {
          fontFamily:'Courier New', fontSize:7, color:'#445566'
        }).setDepth(104));
        this._add(this.add.text(x + 8, y + 33, `HP:${def.hp}  ATK:${def.atk}  DEF:${def.def}`, {
          fontFamily:'Courier New', fontSize:7, color:'#556677'
        }).setDepth(104));
        this._add(this.add.text(x + 8, y + 44, `Killed: ${kills}`, {
          fontFamily:'Courier New', fontSize:8, color:'#ff6644'
        }).setDepth(104));
      }
    });
  }

  // ── SAVE ─────────────────────────────────────────────────────
  _buildSave() {
    const pl = GPE.G.player;
    const PX = this._PX, PY = this._PY, PW = this._PW;

    this._add(this._label('SAVE / LOAD', PX + 12, PY + 40));

    const infos = GPE.save.allSlotInfos();
    let y = PY + 70;

    for (const { slot, info } of infos) {
      const label = slot === 'auto' ? 'Autosave' : `Slot ${slot}`;
      const bg = this.add.graphics().setDepth(103);
      bg.fillStyle(0x0a1020, .9); bg.fillRoundedRect(PX+14, y, PW-28, 52, 4);
      bg.lineStyle(1, info ? 0x2244aa : 0x1a2a3a, .6); bg.strokeRoundedRect(PX+14, y, PW-28, 52, 4);
      this._add(bg);

      this._add(this.add.text(PX+24, y+8, `[${label}]`, { fontFamily:'Courier New', fontSize:11, color:'#4488ff', fontStyle:'bold' }).setDepth(104));

      if (info) {
        const playmins = Math.floor(info.playtime/60);
        this._add(this.add.text(PX+120, y+8, `Lv.${info.level}  |  ${playmins}m played  |  ${info.dateStr}`, {
          fontFamily:'Courier New', fontSize:10, color:'#7799aa'
        }).setDepth(104));
        // Load
        const loadBtn = this.add.text(PX+PW-80, y+8, '[LOAD]', { fontFamily:'Courier New', fontSize:10, color:'#44ff88' }).setInteractive({ useHandCursor:true }).setDepth(105);
        loadBtn.on('pointerdown', () => {
          const loaded = GPE.save.load(slot);
          if (loaded) { GPE.G.player = loaded; GPE.deriveStats(loaded); this._closePause(); const gs=this.scene.get('GameScene'); if(gs)gs._changeMap(loaded.currentMap||'verdant_town'); }
        });
        this._add(loadBtn);
        // Delete
        if (slot !== 'auto') {
          const delBtn = this.add.text(PX+PW-28, y+8, '[✕]', { fontFamily:'Courier New', fontSize:10, color:'#aa4444' }).setInteractive({ useHandCursor:true }).setDepth(105);
          delBtn.on('pointerdown', () => { GPE.save.deleteSave(slot); GPE.audio.sfx.menu(); this._openTab('save'); });
          this._add(delBtn);
        }
      } else {
        this._add(this.add.text(PX+120, y+8, '— Empty —', { fontFamily:'Courier New', fontSize:10, color:'#334455' }).setDepth(104));
      }

      // Save to this slot
      if (slot !== 'auto') {
        const saveBtn = this.add.text(PX+PW-140, y+28, `[SAVE HERE]`, { fontFamily:'Courier New', fontSize:10, color:'#4488ff' }).setInteractive({ useHandCursor:true }).setDepth(105);
        saveBtn.on('pointerdown', () => {
          GPE.save.save(slot, pl);
          GPE.audio.sfx.save();
          GPE.notify(`Saved to Slot ${slot}`, 'item');
          this._openTab('save');
        });
        this._add(saveBtn);
      }

      y += 60;
    }

    // Quit to menu
    y += 10;
    const quitBtn = this.add.text(PX + PW/2, y + 20, '⛔ QUIT TO MAIN MENU', {
      fontFamily:'Courier New', fontSize:14, color:'#aa4444', letterSpacing:2
    }).setOrigin(.5).setInteractive({ useHandCursor:true }).setDepth(105);
    quitBtn.on('pointerdown', () => {
      GPE.save.autosave(pl);
      GPE.G.paused = false;
      this.scene.stop('UIScene');
      this.scene.stop('GameScene');
      this.scene.stop('PauseScene');
      this.scene.start('MainMenuScene');
    });
    quitBtn.on('pointerover', () => quitBtn.setColor('#ff6666'));
    quitBtn.on('pointerout',  () => quitBtn.setColor('#aa4444'));
    this._add(quitBtn);
  }

  // ── TOOLTIP HELPERS ───────────────────────────────────────────
  _showItemTooltip(item, x, y) {
    this._hideTooltip();
    const W = this._W, H = this._H;
    const tw = 210, th = 180;
    const tx = Math.min(x, W - tw - 4), ty = Math.min(y, H - th - 4);

    const bg = this.add.graphics().setDepth(200);
    bg.fillStyle(0x000814,.97); bg.fillRoundedRect(tx,ty,tw,th,4);
    bg.lineStyle(1,item.rarity?.col||0x2244aa); bg.strokeRoundedRect(tx,ty,tw,th,4);

    const lines = [
      { t:`${item.icon||'?'} ${item.name}`, col:item.rarity?.txt||'#aaa', sz:12 },
      { t:item.rarity?.name||'Common', col:item.rarity?.txt||'#888', sz:9 },
      { t:'', sz:4 },
      { t:item.desc||'', col:'#7799aa', sz:9 },
    ];
    if (item.stats) { lines.push({t:'Stats:',col:'#aaccdd',sz:9}); for (const [k,v] of Object.entries(item.stats)) lines.push({t:`  ${k}: +${v}`,col:'#88cc88',sz:9}); }
    if (item.perks) { for (const p of item.perks) lines.push({t:`★ ${p.name}: ${p.desc}`,col:'#ccaa44',sz:8,wrap:tw-16}); }
    if (item.echoSlots) lines.push({t:`Echo Slots: ${item.echoSlots.length}`,col:'#aa44ff',sz:9});
    if (item.sellPrice) lines.push({t:`Sell: ${item.sellPrice}g`,col:'#ffcc44',sz:9});

    this._tooltipObjs = [bg];
    let ly = ty + 8;
    for (const l of lines) {
      if (!l.t) { ly += l.sz||4; continue; }
      const txt = this.add.text(tx+8,ly,l.t,{fontFamily:'Courier New',fontSize:l.sz||10,color:l.col||'#aaa',wordWrap:l.wrap?{width:l.wrap}:undefined}).setDepth(201);
      this._tooltipObjs.push(txt);
      ly += (l.sz||10) + 3;
    }
  }

  _showEchoTooltip(echo, x, y) {
    this._hideTooltip();
    const typeCol = { warrior:'#ffaa44', mage:'#4488ff', shadow:'#888888', guardian:'#44cc88', void:'#aa44ff' };
    const W = this._W, H = this._H;
    const tw = 200, th = 140;
    const tx = Math.min(x, W - tw - 4), ty = Math.min(y, H - th - 4);

    const bg = this.add.graphics().setDepth(200);
    bg.fillStyle(0x000814,.97); bg.fillRoundedRect(tx,ty,tw,th,4);
    bg.lineStyle(1,GPE.color.fromHex(typeCol[echo.type]||'#4488ff')); bg.strokeRoundedRect(tx,ty,tw,th,4);

    const lines = [
      { t:`✨ ${echo.name}`, col:typeCol[echo.type]||'#4488ff', sz:12 },
      { t:`Type: ${echo.type.toUpperCase()}  Tier ${echo.tier}`, col:'#aaccdd', sz:9 },
      { t:'', sz:4 },
      { t:echo.desc||'', col:'#7799aa', sz:9 },
      { t:'', sz:4 },
      { t:'Bonuses:', col:'#aaccdd', sz:9 },
    ];
    if (echo.bonus) {
      for (const [k,v] of Object.entries(echo.bonus)) {
        lines.push({ t:`  ${k}: +${typeof v==='number'&&v<1?(v*100).toFixed(1)+'%':v}`, col:'#88cc88', sz:9 });
      }
    }

    this._tooltipObjs = [bg];
    let ly = ty + 8;
    for (const l of lines) {
      if (!l.t) { ly += l.sz||4; continue; }
      const txt = this.add.text(tx+8,ly,l.t,{fontFamily:'Courier New',fontSize:l.sz||10,color:l.col||'#aaa'}).setDepth(201);
      this._tooltipObjs.push(txt);
      ly += (l.sz||10) + 3;
    }
  }

  _hideTooltip() {
    if (this._tooltipObjs) { this._tooltipObjs.forEach(o=>o?.destroy()); this._tooltipObjs=null; }
  }

  // ── CLOSE PAUSE ────────────────────────────────────────────────
  _closePause() {
    GPE.G.paused = false;
    this._hideTooltip();
    this.scene.stop('PauseScene');
    this.scene.resume('GameScene');
    GPE.audio.sfx.menuBack();
  }

  _setupKeys() {
    this.input.keyboard.on('keydown-ESC', () => this._closePause());
    this.input.keyboard.on('keydown-I',   () => this._closePause());
  }

  // ── UTILS ─────────────────────────────────────────────────────
  _label(text, x, y, sz=11, col='#4488ff') {
    return this.add.text(x, y, text, {
      fontFamily:'Courier New', fontSize:sz, color:col, letterSpacing:1, fontStyle:'bold'
    }).setDepth(103);
  }

  _add(obj) {
    if (obj) this._tabObjs.push(obj);
    return obj;
  }
}
