/* ═══════════════════════════════════════════════════════
   MainMenuScene.js — Title Screen & Save Slot Selection
   ═══════════════════════════════════════════════════════ */
'use strict';

class MainMenuScene extends Phaser.Scene {
  constructor() { super({ key:'MainMenuScene' }); }

  create() {
    GPE.audio.resume();
    GPE.audio.playMusic('menu');

    const W = this.scale.width, H = this.scale.height;
    this._W = W; this._H = H;
    this._page = 'main'; // 'main','load','settings','achievements','credits'

    this._buildBackground();
    this._buildTitle();
    this._buildMenu();
    this._setupKeyboard();

    // Camera fade in
    this.cameras.main.setBackgroundColor('#000000');
    this.cameras.main.fadeIn(600);

    // Floating particles (stars)
    this._spawnStars();
  }

  _buildBackground() {
    const W=this._W, H=this._H;
    // Gradient BG via graphics
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x000814,0x000814,0x001233,0x001233,1);
    bg.fillRect(0,0,W,H);

    // Decorative lines
    const deco = this.add.graphics();
    deco.lineStyle(1,0x224488,.25);
    for (let x=0;x<W;x+=40) deco.lineBetween(x,0,x,H);
    for (let y=0;y<H;y+=40) deco.lineBetween(0,y,W,y);

    // Echo symbol center
    const sym = this.add.graphics();
    sym.lineStyle(1,0x224488,.12);
    sym.strokeCircle(W/2,H/2,Math.min(W,H)*.35);
    sym.strokeCircle(W/2,H/2,Math.min(W,H)*.25);
    sym.lineStyle(1,0x224488,.06);
    sym.strokeCircle(W/2,H/2,Math.min(W,H)*.45);
  }

  _buildTitle() {
    const W=this._W, H=this._H;

    // Game title
    this.add.text(W/2, H*.18, 'GEAR PERKS', {
      fontFamily:'Courier New', fontSize:Math.min(56,W*.07),
      fontStyle:'bold', color:'#4488ff',
      stroke:'#001133', strokeThickness:6,
      shadow:{ offsetX:0,offsetY:0,color:'#4488ff',blur:24,fill:true }
    }).setOrigin(.5);

    this.add.text(W/2, H*.18+Math.min(56,W*.07)+12, 'ECHOES BEYOND', {
      fontFamily:'Courier New', fontSize:Math.min(22,W*.03),
      fontStyle:'bold', color:'#88ccff',
      letterSpacing:8,
    }).setOrigin(.5);

    // Tagline
    this.add.text(W/2, H*.35, '"The world falls silent. You carry its last echo."', {
      fontFamily:'Courier New', fontSize:Math.min(13,W*.018),
      color:'#445566', fontStyle:'italic'
    }).setOrigin(.5);

    // Version
    this.add.text(8,H-18, `v${GPE.VERSION}`,{fontFamily:'Courier New',fontSize:11,color:'#223344'});
    this.add.text(W-8,H-18,'© 2024 Echo Games',{fontFamily:'Courier New',fontSize:11,color:'#223344'}).setOrigin(1,0);
  }

  _buildMenu() {
    this._clearMenuGroup();
    const W=this._W, H=this._H;
    const hasSave = GPE.save.hasAnySave();
    const items = [
      { label:'▶  NEW GAME',     action:()=>this._newGame() },
      { label:'⏩  CONTINUE',    action:()=>this._continueGame(), disabled:!hasSave },
      { label:'📁  LOAD GAME',   action:()=>this._showLoadScreen() },
      { label:'⚙  SETTINGS',    action:()=>this._showSettings() },
      { label:'🏆  ACHIEVEMENTS',action:()=>this._showAchievements() },
      { label:'ℹ  CREDITS',     action:()=>this._showCredits() },
    ];

    this._menuGroup = [];
    const startY = H*.44;
    const spacing = Math.min(46, H*.075);
    items.forEach((item,i) => {
      const y = startY + i*spacing;
      const btn = this._makeButton(W/2, y, item.label, item.action, item.disabled);
      this._menuGroup.push({ btn, ...item });
    });
    this._selectedIdx = 0;
    this._highlightMenu(0);
  }

  _clearMenuGroup() {
    if (this._pageGroup) this._pageGroup.forEach(o=>o.destroy());
    this._pageGroup = [];
  }

  _makeButton(x,y,label,cb,disabled=false) {
    const W = this._W;
    const col   = disabled ? '#334455' : '#aaccdd';
    const hCol  = '#ffffff';
    const bw    = Math.min(320,W*.5);

    const bg  = this.add.graphics();
    const txt = this.add.text(x, y, label, {
      fontFamily:'Courier New', fontSize:Math.min(17,W*.025),
      color: disabled ? '#334455' : '#8899aa',
      letterSpacing:2,
    }).setOrigin(.5);

    const obj = { bg, txt, x, y, label, cb, disabled,
      setHighlight(on) {
        txt.setColor(disabled ? '#334455' : on ? '#ffffff' : '#8899aa');
        bg.clear();
        if (on && !disabled) {
          bg.fillStyle(0x224488,.3); bg.fillRoundedRect(x-bw/2,y-16,bw,32,4);
          bg.lineStyle(1,0x4488ff,.7); bg.strokeRoundedRect(x-bw/2,y-16,bw,32,4);
        }
      }
    };
    if (!disabled) {
      txt.setInteractive({ useHandCursor:true });
      txt.on('pointerover', ()=>{ this._selectedIdx=this._menuGroup.indexOf(obj); this._highlightMenu(this._selectedIdx); });
      txt.on('pointerdown', ()=>{ if (!disabled) { GPE.audio.sfx.menuSel(); cb(); } });
    }
    this._pageGroup = this._pageGroup || [];
    this._pageGroup.push(bg, txt);
    return obj;
  }

  _highlightMenu(idx) {
    if (!this._menuGroup) return;
    this._menuGroup.forEach((m,i) => m.btn.setHighlight(i===idx));
  }

  _setupKeyboard() {
    const nav = (dir) => {
      if (this._page !== 'main' || !this._menuGroup) return;
      this._selectedIdx = (this._selectedIdx + dir + this._menuGroup.length) % this._menuGroup.length;
      this._highlightMenu(this._selectedIdx);
      GPE.audio.sfx.menu();
    };
    const sel = () => {
      if (this._page !== 'main' || !this._menuGroup) return;
      const m = this._menuGroup[this._selectedIdx];
      if (m && m.btn && !m.btn.disabled && m.btn.cb) { GPE.audio.sfx.menuSel(); m.btn.cb(); }
    };

    this.input.keyboard.on('keydown-UP',    ()=>nav(-1));
    this.input.keyboard.on('keydown-DOWN',  ()=>nav(1));
    this.input.keyboard.on('keydown-W',     ()=>nav(-1));
    this.input.keyboard.on('keydown-S',     ()=>nav(1));
    this.input.keyboard.on('keydown-ENTER', ()=>sel());
    this.input.keyboard.on('keydown-SPACE', ()=>sel());
    this.input.keyboard.on('keydown-ESC',   ()=>{ if(this._page!=='main'){this._page='main';this._buildMenu();} });
  }

  _spawnStars() {
    const W=this._W, H=this._H;
    for (let i=0;i<60;i++){
      const x=GPE.rand.int(0,W), y=GPE.rand.int(0,H*.6);
      const a=GPE.rand.float(.1,.7), sz=GPE.rand.float(.5,2);
      const g=this.add.graphics();
      g.fillStyle(0x88ccff,a); g.fillCircle(x,y,sz);
      this.tweens.add({ targets:g, alpha:0, duration:GPE.rand.int(800,2500),
        yoyo:true, repeat:-1, delay:GPE.rand.int(0,2000) });
    }
  }

  // ─── ACTIONS ────────────────────────────────────────────────
  _newGame() {
    GPE.G.player = GPE.defaultPlayer();
    GPE.deriveStats(GPE.G.player);
    // Give starting gear
    const startSword = GPE.ItemFactory.createFromBase('iron_sword','COMMON');
    GPE.G.player.equipment.weapon = startSword;
    const startArmor = GPE.ItemFactory.createFromBase('leather_armor','COMMON');
    GPE.G.player.equipment.armor = startArmor;
    const startPot  = { ...GPE.Data.CONSUMABLES.hp_potion_s, qty:3 };
    GPE.G.player.inventory[0] = startPot;
    GPE.deriveStats(GPE.G.player);
    GPE.G.player.hp      = GPE.G.player.derived.maxHp;
    GPE.G.player.stamina = GPE.G.player.derived.maxStamina;
    this._startGame('verdant_town');
  }

  _continueGame() {
    const info = GPE.save.slotInfo('auto') || GPE.save.slotInfo('1') || GPE.save.slotInfo('2') || GPE.save.slotInfo('3');
    if (!info) { GPE.notify('No save found!','warn'); return; }
    const player = GPE.save.load(info.slot);
    if (!player) { GPE.notify('Could not load save!','warn'); return; }
    GPE.G.player = player;
    GPE.deriveStats(GPE.G.player);
    this._startGame(player.currentMap || 'verdant_town');
  }

  _showLoadScreen() {
    this._page = 'load';
    this._clearMenuGroup();
    const W=this._W, H=this._H;
    const title = this.add.text(W/2,H*.36,'── LOAD GAME ──',{fontFamily:'Courier New',fontSize:18,color:'#4488ff',letterSpacing:4}).setOrigin(.5);
    this._pageGroup.push(title);

    const slots = GPE.save.allSlotInfos();
    slots.forEach(({slot,info},i)=>{
      const y = H*.44+i*60;
      const slotLabel = slot==='auto'?'Autosave':`Slot ${slot}`;
      const infoStr   = info ? `Lv.${info.level}  ${info.dateStr}  ${Math.floor(info.playtime/60)}m` : '— Empty —';
      const label     = `[${slotLabel}]  ${infoStr}`;
      const cb = info ? ()=>{
        const player = GPE.save.load(slot);
        if (!player) { GPE.notify('Load failed!','warn'); return; }
        GPE.G.player = player;
        GPE.deriveStats(GPE.G.player);
        this._startGame(player.currentMap||'verdant_town');
      } : null;
      const btn = this._makeButton(W/2,y,label,cb||'',!info);
      this._pageGroup.push(btn);
    });

    const back = this._makeButton(W/2,H*.86,'◄ BACK',()=>{ this._page='main'; this._buildMenu(); });
    this._pageGroup.push(back);
  }

  _showSettings() {
    this._page = 'settings';
    this._clearMenuGroup();
    const W=this._W, H=this._H;
    const title=this.add.text(W/2,H*.36,'── SETTINGS ──',{fontFamily:'Courier New',fontSize:18,color:'#4488ff',letterSpacing:4}).setOrigin(.5);
    this._pageGroup.push(title);

    const settings = [
      { label:'Music Volume', key:'musicVol', action: (v)=>GPE.audio.setMusicVol(v) },
      { label:'SFX Volume',   key:'sfxVol',   action: (v)=>GPE.audio.setSfxVol(v) },
    ];
    const saved = GPE.save.loadSettings();

    settings.forEach(({label,key,action},i)=>{
      const y=H*.46+i*55;
      const lbl=this.add.text(W/2-80,y,label,{fontFamily:'Courier New',fontSize:14,color:'#8899aa'}).setOrigin(1,.5);
      const val=this.add.text(W/2+80,y,Math.round((saved[key]??0.5)*100)+'%',{fontFamily:'Courier New',fontSize:14,color:'#aaccdd'}).setOrigin(0,.5);
      const dec=this.add.text(W/2+10,y,'◄',{fontFamily:'Courier New',fontSize:18,color:'#4488ff'}).setOrigin(.5).setInteractive({useHandCursor:true});
      const inc=this.add.text(W/2+50,y,'►',{fontFamily:'Courier New',fontSize:18,color:'#4488ff'}).setOrigin(.5).setInteractive({useHandCursor:true});
      let current=saved[key]??0.5;
      dec.on('pointerdown',()=>{ current=Math.max(0,current-.1); val.setText(Math.round(current*100)+'%'); action(current); saved[key]=current; GPE.save.saveSettings(saved); GPE.audio.sfx.menu(); });
      inc.on('pointerdown',()=>{ current=Math.min(1,current+.1); val.setText(Math.round(current*100)+'%'); action(current); saved[key]=current; GPE.save.saveSettings(saved); GPE.audio.sfx.menu(); });
      this._pageGroup.push(lbl,val,dec,inc);
    });

    const back=this._makeButton(W/2,H*.72,'◄ BACK',()=>{ this._page='main'; this._buildMenu(); });
    this._pageGroup.push(back);
  }

  _showAchievements() {
    this._page='achievements';
    this._clearMenuGroup();
    const W=this._W, H=this._H;
    const title=this.add.text(W/2,H*.1,'── ACHIEVEMENTS ──',{fontFamily:'Courier New',fontSize:18,color:'#4488ff',letterSpacing:4}).setOrigin(.5);
    this._pageGroup.push(title);

    const saved=GPE.save.loadAchievements();
    const cols=3, rows=Math.ceil(GPE.Data.ACHIEVEMENTS.length/cols);
    const startX=W*.1, startY=H*.18, dx=(W*.8)/cols, dy=Math.min(48,(H*.75)/rows);

    GPE.Data.ACHIEVEMENTS.forEach((ach,i)=>{
      const col=i%cols, row=Math.floor(i/cols);
      const x=startX+col*dx+dx/2, y=startY+row*dy;
      const unlocked=!!saved[ach.id];
      const col2=unlocked?'#ffcc44':'#334455';
      const t=this.add.text(x,y,`${ach.icon} ${ach.name}`,{fontFamily:'Courier New',fontSize:11,color:col2}).setOrigin(.5);
      if (unlocked) {
        t.setInteractive();
        t.on('pointerover',()=>{ t.setColor('#ffffff'); });
        t.on('pointerout', ()=>{ t.setColor(col2); });
      }
      this._pageGroup.push(t);
    });

    const back=this._makeButton(W/2,H*.92,'◄ BACK',()=>{ this._page='main'; this._buildMenu(); });
    this._pageGroup.push(back);
  }

  _showCredits() {
    this._page='credits';
    this._clearMenuGroup();
    const W=this._W, H=this._H;
    const lines=[
      '── GEAR PERKS: ECHOES BEYOND ──','',
      'Game Design & Development','Echo Games Studio','',
      'Built with Phaser 3 & Web Audio API','',
      'All assets generated procedurally','No external dependencies','',
      '"May your Echoes guide you true."','',
      '⚔ Thank you for playing! ⚔',
    ];
    lines.forEach((l,i)=>{
      const t=this.add.text(W/2,H*.16+i*34,l,{
        fontFamily:'Courier New',
        fontSize: l.startsWith('──') ? 16 : l.startsWith('"') ? 13 : 13,
        color: l.startsWith('──')||l.startsWith('⚔') ? '#4488ff' : l.startsWith('"') ? '#aaaaaa' : '#667788',
        fontStyle: l.startsWith('"') ? 'italic':'normal',
      }).setOrigin(.5);
      this._pageGroup.push(t);
    });
    const back=this._makeButton(W/2,H*.9,'◄ BACK',()=>{ this._page='main'; this._buildMenu(); });
    this._pageGroup.push(back);
  }

  _startGame(mapId) {
    this.cameras.main.fadeOut(500,0,0,0);
    this.time.delayedCall(550,()=>{
      GPE.audio.stopMusic();
      this.scene.start('GameScene',{ mapId });
      this.scene.start('UIScene');
    });
  }
}

// ── ITEM FACTORY (needs to be accessible here) ─────────────────
GPE.ItemFactory = {
  createFromBase(baseId, rarityId) {
    const base   = GPE.Data.ALL_BASES.find(b=>b.id===baseId);
    if (!base) return null;
    const rarity = rarityId ? GPE.RARITY[rarityId] : GPE.rand.weighted(GPE.RARITY_LIST);
    const item = {
      ...JSON.parse(JSON.stringify(base)),
      uid:    `item_${Date.now()}_${GPE.rand.int(0,9999)}`,
      rarity,
      stats:  this._rollStats(base.stats, rarity),
      perks:  this._rollPerks(rarity.perks),
      echoSlots: new Array(rarity.echoSlots).fill(null),
    };
    item.buyPrice  = GPE.Data.getItemPrice(item);
    item.sellPrice = Math.floor(item.buyPrice * .45);
    return item;
  },

  createRandom(slot, biome, rarity) {
    const pool = GPE.Data.ALL_BASES.filter(b=>b.slot===slot && (b.biome===biome||b.biome==='any'));
    if (!pool.length) return null;
    const base = GPE.rand.pick(pool);
    return this.createFromBase(base.id, rarity?.id);
  },

  createRandomForBiome(biome, rarity) {
    const slots=['weapon','armor','helmet','boots','accessory1'];
    return this.createRandom(GPE.rand.pick(slots), biome, rarity);
  },

  _rollStats(baseStats, rarity) {
    const rolled={};
    const mult = { COMMON:1, UNCOMMON:1.3, RARE:1.6, EPIC:2.1, LEGENDARY:3.0 }[rarity.id] || 1;
    for (const [k,v] of Object.entries(baseStats)) {
      const variance = GPE.rand.float(0.85,1.25);
      rolled[k] = typeof v==='number' ? Math.round(v*mult*variance*10)/10 : v;
    }
    return rolled;
  },

  _rollPerks(count) {
    const pool = GPE.rand.shuffle([...GPE.Data.PERKS]);
    return pool.slice(0, Math.max(0,count));
  },

  createEcho(type, tier) {
    const echoes = GPE.Data.ECHOES[type];
    const available = echoes.filter(e=>e.tier<=tier);
    if (!available.length) return null;
    return { ...GPE.rand.pick(available), uid:`echo_${Date.now()}_${GPE.rand.int(0,9999)}` };
  },

  createRandomEcho() {
    const type = GPE.rand.pick(GPE.Data.ECHO_TYPES);
    const tier = GPE.rand.weighted([{weight:5,val:1},{weight:3,val:2},{weight:1,val:3}]).val;
    return this.createEcho(type, tier);
  },

  rollLoot(enemyDef, playerLevel) {
    const drops = [];
    const scaledRarityPool = [
      { id:'COMMON',    weight: Math.max(10,50-(playerLevel*0.5)) },
      { id:'UNCOMMON',  weight: Math.min(30,15+(playerLevel*0.4)) },
      { id:'RARE',      weight: Math.min(15,5+(playerLevel*0.2)) },
      { id:'EPIC',      weight: Math.min(5,playerLevel*0.05) },
      { id:'LEGENDARY', weight: Math.min(1,playerLevel*0.01) },
    ];

    // Gold always
    const goldMult = 1 + (GPE.G.player?.derived?.goldFind || 0);
    const gold = GPE.rand.int(...enemyDef.gold) * goldMult;
    drops.push({ type:'gold', value:Math.round(gold) });

    // Gear drop
    if (Math.random() < enemyDef.dropChance) {
      const rarity = GPE.rand.weighted(scaledRarityPool);
      const item = this.createRandomForBiome(enemyDef.biome, GPE.RARITY[rarity.id]);
      if (item) drops.push({ type:'item', item });
    }

    // Echo drop
    if (Math.random() < enemyDef.echoChance) {
      const echo = this.createRandomEcho();
      if (echo) drops.push({ type:'echo', echo });
    }

    // HP potion from def.drops
    if (enemyDef.drops) {
      for (const dropId of enemyDef.drops) {
        if (Math.random() < .2) {
          const cons = GPE.Data.CONSUMABLES[dropId];
          if (cons) drops.push({ type:'consumable', item:{ ...cons } });
        }
      }
    }

    return drops;
  },
};
