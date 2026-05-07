/* ═══════════════════════════════════════════════════════
   GameScene.js — Core Gameplay Loop
   ═══════════════════════════════════════════════════════ */
'use strict';

class GameScene extends Phaser.Scene {
  constructor() { super({ key:'GameScene' }); }

  init(data) {
    this._mapId = data.mapId || GPE.G.player?.currentMap || 'verdant_town';
  }

  create() {
    GPE.audio.resume();
    GPE.G.currentScene = this;
    GPE.G.paused = false;

    const pl = GPE.G.player;
    if (!pl) { this.scene.start('MainMenuScene'); return; }
    GPE.deriveStats(pl);

    // Core game objects
    this._enemies   = [];
    this._boss      = null;
    this._items     = [];
    this._effects   = [];
    this._npcs      = [];
    this._chests    = [];
    this._waypoints = [];
    this._doors     = [];

    this._attackChain    = 0;
    this._attackChainTimer = 0;
    this._dodgeCd        = 0;
    this._skillCds       = {};
    this._invFrames      = 0;
    this._attackFrames   = 0;
    this._moveTimer      = 0;
    this._footstepTimer  = 0;
    this._hpRegenTimer   = 0;
    this._playtimeTimer  = 0;
    this._consecutiveCrits = 0;
    this._bossPhase      = 0;
    this._bossData       = null;
    this._activeDialogue = false;
    this._nearbyNPC      = null;
    this._nearbyInteract = null;

    // Day/night
    GPE.G.dayTime = .5;
    this._daySpeed = 0.00002;

    // Load & render map
    this._mapData = GPE._mapCache[this._mapId] || GPE.MapGen.generate(this._mapId);
    GPE._mapCache[this._mapId] = this._mapData;
    this._buildMap();

    // Physics groups
    this._wallGroup   = this.physics.add.staticGroup();
    this._enemyGroup  = this.physics.add.group();
    this._itemGroup   = this.physics.add.group();

    this._buildColliders();
    this._spawnObjects();
    this._spawnEnemies();

    // Player sprite
    this._createPlayer();

    // Lighting overlay
    this._lightOverlay = this.add.graphics().setDepth(80);

    // Camera
    this.cameras.main.startFollow(this._player, true, .1, .1);
    this.cameras.main.setBackgroundColor(0x000000);
    this.cameras.main.fadeIn(400);
    const B = this._mapData;
    this.cameras.main.setBounds(0,0, B.w*GPE.TILE*GPE.SCALE, B.h*GPE.TILE*GPE.SCALE);

    // Input
    this._cursors  = this.input.keyboard.createCursorKeys();
    this._keys     = this.input.keyboard.addKeys({
      w:Phaser.Input.Keyboard.KeyCodes.W, a:Phaser.Input.Keyboard.KeyCodes.A,
      s:Phaser.Input.Keyboard.KeyCodes.S, d:Phaser.Input.Keyboard.KeyCodes.D,
      j:Phaser.Input.Keyboard.KeyCodes.J, k:Phaser.Input.Keyboard.KeyCodes.K,
      i:Phaser.Input.Keyboard.KeyCodes.I, m:Phaser.Input.Keyboard.KeyCodes.M,
      e:Phaser.Input.Keyboard.KeyCodes.E,
      one:Phaser.Input.Keyboard.KeyCodes.ONE,
      two:Phaser.Input.Keyboard.KeyCodes.TWO,
      three:Phaser.Input.Keyboard.KeyCodes.THREE,
      four:Phaser.Input.Keyboard.KeyCodes.FOUR,
      five:Phaser.Input.Keyboard.KeyCodes.FIVE,
      space:Phaser.Input.Keyboard.KeyCodes.SPACE,
    });
    this.input.keyboard.on('keydown-ESC',  ()=>this._openPause());
    this.input.keyboard.on('keydown-I',    ()=>this._openInventory());
    this.input.keyboard.on('keydown-J',    ()=>this._doAttack());
    this.input.keyboard.on('keydown-K',    ()=>this._doHeavyAttack());
    this.input.keyboard.on('keydown-SPACE',()=>this._doDodge());
    this.input.keyboard.on('keydown-E',    ()=>this._interact());
    this.input.keyboard.on('keydown-ONE',  ()=>this._useSkill(0));
    this.input.keyboard.on('keydown-TWO',  ()=>this._useSkill(1));
    this.input.keyboard.on('keydown-THREE',()=>this._useSkill(2));
    this.input.keyboard.on('keydown-FOUR', ()=>this._useSkill(3));
    this.input.keyboard.on('keydown-FIVE', ()=>this._useUseItem());

    // Mobile input
    this._setupMobileInput();

    // Music
    const biome = this._mapData.biome;
    GPE.audio.playMusic(GPE.BIOME[biome]?.musicKey || 'forest');

    // Bus listeners
    GPE.bus.on('enemy_killed', this._onEnemyKilled.bind(this));
    GPE.bus.on('boss_killed',  this._onBossKilled.bind(this));
    GPE.bus.on('quest_check',  this._checkQuests.bind(this));

    // Restore player HP/stamina from save
    pl.hp      = Math.min(pl.hp      || pl.derived.maxHp,      pl.derived.maxHp);
    pl.stamina = Math.min(pl.stamina || pl.derived.maxStamina,  pl.derived.maxStamina);

    // Notify biome change
    GPE.notify(`Entering ${GPE.BIOME[biome]?.name || biome}`);

    // Update UI scene reference
    const ui = this.scene.get('UIScene');
    if (ui && ui.refresh) ui.refresh();

    // Waypoint unlock
    if (!pl.waypointsUnlocked.includes(this._mapId) && this._mapData.isTown) {
      pl.waypointsUnlocked.push(this._mapId);
      GPE.audio.sfx.waypoint();
      GPE.notify('🗺 Waypoint unlocked!','quest');
    }
  }

  // ── MAP BUILDING ──────────────────────────────────────────────
  _buildMap() {
    const md   = this._mapData;
    const TS   = GPE.TILE * GPE.SCALE;
    const biome= md.biome;
    const gKey = biome+'_ground';
    const wKey = biome+'_wall';

    this._tileLayer  = this.add.group();
    this._wallRects  = [];   // for physics

    for (let y=0;y<md.h;y++) for (let x=0;x<md.w;x++) {
      const floor = md.layers.floor[y][x];
      const wall  = md.layers.walls[y][x];
      const px=x*TS, py=y*TS;

      if (floor === GPE.MapGen.T.WATER) {
        const t=this.add.image(px+TS/2,py+TS/2,'water').setDisplaySize(TS,TS).setDepth(0);
        this._tileLayer.add(t);
      } else if (floor === GPE.MapGen.T.FLOOR) {
        const t=this.add.image(px+TS/2,py+TS/2,gKey).setDisplaySize(TS,TS).setDepth(0);
        this._tileLayer.add(t);
      }

      if (wall === GPE.MapGen.T.WALL) {
        const t=this.add.image(px+TS/2,py+TS/2,wKey).setDisplaySize(TS,TS).setDepth(1);
        this._tileLayer.add(t);
        this._wallRects.push({ x:px, y:py, w:TS, h:TS });
      }
    }
  }

  _buildColliders() {
    const TS=GPE.TILE*GPE.SCALE;
    for (const wr of this._wallRects) {
      const rect = this.add.rectangle(wr.x+wr.w/2,wr.y+wr.h/2,wr.w,wr.h);
      this.physics.add.existing(rect,true);
      this._wallGroup.add(rect);
    }
  }

  _spawnObjects() {
    const TS=GPE.TILE*GPE.SCALE;
    const md=this._mapData;

    for (const obj of (md.objects || [])) {
      const px=obj.x*TS+TS/2, py=obj.y*TS+TS/2;

      if (obj.type==='npc') {
        const key='npc_'+obj.npcId;
        const spr=this.add.image(px,py,key).setDepth(5).setDisplaySize(28*GPE.SCALE*.85,36*GPE.SCALE*.85);
        const arrow=this.add.image(px,py-36,'npc_arrow').setDepth(6);
        this.tweens.add({ targets:arrow, y:py-40, duration:700, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
        this._npcs.push({ sprite:spr, arrow, npcId:obj.npcId, x:px, y:py });
      }

      if (obj.type==='waypoint') {
        const spr=this.add.image(px,py-12,'waypoint').setDepth(3);
        this.tweens.add({ targets:spr, alpha:.4, duration:1200, yoyo:true, repeat:-1 });
        this._waypoints.push({ sprite:spr, id:obj.id, x:px, y:py });
      }

      if (obj.type==='chest') {
        const spr=this.add.image(px,py,'chest').setDepth(4).setDisplaySize(32,20);
        this.physics.add.existing(spr,true);
        this._chests.push({ sprite:spr, loot:obj.loot, opened:false, x:px, y:py });
      }

      if (obj.type==='exit') {
        // Invisible trigger area
        const zone=this.add.zone(px,py,TS*2,TS*2).setDepth(0);
        this.physics.add.existing(zone,true);
        this._doors.push({ zone, targetMap:obj.targetMap, targetX:obj.targetX, targetY:obj.targetY, x:px, y:py });
        // Visual indicator
        const marker=this.add.graphics().setDepth(2);
        marker.lineStyle(2,0x4488ff,.6); marker.strokeRect(px-TS,py-TS,TS*2,TS*2);
        const lbl=this.add.text(px,py,'EXIT →',{fontFamily:'Courier New',fontSize:10,color:'#4488ff'}).setOrigin(.5).setDepth(3);
        this.tweens.add({ targets:[marker,lbl], alpha:.2, duration:1000, yoyo:true, repeat:-1 });
      }

      if (obj.type==='boss') {
        this._bossSpawnPoint = { bossId:obj.bossId, x:px, y:py };
      }
    }
  }

  _spawnEnemies() {
    const md=this._mapData;
    const TS=GPE.TILE*GPE.SCALE;
    const pl=GPE.G.player;
    const scale=1+(pl.level*.05);  // enemy scale with player level

    for (const def of (md.enemyDefs || [])) {
      const enemyDef=GPE.Data.ENEMIES[def.defId];
      if (!enemyDef) continue;
      const px=def.x*TS+TS/2, py=def.y*TS+TS/2;
      this._spawnEnemy(enemyDef,px,py,scale);
    }

    // Spawn boss if applicable
    if (this._bossSpawnPoint) {
      const { bossId, x, y } = this._bossSpawnPoint;
      const bossDef = GPE.Data.BOSSES[bossId];
      if (bossDef) this._spawnBoss(bossDef, x, y);
    }
  }

  _spawnEnemy(def,x,y,scale=1) {
    const key='enemy_'+def.id;
    const S=def.size*2;
    const spr=this.physics.add.image(x,y,key).setDepth(6).setDisplaySize(S,S);
    spr.setCollideWorldBounds(false);
    const hp=Math.round(def.hp*(scale));
    const enemy = {
      sprite:spr, def, hp, maxHp:hp,
      atk:Math.round(def.atk*scale), def:def.def,
      spd:def.spd, elem:def.elem,
      ai:def.ai, patrol:def.ai==='patrol',
      alertRange: 160, chaseRange: 280,
      patrolTarget:{x,y}, chaseTarget:null,
      shootCd:0, shootRate:2200,
      alive:true, hitFlash:0,
      stunTimer:0, slowTimer:0,
      uid:`enemy_${Date.now()}_${GPE.rand.int(0,999)}`,
    };
    // Health bar above
    const barBg=this.add.graphics().setDepth(7);
    const barFg=this.add.graphics().setDepth(7);
    enemy.barBg=barBg; enemy.barFg=barFg;
    // Collision with walls
    this.physics.add.collider(spr,this._wallGroup);
    this._enemies.push(enemy);
    return enemy;
  }

  _spawnBoss(def,x,y) {
    const key='boss_'+def.id;
    const S=def.size*2;
    const spr=this.physics.add.image(x,y,key).setDepth(8).setDisplaySize(S,S);
    spr.setCollideWorldBounds(true);
    const hp=def.hp;
    this._boss={
      sprite:spr, def, hp, maxHp:hp,
      atk:def.atk, def:def.def, spd:def.spd, elem:def.elem,
      phase:0, phaseTimer:0, abilityCd:0,
      alive:true, hitFlash:0, stunTimer:0,
      uid:'boss_'+def.id,
    };
    this._bossData=def;
    this.physics.add.collider(spr,this._wallGroup);
    GPE.audio.sfx.bossRoar();
    GPE.audio.playMusic('boss');
    GPE.notify(`⚠ ${def.name} appears!`,'warn');
    const ui=this.scene.get('UIScene');
    if (ui?.showBossBar) ui.showBossBar(def.name, hp);
  }

  // ── PLAYER CREATION ───────────────────────────────────────────
  _createPlayer() {
    const md=this._mapData;
    const pl=GPE.G.player;
    const TS=GPE.TILE*GPE.SCALE;
    const sx=pl.pos?.x||md.spawnPoint.x*TS;
    const sy=pl.pos?.y||md.spawnPoint.y*TS;

    this._player=this.physics.add.image(sx,sy,'player_down_0').setDepth(10).setDisplaySize(28*GPE.SCALE*.75,28*GPE.SCALE*.75);
    this._player.setCollideWorldBounds(true);

    // Wall collisions
    this.physics.add.collider(this._player,this._wallGroup);

    // Overlap with items
    this.physics.add.overlap(this._player,this._itemGroup,(pl,item)=>this._pickupItem(item));

    this._facing='down';
    this._walkFrame=0;
    this._walkTimer=0;
    this._shadowAlpha=0;
  }

  // ── MOBILE INPUT ─────────────────────────────────────────────
  _setupMobileInput() {
    this._mobileInput={ up:false,down:false,left:false,right:false };
    const ids={
      'dp-u':'up','dp-d':'down','dp-l':'left','dp-r':'right',
      'mb-atk':'attack','mb-hvy':'heavy','mb-dge':'dodge',
      'mb-sk1':'skill1','mb-sk2':'skill2','mb-sk3':'skill3','mb-itm':'item','mb-inv':'inventory',
    };
    for (const [id,action] of Object.entries(ids)) {
      const el=document.getElementById(id);
      if (!el) continue;
      if (['up','down','left','right'].includes(action)) {
        el.addEventListener('touchstart',()=>{ this._mobileInput[action]=true; el.classList.add('pressed'); },{passive:true});
        el.addEventListener('touchend',  ()=>{ this._mobileInput[action]=false; el.classList.remove('pressed'); },{passive:true});
      } else {
        el.addEventListener('touchstart',(e)=>{
          e.preventDefault();
          el.classList.add('pressed');
          if (action==='attack')    this._doAttack();
          if (action==='heavy')     this._doHeavyAttack();
          if (action==='dodge')     this._doDodge();
          if (action==='skill1')    this._useSkill(0);
          if (action==='skill2')    this._useSkill(1);
          if (action==='skill3')    this._useSkill(2);
          if (action==='item')      this._useUseItem();
          if (action==='inventory') this._openInventory();
        },{passive:false});
        el.addEventListener('touchend',()=>el.classList.remove('pressed'),{passive:true});
      }
    }
  }

  // ── MAIN UPDATE ───────────────────────────────────────────────
  update(time, delta) {
    if (GPE.G.paused || this._activeDialogue) return;

    const pl=GPE.G.player;
    const dt=delta/1000;

    // Timers
    this._attackFrames  = Math.max(0, this._attackFrames - delta);
    this._invFrames     = Math.max(0, this._invFrames - delta);
    this._dodgeCd       = Math.max(0, this._dodgeCd - delta);
    this._attackChainTimer = Math.max(0, this._attackChainTimer - delta);
    if (this._attackChainTimer === 0) this._attackChain = 0;

    // Skill cooldowns
    for (const key of Object.keys(this._skillCds)) {
      this._skillCds[key] = Math.max(0, (this._skillCds[key]||0) - delta);
    }

    // Playtime
    this._playtimeTimer += delta;
    if (this._playtimeTimer > 5000) { pl.playtime = (pl.playtime||0)+5; this._playtimeTimer=0; }

    // Day/night cycle
    GPE.G.dayTime += this._daySpeed * delta;
    if (GPE.G.dayTime > 1) GPE.G.dayTime = 0;

    // HP regen from perk
    this._hpRegenTimer += delta;
    if (this._hpRegenTimer > 3000) {
      this._hpRegenTimer = 0;
      const regen = pl.derived?.hp_regen ? pl.derived.maxHp * .01 : 0;
      if (regen > 0) this._healPlayer(regen);
    }

    // Status effects
    this._updateStatusFX(delta, pl);

    // Player movement
    this._updatePlayerMovement(delta);

    // Enemy AI
    this._updateEnemies(delta);

    // Boss AI
    if (this._boss?.alive) this._updateBoss(delta);

    // Night light
    this._updateLighting();

    // Minimap reveal
    this._revealMinimap();

    // Door detection
    this._checkDoorTriggers();

    // Check for nearby interaction
    this._checkNearbyInteractables();

    // Walk animation frame
    this._walkTimer += delta;
    if (this._walkTimer > 200) { this._walkTimer=0; this._walkFrame^=1; }

    // Footstep sound
    this._footstepTimer += delta;
    const isMoving = this._isPlayerMoving();
    if (isMoving && this._footstepTimer > 350) {
      this._footstepTimer=0;
      GPE.audio.sfx.footstep();
    }

    // Sync player texture
    const frameKey = this._attackFrames > 0 ? 'player_attack' : `player_${this._facing}_${this._walkFrame}`;
    if (this._player.texture.key !== frameKey) this._player.setTexture(frameKey);

    // Update UI
    const ui=this.scene.get('UIScene');
    if (ui?.refreshBars) ui.refreshBars();
  }

  // ── PLAYER MOVEMENT ──────────────────────────────────────────
  _isPlayerMoving() {
    const k=this._keys, c=this._cursors, m=this._mobileInput;
    return k.w.isDown||k.s.isDown||k.a.isDown||k.d.isDown||
           c.up.isDown||c.down.isDown||c.left.isDown||c.right.isDown||
           m.up||m.down||m.left||m.right;
  }

  _updatePlayerMovement(delta) {
    const pl=GPE.G.player;
    if (!pl||!this._player) return;
    const spd=pl.derived.speed;
    const k=this._keys, c=this._cursors, m=this._mobileInput;
    let vx=0, vy=0;

    if (k.w.isDown||c.up.isDown||m.up)    vy=-1;
    if (k.s.isDown||c.down.isDown||m.down) vy=1;
    if (k.a.isDown||c.left.isDown||m.left) vx=-1;
    if (k.d.isDown||c.right.isDown||m.right)vx=1;

    // Normalize diagonal
    if (vx && vy) { vx*=0.707; vy*=0.707; }

    this._player.setVelocity(vx*spd, vy*spd);

    if (vx||vy) {
      if      (Math.abs(vy)>Math.abs(vx)) this._facing = vy>0?'down':'up';
      else if (vx!==0)                    this._facing = vx>0?'right':'left';
    }

    // Update player world position
    pl.pos = { x:this._player.x, y:this._player.y };
    this._player.setDepth(10 + this._player.y/10000);
  }

  // ── COMBAT ACTIONS ───────────────────────────────────────────
  _doAttack() {
    if (this._attackFrames > 0) return;
    const pl=GPE.G.player;

    // Chain tracking
    const chain = Math.min(this._attackChain, GPE.MAX_CHAIN - 1);
    this._attackChain = (this._attackChain >= GPE.MAX_CHAIN) ? 1 : this._attackChain + 1;
    this._attackChainTimer = 1500;

    const mults = [1.0, 1.3, 1.7];
    const mult   = mults[chain];
    const range  = 60 + chain*10;

    this._attackFrames = 280 - chain*30;

    // Sound
    if (chain===0) GPE.audio.sfx.attack();
    else if (chain===1) GPE.audio.sfx.attackChain2();
    else GPE.audio.sfx.attackChain3();

    // Attack swing arc effect
    this._spawnSwingFX(this._facing);

    // Detect enemies in range
    const hit = this._enemiesInRange(range);
    let anyHit = false;
    for (const enemy of hit) {
      if (!enemy.alive) continue;
      this._dealDamageToEnemy(enemy, mult);
      anyHit = true;
    }
    // Boss
    if (this._boss?.alive && this._distToObject(this._boss.sprite)<=range+this._boss.def.size) {
      this._dealDamageToBoss(mult);
      anyHit = true;
    }
    if (!anyHit) GPE.audio.sfx.miss();
  }

  _doHeavyAttack() {
    const pl=GPE.G.player;
    if (pl.stamina < 25) { GPE.notify('Not enough stamina!','warn'); return; }
    if (this._attackFrames > 150) return;
    pl.stamina = Math.max(0, pl.stamina-25);
    this._attackFrames = 450;
    GPE.audio.sfx.heavy();

    // Camera shake
    this.cameras.main.shake(180, .012);

    // Spawn heavy AOE visual
    this._spawnHeavyFX();

    const hit = this._enemiesInRange(90);
    for (const enemy of hit) {
      if (!enemy.alive) continue;
      this._dealDamageToEnemy(enemy, 2.2, true);
    }
    if (this._boss?.alive && this._distToObject(this._boss.sprite)<=90+this._boss.def.size) {
      this._dealDamageToBoss(2.2, true);
    }
  }

  _doDodge() {
    const pl=GPE.G.player;
    const cdTime = Math.max(1200, 1500 - (pl.derived?.dodgeCdBonus||0));
    if (this._dodgeCd > 0 || pl.stamina < 15) {
      if (pl.stamina < 15) GPE.notify('Not enough stamina!','warn');
      return;
    }
    pl.stamina = Math.max(0, pl.stamina-15);
    this._dodgeCd = cdTime;
    this._invFrames = GPE.IFRAME_MS;
    GPE.audio.sfx.dodge();

    // Dodge in facing direction
    const dir = { down:[0,200], up:[0,-200], left:[-200,0], right:[200,0] };
    const [dx,dy] = dir[this._facing] || [0,200];
    this._player.setVelocity(dx*2, dy*2);

    // Dash trail effect
    const trail=this.add.image(this._player.x,this._player.y,'player_'+this._facing+'_0').setDepth(9).setAlpha(.5);
    trail.setDisplaySize(this._player.displayWidth,this._player.displayHeight);
    this.tweens.add({ targets:trail, alpha:0, duration:200, onComplete:()=>trail.destroy() });

    // Reset velocity after short time
    this.time.delayedCall(120,()=>{ this._player.setVelocity(0,0); });
  }

  _useSkill(index) {
    const pl=GPE.G.player;
    const skillId=pl.skills[index];
    if (!skillId) return;
    const skill=GPE.SKILLS[skillId];
    if (!skill) return;
    const cd=this._skillCds[skillId]||0;
    if (cd>0) { GPE.notify(`${skill.name} cooling down (${(cd/1000).toFixed(1)}s)`,'warn'); return; }
    if (pl.stamina<skill.stam) { GPE.notify('Not enough stamina!','warn'); return; }

    pl.stamina=Math.max(0,pl.stamina-skill.stam);
    this._skillCds[skillId]=skill.cd;
    this._executeSkill(skill);

    const ui=this.scene.get('UIScene');
    if (ui?.showSkillCd) ui.showSkillCd(index, skill.cd);
  }

  _executeSkill(skill) {
    const pl=GPE.G.player;
    const derived=pl.derived;
    const echoBuff=1+(derived.echoAmp||0);

    switch(skill.type) {
      case 'melee': {
        GPE.audio.sfx.attack();
        this._spawnSwingFX(this._facing,skill.col);
        const hit=this._enemiesInRange(80);
        for (const e of hit) this._dealDamageToEnemy(e,skill.dmgMult*echoBuff,false,skill.elem);
        if (this._boss?.alive&&this._distToObject(this._boss.sprite)<=80) this._dealDamageToBoss(skill.dmgMult*echoBuff,false,skill.elem);
        break;
      }
      case 'projectile': {
        if (skill.elem==='FIRE') GPE.audio.sfx.fireball();
        else if (skill.elem==='ICE') GPE.audio.sfx.iceBlast();
        else GPE.audio.sfx.thunder();
        this._fireProjectile(skill.dmgMult*echoBuff, skill.elem, skill.col);
        break;
      }
      case 'aoe': {
        if (skill.elem==='VOID') GPE.audio.sfx.voidPulse();
        else GPE.audio.sfx.echoBurst();
        this._spawnAOE(120, skill.dmgMult*echoBuff, skill.col, skill.elem);
        this.cameras.main.shake(200,.015);
        break;
      }
      case 'teleport': {
        GPE.audio.sfx.teleport();
        this._thunderStep(skill.dmgMult*echoBuff);
        break;
      }
      case 'heal': {
        GPE.audio.sfx.heal();
        const amount=Math.round(pl.derived.maxHp*.3*echoBuff);
        this._healPlayer(amount);
        GPE.floatText(`+${amount}`,this._player.x-20,this._player.y-40,'heal');
        this._spawnHealFX();
        break;
      }
      case 'dash': {
        GPE.audio.sfx.dashStrike();
        this._dashStrike(skill.dmgMult*echoBuff);
        break;
      }
      case 'field': {
        GPE.audio.sfx.poisonCloud();
        this._spawnPoisonField(4000, skill.dmgMult*echoBuff);
        break;
      }
    }
  }

  _useUseItem() {
    const pl=GPE.G.player;
    // Find first consumable in inventory
    const idx=pl.inventory.findIndex(item=>item&&item.type==='consume');
    if (idx<0) { GPE.notify('No consumables!','warn'); return; }
    this._useConsumable(pl.inventory[idx],idx);
  }

  // ── SKILLS ────────────────────────────────────────────────────
  _fireProjectile(dmgMult, elem, col) {
    const pl=GPE.G.player;
    const dirMap={ down:[0,1],up:[0,-1],left:[-1,0],right:[1,0] };
    const [dx,dy]=dirMap[this._facing]||[0,1];
    const speed=320;
    const proj=this.physics.add.image(this._player.x,this._player.y,'spark_'+(elem||'fire').toLowerCase());
    proj.setDisplaySize(18,18).setDepth(15).setVelocity(dx*speed,dy*speed);
    proj.setTint(col);

    let destroyed=false;
    const destroy=()=>{ if(!destroyed){destroyed=true;proj.destroy();} };

    this.time.delayedCall(2000,destroy);
    // Particle trail
    const trail=this.add.particles(this._player.x,this._player.y,'spark_'+(elem||'fire').toLowerCase(),{
      lifespan:300, speed:{min:20,max:60}, scale:{start:.7,end:0}, quantity:2,
      follow:proj, followOffset:{x:0,y:0},
    }).setDepth(14);
    this.time.delayedCall(2000,()=>trail.destroy());

    // Check enemy collisions via overlap
    const checkInterval=this.time.addEvent({ delay:60, repeat:30, callback:()=>{
      if (destroyed) { checkInterval.destroy(); return; }
      const enemies=[...this._enemies,this._boss].filter(e=>e&&e.alive);
      for (const e of enemies) {
        if (!e.sprite||!e.alive) continue;
        const dist=Phaser.Math.Distance.Between(proj.x,proj.y,e.sprite.x,e.sprite.y);
        if (dist<(e.def?.size||30)+10) {
          this._dealDamageToEnemy(e,dmgMult,false,elem);
          destroy(); checkInterval.destroy();
          this._spawnHitFX(e.sprite.x,e.sprite.y,col);
          return;
        }
      }
      // Wall collision: simple bounds
      const tx=Math.floor(proj.x/(GPE.TILE*GPE.SCALE)), ty=Math.floor(proj.y/(GPE.TILE*GPE.SCALE));
      if (tx<0||ty<0||tx>=this._mapData.w||ty>=this._mapData.h||this._mapData.layers.walls[ty]?.[tx]) {
        destroy(); checkInterval.destroy();
      }
    }});
  }

  _spawnAOE(radius, dmgMult, col, elem) {
    const x=this._player.x, y=this._player.y;
    const ring=this.add.graphics().setDepth(20);
    ring.lineStyle(3,col,.8); ring.strokeCircle(x,y,radius);
    ring.fillStyle(col,.15); ring.fillCircle(x,y,radius);
    this.tweens.add({ targets:ring, alpha:0, duration:400, onComplete:()=>ring.destroy() });

    for (const e of this._enemies) {
      if (!e.alive) continue;
      if (Phaser.Math.Distance.Between(x,y,e.sprite.x,e.sprite.y)<=radius) {
        this._dealDamageToEnemy(e,dmgMult,false,elem);
      }
    }
    if (this._boss?.alive&&Phaser.Math.Distance.Between(x,y,this._boss.sprite.x,this._boss.sprite.y)<=radius) {
      this._dealDamageToBoss(dmgMult,false,elem);
    }
  }

  _thunderStep(dmgMult) {
    const dist=150;
    const dirMap={ down:[0,dist],up:[0,-dist],left:[-dist,0],right:[dist,0] };
    const [dx,dy]=dirMap[this._facing]||[0,dist];
    const tx=this._player.x+dx, ty=this._player.y+dy;
    // Lightning visual
    const g=this.add.graphics().setDepth(20);
    g.lineStyle(3,0xffff00,.9); g.lineBetween(this._player.x,this._player.y,tx,ty);
    this.tweens.add({ targets:g, alpha:0, duration:300, onComplete:()=>g.destroy() });
    // Teleport
    this._player.setPosition(tx,ty);
    // AOE on arrival
    this._spawnAOE(80,dmgMult,0xffff00,'LIGHTNING');
    GPE.audio.sfx.thunder();
  }

  _dashStrike(dmgMult) {
    const dirMap={ down:[0,1],up:[0,-1],left:[-1,0],right:[1,0] };
    const [dx,dy]=dirMap[this._facing]||[1,0];
    const speed=400;
    this._player.setVelocity(dx*speed*1.5,dy*speed*1.5);
    this._invFrames=300;
    // Check enemies along path
    const checkDash=this.time.addEvent({ delay:40, repeat:8, callback:()=>{
      const hit=this._enemiesInRange(40);
      for (const e of hit) { if (e.alive) this._dealDamageToEnemy(e,dmgMult,false,'PHYSICAL'); }
    }});
    this.time.delayedCall(320,()=>{ this._player.setVelocity(0,0); });
  }

  _spawnPoisonField(duration, dmgMult) {
    const x=this._player.x, y=this._player.y;
    const cloud=this.add.graphics().setDepth(8);
    cloud.fillStyle(0x88ff44,.2); cloud.fillCircle(x,y,70);
    const elapsed=[0];
    const tick=this.time.addEvent({ delay:800, repeat:Math.ceil(duration/800), callback:()=>{
      for (const e of this._enemies) {
        if (!e.alive) continue;
        if (Phaser.Math.Distance.Between(x,y,e.sprite.x,e.sprite.y)<=70) {
          this._dealDamageToEnemy(e,dmgMult*.4,false,'PHYSICAL');
          e.sprite.setTint(0x88ff44);
          this.time.delayedCall(500,()=>{ if(e.sprite)e.sprite.clearTint(); });
        }
      }
    }});
    this.time.delayedCall(duration,()=>{ cloud.destroy(); tick.destroy(); });
  }

  // ── DAMAGE SYSTEM ─────────────────────────────────────────────
  _dealDamageToEnemy(enemy, mult=1, knockback=false, elemOverride=null) {
    if (!enemy.alive || this._attackFrames <= 0 && mult < 2) return;
    const pl=GPE.G.player;
    const d=pl.derived;
    const result=GPE.calcDamage(d.attack,enemy.def,mult,d.critChance,d.critDmg,d.defPenetration||0);
    let { damage, isCrit } = result;

    // Element bonus
    if (elemOverride) {
      const elemPow = { FIRE:d.firePow,ICE:d.icePow,LIGHTNING:d.lightPow,VOID:d.voidPow }[elemOverride]||0;
      damage += elemPow;
    }

    enemy.hp = Math.max(0, enemy.hp - damage);
    enemy.hitFlash = 120;

    // Screen world coords → screen coords for floating text
    const cam=this.cameras.main;
    const sx=enemy.sprite.x-cam.scrollX, sy=enemy.sprite.y-cam.scrollY-30;
    GPE.floatText(isCrit?`⚡${damage}`:`${damage}`, sx,sy, isCrit?'crit':'');

    // Crit tracking
    if (isCrit) {
      this._consecutiveCrits++;
      if (this._consecutiveCrits>=3) this._checkAchievement('crit_chain');
    } else { this._consecutiveCrits=0; }

    // Lifesteal
    if (d.lifesteal>0) this._healPlayer(Math.round(damage*d.lifesteal));

    // Hit sound
    if (isCrit) GPE.audio.sfx.hitCrit(); else GPE.audio.sfx.hitFlesh();

    if (knockback && enemy.sprite) {
      const angle=Phaser.Math.Angle.Between(this._player.x,this._player.y,enemy.sprite.x,enemy.sprite.y);
      enemy.sprite.setVelocity(Math.cos(angle)*250,Math.sin(angle)*250);
      this.time.delayedCall(200,()=>{ if(enemy.sprite&&enemy.sprite.body) enemy.sprite.setVelocity(0,0); });
    }

    // Particle effect
    this._spawnHitFX(enemy.sprite.x, enemy.sprite.y, isCrit?0xffdd00:0xffffff);

    if (enemy.hp<=0) this._killEnemy(enemy);
    else {
      // Update health bar
      this._drawEnemyHealthBar(enemy);
    }
  }

  _dealDamageToBoss(mult=1, knockback=false, elemOverride=null) {
    const boss=this._boss;
    if (!boss||!boss.alive) return;
    const pl=GPE.G.player;
    const d=pl.derived;
    const result=GPE.calcDamage(d.attack,boss.def,mult,d.critChance,d.critDmg,d.defPenetration||0);
    let { damage, isCrit } = result;
    if (elemOverride) {
      const elemPow={FIRE:d.firePow,ICE:d.icePow,LIGHTNING:d.lightPow,VOID:d.voidPow}[elemOverride]||0;
      damage+=elemPow;
    }
    boss.hp=Math.max(0,boss.hp-damage);
    boss.hitFlash=120;

    const cam=this.cameras.main;
    const sx=boss.sprite.x-cam.scrollX, sy=boss.sprite.y-cam.scrollY-40;
    GPE.floatText(isCrit?`⚡${damage}`:`${damage}`,sx,sy,isCrit?'crit':'');
    if (isCrit) GPE.audio.sfx.hitCrit(); else GPE.audio.sfx.hitFlesh();
    if (d.lifesteal>0) this._healPlayer(Math.round(damage*d.lifesteal));

    // Update boss HP bar in UI
    const ui=this.scene.get('UIScene');
    if (ui?.updateBossBar) ui.updateBossBar(boss.hp,boss.maxHp);

    // Phase transition
    const hpPct=boss.hp/boss.maxHp;
    const thresholds=boss.def.phaseThresholds||[.66,.33];
    for (let i=0;i<thresholds.length;i++) {
      if (hpPct<=thresholds[i]&&boss.phase<=i) {
        boss.phase=i+1;
        GPE.notify(`⚠ ${boss.def.name} enters Phase ${boss.phase+1}!`,'warn');
        this.cameras.main.shake(400,.02);
        GPE.audio.sfx.bossRoar();
        boss.sprite.setTint(i===0?0xff8800:0xff0000);
        boss.atk=Math.round(boss.def.atk*(1+boss.phase*.2));
      }
    }

    this._spawnHitFX(boss.sprite.x,boss.sprite.y,isCrit?0xffdd00:0xffffff);
    if (boss.hp<=0) this._killBoss(boss);
  }

  _healPlayer(amount) {
    const pl=GPE.G.player;
    pl.hp=Math.min(pl.derived.maxHp, pl.hp+amount);
  }

  _damagePlayer(amount, elemSource) {
    const pl=GPE.G.player;
    if (this._invFrames>0) return; // i-frames
    const reduced=Math.max(1,amount*(1-(pl.derived?.damageReduction||0)));
    pl.hp=Math.max(0,pl.hp-Math.round(reduced));
    GPE.audio.sfx.hit();
    this._player.setTint(0xff4444);
    this.time.delayedCall(200,()=>{ if(this._player)this._player.clearTint(); });
    this.cameras.main.shake(120,.009);

    const cam=this.cameras.main;
    GPE.floatText(`-${Math.round(reduced)}`,this._player.x-cam.scrollX,this._player.y-cam.scrollY-30,'');

    if (pl.hp<=0) this._playerDeath();
  }

  _playerDeath() {
    const pl=GPE.G.player;
    GPE.audio.sfx.death();
    GPE.audio.stopMusic();
    GPE.notify('You have fallen... Respawning at town.','warn');
    this.cameras.main.shake(400,.02);
    this.time.delayedCall(1500,()=>{
      pl.hp=Math.floor(pl.derived.maxHp*.4);
      pl.stamina=Math.floor(pl.derived.maxStamina*.5);
      pl.gold=Math.max(0,pl.gold-Math.floor(pl.gold*.15)); // gold penalty
      // Respawn at biome town
      const townMap=GPE.MapGen.MAPS[this._mapData.biome][0];
      this.cameras.main.fadeOut(400);
      this.time.delayedCall(450,()=>{ this._changeMap(townMap); });
    });
  }

  // ── ENEMY UPDATE ─────────────────────────────────────────────
  _updateEnemies(delta) {
    for (const e of this._enemies) {
      if (!e.alive||!e.sprite) continue;

      // Hit flash
      if (e.hitFlash>0) {
        e.hitFlash-=delta;
        e.sprite.setTint(e.hitFlash>0?0xffffff:e.def.col);
        if (e.hitFlash<=0) e.sprite.clearTint();
      }

      // Stun
      if (e.stunTimer>0) { e.stunTimer-=delta; e.sprite.setVelocity(0,0); this._drawEnemyHealthBar(e); continue; }

      const dist=Phaser.Math.Distance.Between(this._player.x,this._player.y,e.sprite.x,e.sprite.y);

      // AI
      if (e.ai==='patrol') {
        if (dist<e.alertRange) {
          // Chase
          this.physics.moveToObject(e.sprite,this._player,e.spd);
          if (dist<24+e.def.size) this._enemyAttackPlayer(e);
        } else {
          // Patrol random
          const pdist=Phaser.Math.Distance.Between(e.sprite.x,e.sprite.y,e.patrolTarget.x,e.patrolTarget.y);
          if (pdist<16) {
            e.patrolTarget={ x:e.sprite.x+GPE.rand.int(-120,120), y:e.sprite.y+GPE.rand.int(-120,120) };
          }
          this.physics.moveToObject(e.sprite,e.patrolTarget,e.spd*.5);
        }
      } else if (e.ai==='chase') {
        if (dist<e.chaseRange) {
          this.physics.moveToObject(e.sprite,this._player,e.spd);
          if (dist<20+e.def.size) this._enemyAttackPlayer(e);
        } else {
          e.sprite.setVelocity(0,0);
        }
      } else if (e.ai==='ranged') {
        if (dist<e.alertRange) {
          // Stay at range
          if (dist<80) this.physics.moveToObject(e.sprite,this._player,-e.spd*.6);
          else if (dist>130) this.physics.moveToObject(e.sprite,this._player,e.spd*.6);
          else e.sprite.setVelocity(0,0);
          // Fire projectile
          e.shootCd-=delta;
          if (e.shootCd<=0) {
            e.shootCd=e.shootRate;
            this._enemyFireProjectile(e);
          }
        } else {
          e.sprite.setVelocity(0,0);
        }
      }

      this._drawEnemyHealthBar(e);
    }
  }

  _enemyAttackPlayer(e) {
    if (!e._atkTimer||e._atkTimer<=0) {
      e._atkTimer=1000;
      const damage=e.atk+GPE.rand.int(-3,3);
      this._damagePlayer(damage, e.def.elem||'PHYSICAL');
    }
    if (e._atkTimer) e._atkTimer=Math.max(0,(e._atkTimer||0)-16);
  }

  _enemyFireProjectile(e) {
    const angle=Phaser.Math.Angle.Between(e.sprite.x,e.sprite.y,this._player.x,this._player.y);
    const speed=180;
    const col=GPE.ELEM[e.elem||'PHYSICAL']?.col||0xff4444;
    const proj=this.physics.add.image(e.sprite.x,e.sprite.y,'spark').setDisplaySize(12,12).setDepth(12).setTint(col);
    proj.setVelocity(Math.cos(angle)*speed,Math.sin(angle)*speed);
    let hit=false;
    const checkHit=this.time.addEvent({ delay:50, repeat:30, callback:()=>{
      if (hit||!proj.active) { checkHit.destroy(); return; }
      const d=Phaser.Math.Distance.Between(proj.x,proj.y,this._player.x,this._player.y);
      if (d<18) {
        hit=true; proj.destroy(); checkHit.destroy();
        this._damagePlayer(e.atk*.7, e.elem||'PHYSICAL');
        this._spawnHitFX(this._player.x,this._player.y,col);
      }
    }});
    this.time.delayedCall(1800,()=>{ if(!hit)proj.destroy(); checkHit.destroy(); });
  }

  // ── BOSS AI ───────────────────────────────────────────────────
  _updateBoss(delta) {
    const boss=this._boss;
    if (!boss||!boss.alive) return;

    // Hit flash
    if (boss.hitFlash>0) {
      boss.hitFlash-=delta;
      if (boss.hitFlash<=0) boss.sprite.clearTint();
    }

    // Stun
    if (boss.stunTimer>0) { boss.stunTimer-=delta; boss.sprite.setVelocity(0,0); return; }

    boss.abilityCd-=delta;
    const dist=Phaser.Math.Distance.Between(this._player.x,this._player.y,boss.sprite.x,boss.sprite.y);

    // Move towards player
    this.physics.moveToObject(boss.sprite,this._player,boss.spd);

    // Melee if close
    if (dist<boss.def.size+30) {
      if (!boss._atkTimer||boss._atkTimer<=0) {
        boss._atkTimer=1200;
        this._damagePlayer(boss.atk,'PHYSICAL');
        this.cameras.main.shake(180,.014);
      }
    }
    if (boss._atkTimer>0) boss._atkTimer=Math.max(0,boss._atkTimer-delta);

    // Abilities
    if (boss.abilityCd<=0) {
      boss.abilityCd=2500+GPE.rand.int(-500,500);
      this._doBossAbility(boss);
    }
  }

  _doBossAbility(boss) {
    const abilities = boss.def.phaseAbilities?.[boss.phase] || ['slam'];
    const ability   = GPE.rand.pick(abilities);
    switch(ability) {
      case 'slam': case 'thunder_slam': case 'ice_spike':
        this._spawnAOEFromEnemy(boss.sprite.x,boss.sprite.y,100,boss.atk*.8,boss.def.elem);
        this.cameras.main.shake(300,.018);
        break;
      case 'vine_trap': case 'lava_wave': case 'freeze_nova': case 'storm_surge': case 'chain_lightning':
      case 'reality_tear':
        for (let i=0;i<3;i++) {
          const angle=GPE.rand.float(0,Math.PI*2);
          const speed=200;
          const col=GPE.ELEM[boss.def.elem]?.col||0xff0000;
          const proj=this.physics.add.image(boss.sprite.x,boss.sprite.y,'spark').setDisplaySize(14,14).setDepth(12).setTint(col);
          proj.setVelocity(Math.cos(angle)*speed,Math.sin(angle)*speed);
          let hit=false;
          this.time.addEvent({ delay:60, repeat:25, callback:()=>{
            if (hit||!proj.active) return;
            const d=Phaser.Math.Distance.Between(proj.x,proj.y,this._player.x,this._player.y);
            if (d<20) { hit=true; proj.destroy(); this._damagePlayer(boss.atk*.6,boss.def.elem); }
          }});
          this.time.delayedCall(2000,()=>proj.destroy());
        }
        break;
      case 'poison_nova': case 'eruption': case 'blizzard': case 'void_burst': case 'null_field':
        this._spawnAOEFromEnemy(boss.sprite.x,boss.sprite.y,160,boss.atk,boss.def.elem);
        break;
      case 'berserk': case 'inferno': case 'absolute_zero': case 'maelstrom': case 'annihilation':
        boss.spd*=1.3; boss.atk=Math.round(boss.atk*1.4);
        GPE.notify(`⚠ ${boss.def.name} enrages!`,'warn');
        boss.sprite.setTint(0xff0000);
        this.cameras.main.shake(500,.025);
        break;
    }
  }

  _spawnAOEFromEnemy(x,y,radius,damage,elem) {
    const col=GPE.ELEM[elem]?.col||0xff4444;
    const g=this.add.graphics().setDepth(18);
    g.lineStyle(4,col,.9); g.strokeCircle(x,y,radius);
    g.fillStyle(col,.2); g.fillCircle(x,y,radius);
    this.tweens.add({ targets:g, alpha:0, duration:500, onComplete:()=>g.destroy() });
    const d=Phaser.Math.Distance.Between(x,y,this._player.x,this._player.y);
    if (d<radius) this._damagePlayer(damage,elem);
  }

  // ── KILL / LOOT ───────────────────────────────────────────────
  _killEnemy(enemy) {
    if (!enemy.alive) return;
    enemy.alive=false;
    GPE.audio.sfx.enemyDeath();
    const pl=GPE.G.player;

    // XP
    const xp=enemy.def.xp;
    this._grantXP(xp);

    // Loot
    const drops=GPE.ItemFactory.rollLoot(enemy.def,pl.level);
    this._spawnDrops(drops,enemy.sprite.x,enemy.sprite.y);

    // Bestiary
    pl.bestiary[enemy.def.id]=(pl.bestiary[enemy.def.id]||0)+1;

    // Achievement check
    const totalKills=Object.values(pl.bestiary).reduce((a,b)=>a+b,0);
    if (totalKills===1)   this._checkAchievement('first_blood');
    if (totalKills===100) this._checkAchievement('kill_100');
    if (totalKills===500) this._checkAchievement('kill_500');

    // Particle death burst
    this._spawnDeathFX(enemy.sprite.x,enemy.sprite.y,enemy.def.col);
    enemy.sprite.destroy();
    if (enemy.barBg) enemy.barBg.destroy();
    if (enemy.barFg) enemy.barFg.destroy();
    this._enemies=this._enemies.filter(e=>e!==enemy);

    // Quest progress
    GPE.bus.emit('quest_check','kill',enemy.def.id);
  }

  _killBoss(boss) {
    if (!boss.alive) return;
    boss.alive=false;
    this._boss=null;
    const pl=GPE.G.player;
    GPE.audio.sfx.bossRoar();
    GPE.audio.stopMusic();
    GPE.audio.playMusic(GPE.BIOME[this._mapData.biome]?.musicKey||'forest');

    // Big XP
    this._grantXP(boss.def.xp);

    // Loot (guaranteed good drops)
    const drops=[{ type:'gold', value:GPE.rand.int(...boss.def.gold) }];
    for (const dropId of (boss.def.drops||[])) {
      const echo=GPE.Data.ECHOES[Object.keys(GPE.Data.ECHOES)[0]];
      // Try echo
      const allEchoes=Object.values(GPE.Data.ECHOES).flat();
      const found=allEchoes.find(e=>e.id===dropId);
      if (found) drops.push({ type:'echo', echo:{ ...found, uid:`echo_${Date.now()}` } });
      else {
        const cons=GPE.Data.CONSUMABLES[dropId];
        if (cons) drops.push({ type:'consumable',item:{...cons} });
      }
    }
    this._spawnDrops(drops,boss.sprite.x,boss.sprite.y);

    // Achievement
    const bossAchievements={
      verdant_lord:'boss_1',ashen_lord:'boss_2',frost_lord:'boss_3',nyzul_lord:'boss_4',void_lord:'boss_5'
    };
    if (bossAchievements[boss.def.id]) this._checkAchievement(bossAchievements[boss.def.id]);
    // All bosses
    const allBossAchs=Object.values(bossAchievements);
    if (allBossAchs.every(id=>pl.achievements[id])) this._checkAchievement('all_bosses');

    // Big death FX
    this._spawnDeathFX(boss.sprite.x,boss.sprite.y,boss.def.col);
    this.cameras.main.shake(700,.025);
    boss.sprite.destroy();
    GPE.notify(`✅ ${boss.def.name} defeated!`,'quest');

    const ui=this.scene.get('UIScene');
    if (ui?.hideBossBar) ui.hideBossBar();

    // Quest progress
    GPE.bus.emit('quest_check','kill',boss.def.id);
    GPE.save.autosave(pl);
  }

  _spawnDrops(drops,x,y) {
    for (const drop of drops) {
      if (drop.type==='gold') {
        const pl=GPE.G.player;
        pl.gold=(pl.gold||0)+drop.value;
        // Floating gold text
        const cam=this.cameras.main;
        GPE.floatText(`+${drop.value}g`,x-cam.scrollX,y-cam.scrollY-20,'');
        // Gold particle burst
        const g=this.add.particles(x,y,'gold_particle',{
          lifespan:600,speed:{min:40,max:120},scale:{start:.8,end:0},quantity:drop.value>50?8:4,
        }).setDepth(20);
        this.time.delayedCall(700,()=>g.destroy());
      } else if (drop.type==='item'||drop.type==='consumable') {
        const item=drop.item||drop;
        this._spawnItemPickup(item,x+GPE.rand.int(-20,20),y+GPE.rand.int(-20,20));
      } else if (drop.type==='echo') {
        this._spawnEchoPickup(drop.echo,x+GPE.rand.int(-20,20),y+GPE.rand.int(-20,20));
      }
    }
  }

  _spawnItemPickup(item,x,y) {
    const slot=item.slot||item.type||'weapon';
    const key='item_'+(slot.startsWith('accessory')?'accessory':slot==='consume'?'potion':slot);
    const spr=this.physics.add.image(x,y,key||'item_weapon').setDepth(5).setDisplaySize(20,20);
    if (item.rarity?.col) spr.setTint(item.rarity.col);
    // Glow
    const glow=this.add.image(x,y,'pickup_glow').setDepth(4).setAlpha(.7);
    this.tweens.add({ targets:[glow,spr], y:y-5, duration:800, yoyo:true, repeat:-1 });
    spr._itemData=item; spr._glowObj=glow;
    this._itemGroup.add(spr);
    this._items.push({ sprite:spr, glow, item });
  }

  _spawnEchoPickup(echo,x,y) {
    const spr=this.physics.add.image(x,y,'item_echo').setDepth(5).setDisplaySize(20,20).setTint(0xaa44ff);
    const glow=this.add.image(x,y,'pickup_glow').setDepth(4).setTint(0xaa44ff).setAlpha(.7);
    this.tweens.add({ targets:[glow,spr], y:y-5, duration:800, yoyo:true, repeat:-1 });
    spr._echoData=echo; spr._glowObj=glow;
    this._itemGroup.add(spr);
    this._items.push({ sprite:spr, glow, echo });
  }

  _pickupItem(spr) {
    const pl=GPE.G.player;
    if (spr._itemData) {
      const item=spr._itemData;
      const slot=pl.inventory.findIndex(s=>s===null);
      if (slot<0) { GPE.notify('Inventory full!','warn'); return; }
      pl.inventory[slot]=item;
      GPE.audio.sfx.pickup();
      GPE.notify(`Picked up: ${item.name}`,item.rarity?.id==='LEGENDARY'?'level':item.rarity?.id==='EPIC'?'quest':'item');
    } else if (spr._echoData) {
      const echo=spr._echoData;
      const slot=pl.echoInv.findIndex(s=>s===null);
      if (slot<0) { GPE.notify('Echo inventory full!','warn'); return; }
      pl.echoInv[slot]=echo;
      GPE.audio.sfx.pickup();
      GPE.notify(`Echo: ${echo.name}`,'item');
      // Achievement
      const echoCount=pl.echoInv.filter(Boolean).length;
      if (echoCount>=10) this._checkAchievement('echo_collector');
    }
    const entry=this._items.find(i=>i.sprite===spr);
    if (entry?.glow) entry.glow.destroy();
    spr.destroy();
    this._items=this._items.filter(i=>i.sprite!==spr);
  }

  // ── PROGRESSION ────────────────────────────────────────────────
  _grantXP(amount) {
    const pl=GPE.G.player;
    pl.xp=(pl.xp||0)+amount;
    const needed=GPE.xpForLevel(pl.level+1);
    if (pl.xp>=needed&&pl.level<GPE.MAX_LEVEL) {
      pl.xp-=needed; pl.level++;
      pl.attrPts+=2; pl.skillPts++;
      GPE.deriveStats(pl);
      pl.hp=Math.min(pl.derived.maxHp,pl.hp+pl.derived.maxHp*.3); // partial heal on level up
      GPE.audio.sfx.levelUp();
      GPE.notify(`🌟 Level Up! Now level ${pl.level}!`,'level');
      this._spawnLevelUpFX();
      // Level achievements
      if (pl.level>=10) this._checkAchievement('level_10');
      if (pl.level>=25) this._checkAchievement('level_25');
      if (pl.level>=50) this._checkAchievement('level_50');
    }
  }

  _checkAchievement(id) {
    const pl=GPE.G.player;
    if (pl.achievements[id]) return;
    const ach=GPE.Data.ACHIEVEMENTS.find(a=>a.id===id);
    if (!ach) return;
    pl.achievements[id]=Date.now();
    GPE.audio.sfx.achiev();
    GPE.notify(`🏆 Achievement: ${ach.name}`,'level');
    GPE.save.saveAchievements(pl.achievements);
  }

  _checkQuests(type, target) {
    const pl=GPE.G.player;
    for (const qId of pl.quests.active) {
      const quest=GPE.Data.QUESTS[qId];
      if (!quest) continue;
      for (const obj of quest.objectives) {
        if (obj.type===type&&obj.target===target) {
          obj.progress=(obj.progress||0)+1;
          if (obj.progress>=obj.count) {
            obj.progress=obj.count;
            // Check if all objectives done
            if (quest.objectives.every(o=>o.progress>=o.count)) {
              this._completeQuest(qId);
            }
          }
        }
      }
    }
  }

  _completeQuest(qId) {
    const pl=GPE.G.player;
    const quest=GPE.Data.QUESTS[qId];
    if (!quest) return;
    pl.quests.active=pl.quests.active.filter(id=>id!==qId);
    pl.quests.completed.push(qId);
    this._grantXP(quest.rewards.xp);
    pl.gold+=(quest.rewards.gold||0);
    if (quest.rewards.item) {
      const echo=Object.values(GPE.Data.ECHOES).flat().find(e=>e.id===quest.rewards.item);
      if (echo) {
        const slot=pl.echoInv.findIndex(s=>!s);
        if (slot>=0) pl.echoInv[slot]={ ...echo, uid:`echo_reward_${Date.now()}` };
      }
    }
    GPE.audio.sfx.questDone();
    GPE.notify(`✅ Quest complete: ${quest.name}`,'quest');
    // All side quests
    const sideQuests=Object.values(GPE.Data.QUESTS).filter(q=>q.type==='side').map(q=>q.id);
    if (sideQuests.every(id=>pl.quests.completed.includes(id))) this._checkAchievement('all_quests');
    GPE.save.autosave(pl);
  }

  _onEnemyKilled(data) {}
  _onBossKilled(data)  {}

  // ── INTERACTIONS ──────────────────────────────────────────────
  _interact() {
    // NPC
    if (this._nearbyNPC) {
      const npc=GPE.Data.NPCS[this._nearbyNPC.npcId];
      if (npc) this._startDialogue(npc);
      return;
    }
    // Chest
    if (this._nearbyInteract?.type==='chest') {
      this._openChest(this._nearbyInteract.chest);
      return;
    }
    // Waypoint
    if (this._nearbyInteract?.type==='waypoint') {
      this._openFastTravel();
      return;
    }
  }

  _checkNearbyInteractables() {
    this._nearbyNPC=null;
    this._nearbyInteract=null;

    for (const npc of this._npcs) {
      const dist=Phaser.Math.Distance.Between(this._player.x,this._player.y,npc.x,npc.y);
      if (dist<48) { this._nearbyNPC=npc; break; }
    }

    if (!this._nearbyNPC) {
      for (const chest of this._chests) {
        if (chest.opened) continue;
        const dist=Phaser.Math.Distance.Between(this._player.x,this._player.y,chest.x,chest.y);
        if (dist<40) { this._nearbyInteract={ type:'chest',chest }; break; }
      }
    }

    if (!this._nearbyNPC&&!this._nearbyInteract) {
      for (const wp of this._waypoints) {
        const dist=Phaser.Math.Distance.Between(this._player.x,this._player.y,wp.x,wp.y);
        if (dist<50) { this._nearbyInteract={ type:'waypoint',wp }; break; }
      }
    }
  }

  _openChest(chest) {
    if (chest.opened) return;
    chest.opened=true;
    GPE.audio.sfx.chest();
    chest.sprite.setTint(0x888888);

    const pl=GPE.G.player;
    const biome=this._mapData.biome;
    const rarityPool=[
      { id:'COMMON',weight:30 },{ id:'UNCOMMON',weight:25 },
      { id:'RARE',weight:20 },  { id:'EPIC',weight:10 },{ id:'LEGENDARY',weight:3 }
    ];
    const rarity=GPE.RARITY[GPE.rand.weighted(rarityPool).id];
    const item=GPE.ItemFactory.createRandomForBiome(biome,rarity);
    const gold=GPE.rand.int(20,80);
    pl.gold+=gold;
    GPE.notify(`💰 ${gold} gold!`,'item');
    if (item) {
      const slot=pl.inventory.findIndex(s=>!s);
      if (slot>=0) { pl.inventory[slot]=item; GPE.notify(`📦 Found: ${item.name} (${item.rarity.name})`,'item'); }
    }
    // Echo chance
    if (Math.random()<.4) {
      const echo=GPE.ItemFactory.createRandomEcho();
      if (echo) {
        const eslot=pl.echoInv.findIndex(s=>!s);
        if (eslot>=0) { pl.echoInv[eslot]=echo; GPE.notify(`✨ Echo: ${echo.name}`,'item'); }
      }
    }
    this._spawnHealFX(); // reuse sparkle fx
  }

  _openFastTravel() {
    const pl=GPE.G.player;
    const wp=pl.waypointsUnlocked;
    if (!wp.length) { GPE.notify('No waypoints unlocked!','warn'); return; }
    // Simple: just list waypoints and let player pick (use dialogue system)
    const npcLike={
      id:'_fasttravel', name:'Waypoint', title:'Fast Travel', icon:'🗺',
      dialogue:[{
        id:'greet',
        text:'Where would you like to travel?',
        choices: wp.map(mapId=>({
          text:mapId.replace(/_/g,' ').toUpperCase(),
          next:'bye',
          action:'travel_'+mapId,
        })).concat([{ text:'Nevermind.', next:'bye' }])
      },{id:'bye',text:'Safe travels!',choices:[]}]
    };
    this._startDialogue(npcLike);
  }

  // ── DIALOGUE ENGINE ──────────────────────────────────────────
  _startDialogue(npc) {
    this._activeDialogue=true;
    GPE.G.paused=false; // allow but pause combat
    this._player.setVelocity(0,0);
    const dlg=document.getElementById('dialogue-ui');
    dlg.style.display='block';
    document.getElementById('dialogue-name').textContent=npc.name;
    document.getElementById('dialogue-title-line').textContent=npc.title||'';
    document.getElementById('dialogue-portrait').textContent=npc.icon||'❓';

    this._npcDialogue=npc;
    this._showDialogueNode(npc.dialogue[0]);

    // Enter/Space to advance
    const onKey=(e)=>{
      if (e.code==='Escape') { this._closeDialogue(); document.removeEventListener('keydown',onKey); }
    };
    document.addEventListener('keydown',onKey);
    this._dialogueKeyHandler=onKey;
  }

  _showDialogueNode(node) {
    if (!node) { this._closeDialogue(); return; }
    const textEl=document.getElementById('dialogue-text');
    const choiceEl=document.getElementById('dialogue-choices');
    textEl.textContent='';
    choiceEl.innerHTML='';
    document.getElementById('dialogue-hint').style.display='block';

    // Typewriter effect
    let i=0;
    if (this._typewriterInterval) clearInterval(this._typewriterInterval);
    this._typewriterInterval=setInterval(()=>{
      textEl.textContent=node.text.slice(0,++i);
      if (i>=node.text.length) clearInterval(this._typewriterInterval);
    },22);

    if (!node.choices||node.choices.length===0) {
      // Auto-close on click/enter
      const close=()=>{ this._closeDialogue(); };
      document.getElementById('dialogue-hint').textContent='▼ Press SPACE / click to close';
      const spaceHandler=(e)=>{ if(e.code==='Space'||e.code==='Enter'){ close(); document.removeEventListener('keydown',spaceHandler); }};
      document.addEventListener('keydown',spaceHandler);
      document.getElementById('dialogue-text').addEventListener('click',close,{once:true});
      return;
    }

    // Build choices
    let focusIdx=0;
    node.choices.forEach((choice,i)=>{
      const btn=document.createElement('button');
      btn.className='d-choice'+(i===0?' focused':'');
      btn.textContent=choice.text;
      btn.addEventListener('click',()=>this._selectDialogueChoice(choice));
      choiceEl.appendChild(btn);
    });

    const choiceBtns=choiceEl.querySelectorAll('.d-choice');
    const navChoice=(dir)=>{
      choiceBtns[focusIdx].classList.remove('focused');
      focusIdx=(focusIdx+dir+choiceBtns.length)%choiceBtns.length;
      choiceBtns[focusIdx].classList.add('focused');
    };
    const selectFocused=()=>{ this._selectDialogueChoice(node.choices[focusIdx]); };
    const choiceKey=(e)=>{
      if (e.code==='ArrowUp'||e.code==='KeyW')   { navChoice(-1); e.stopPropagation(); }
      if (e.code==='ArrowDown'||e.code==='KeyS')  { navChoice(1);  e.stopPropagation(); }
      if (e.code==='Enter'||e.code==='Space')      { selectFocused(); e.stopPropagation(); }
    };
    document.addEventListener('keydown',choiceKey);
    this._choiceKeyHandler=choiceKey;
  }

  _selectDialogueChoice(choice) {
    if (this._choiceKeyHandler) { document.removeEventListener('keydown',this._choiceKeyHandler); this._choiceKeyHandler=null; }
    GPE.audio.sfx.menuSel();

    // Handle actions
    if (choice.action) {
      const a=choice.action;
      if (a.startsWith('quest_')) {
        const qId=a.replace('quest_','');
        const pl=GPE.G.player;
        if (!pl.quests.active.includes(qId)&&!pl.quests.completed.includes(qId)) {
          pl.quests.active.push(qId);
          GPE.audio.sfx.questAccept();
          GPE.notify(`📜 Quest accepted: ${GPE.Data.QUESTS[qId]?.name||qId}`,'quest');
        } else {
          GPE.notify('Quest already accepted.','');
        }
      }
      if (a==='open_shop') { this._closeDialogue(); this._openShopMenu(); return; }
      if (a.startsWith('travel_')) {
        const mapId=a.replace('travel_','');
        this._closeDialogue();
        this._changeMap(mapId);
        return;
      }
    }

    // Next node
    const nextId=choice.next;
    if (!nextId||nextId==='bye') { this._closeDialogue(); return; }
    const next=this._npcDialogue?.dialogue?.find(n=>n.id===nextId);
    if (next) this._showDialogueNode(next);
    else this._closeDialogue();
  }

  _closeDialogue() {
    if (this._typewriterInterval) clearInterval(this._typewriterInterval);
    if (this._choiceKeyHandler) { document.removeEventListener('keydown',this._choiceKeyHandler); this._choiceKeyHandler=null; }
    if (this._dialogueKeyHandler) { document.removeEventListener('keydown',this._dialogueKeyHandler); this._dialogueKeyHandler=null; }
    document.getElementById('dialogue-ui').style.display='none';
    this._activeDialogue=false;
  }

  // ── SHOP ─────────────────────────────────────────────────────
  _openShopMenu() {
    const ui=this.scene.get('UIScene');
    if (ui?.openShop) ui.openShop(this._mapData.biome);
  }

  // ── MAP TRANSITIONS ───────────────────────────────────────────
  _checkDoorTriggers() {
    if (this._transitioning) return;
    for (const door of this._doors) {
      const dist=Phaser.Math.Distance.Between(this._player.x,this._player.y,door.x,door.y);
      if (dist<GPE.TILE*GPE.SCALE) {
        this._transitioning=true;
        GPE.audio.sfx.door();
        this.cameras.main.fadeOut(400);
        this.time.delayedCall(420,()=>{ this._changeMap(door.targetMap,door.targetX,door.targetY); });
        return;
      }
    }
  }

  _changeMap(mapId, tx, ty) {
    const pl=GPE.G.player;
    pl.currentMap=mapId;
    if (tx&&ty) pl.pos={ x:tx*(GPE.TILE*GPE.SCALE), y:ty*(GPE.TILE*GPE.SCALE) };
    GPE.save.autosave(pl);
    GPE.bus.off('enemy_killed',this._onEnemyKilled);
    GPE.bus.off('boss_killed',this._onBossKilled);
    GPE.bus.off('quest_check',this._checkQuests);
    this.scene.restart({ mapId });
  }

  // ── OPEN UI LAYERS ─────────────────────────────────────────────
  _openPause() {
    GPE.G.paused=true;
    this.scene.pause('GameScene');
    this.scene.launch('PauseScene');
    this.scene.bringToTop('PauseScene');
  }

  _openInventory() {
    GPE.G.paused=true;
    this.scene.pause('GameScene');
    this.scene.launch('PauseScene',{ tab:'inventory' });
    this.scene.bringToTop('PauseScene');
  }

  // ── VISUAL FX HELPERS ─────────────────────────────────────────
  _spawnSwingFX(facing, col=0xffffff) {
    const g=this.add.graphics().setDepth(12);
    const px=this._player.x, py=this._player.y;
    const arcs={ down:[0.2,0.8], up:[-0.8,-0.2], left:[0.7,1.3], right:[-0.3,0.3] };
    const [a1,a2]=arcs[facing]||[0.2,0.8];
    g.lineStyle(3,col,.9);
    g.beginPath();
    g.arc(px,py,45,a1*Math.PI,a2*Math.PI);
    g.strokePath();
    this.tweens.add({ targets:g, alpha:0, duration:200, onComplete:()=>g.destroy() });
  }

  _spawnHeavyFX() {
    const g=this.add.graphics().setDepth(15);
    const px=this._player.x, py=this._player.y;
    g.fillStyle(0xffffff,.2); g.fillCircle(px,py,90);
    g.lineStyle(4,0xffffff,.8); g.strokeCircle(px,py,90);
    this.tweens.add({ targets:g, alpha:0, scaleX:1.3, scaleY:1.3, duration:300, onComplete:()=>g.destroy() });
  }

  _spawnHealFX() {
    const g=this.add.graphics().setDepth(15);
    const px=this._player.x, py=this._player.y;
    g.fillStyle(0x44ff88,.3); g.fillCircle(px,py,40);
    this.tweens.add({ targets:g, alpha:0, y:py-30, duration:600, onComplete:()=>g.destroy() });
    const p=this.add.particles(px,py,'spark_ice',{
      lifespan:500,speed:{min:30,max:80},scale:{start:.6,end:0},quantity:6,tint:0x44ff88,
    }).setDepth(16);
    this.time.delayedCall(600,()=>p.destroy());
  }

  _spawnHitFX(x,y,col) {
    const p=this.add.particles(x,y,'spark',{
      lifespan:250,speed:{min:60,max:150},scale:{start:.6,end:0},quantity:4,tint:col,
    }).setDepth(20);
    this.time.delayedCall(300,()=>p.destroy());
  }

  _spawnDeathFX(x,y,col) {
    const p=this.add.particles(x,y,'spark',{
      lifespan:500,speed:{min:80,max:220},scale:{start:.9,end:0},quantity:12,tint:col,
    }).setDepth(20);
    const smoke=this.add.particles(x,y,'smoke',{
      lifespan:700,speed:{min:20,max:60},scale:{start:.8,end:0},quantity:5,
    }).setDepth(19);
    this.time.delayedCall(750,()=>{ p.destroy(); smoke.destroy(); });
  }

  _spawnLevelUpFX() {
    const x=this._player.x, y=this._player.y;
    const p=this.add.particles(x,y,'spark',{
      lifespan:800,speed:{min:60,max:180},scale:{start:.8,end:0},quantity:18,tint:0xffcc00,
    }).setDepth(25);
    const g=this.add.graphics().setDepth(24);
    g.fillStyle(0xffcc00,.2); g.fillCircle(x,y,60);
    this.tweens.add({ targets:g, alpha:0, scaleX:2, scaleY:2, duration:600, onComplete:()=>g.destroy() });
    this.time.delayedCall(900,()=>p.destroy());
  }

  _drawEnemyHealthBar(e) {
    if (!e.sprite||!e.alive) return;
    const bw=30, bh=4;
    const bx=e.sprite.x-bw/2, by=e.sprite.y-e.def.size-10;
    e.barBg.clear(); e.barFg.clear();
    e.barBg.fillStyle(0x220000,.7); e.barBg.fillRect(bx,by,bw,bh);
    const pct=Math.max(0,e.hp/e.maxHp);
    const col=pct>.5?0x44ff44:pct>.25?0xffcc00:0xff2222;
    e.barFg.fillStyle(col); e.barFg.fillRect(bx,by,bw*pct,bh);
  }

  _updateLighting() {
    const l=this._lightOverlay;
    l.clear();
    const t=GPE.G.dayTime;
    // 0=midnight(dark), 0.5=noon(bright)
    const nightness=Math.max(0,Math.cos(t*Math.PI*2)*.5+.5); // 1=bright, 0=dark
    if (nightness<.9) {
      const alpha=(1-nightness)*.55;
      l.fillStyle(0x000020,alpha);
      l.fillRect(this.cameras.main.scrollX,this.cameras.main.scrollY,GPE.VIEW_W*2,GPE.VIEW_H*2);
    }
  }

  _revealMinimap() {
    const pl=GPE.G.player;
    const tx=Math.floor(this._player.x/(GPE.TILE*GPE.SCALE));
    const ty=Math.floor(this._player.y/(GPE.TILE*GPE.SCALE));
    const key=`${tx},${ty}`;
    if (!pl.mapRevealed[this._mapId]) pl.mapRevealed[this._mapId]={};
    // Reveal 5x5 around player
    for (let dy=-3;dy<=3;dy++) for (let dx=-3;dx<=3;dx++) {
      pl.mapRevealed[this._mapId][`${tx+dx},${ty+dy}`]=true;
    }
    const ui=this.scene.get('UIScene');
    if (ui?.updateMinimap) ui.updateMinimap(this._mapData,pl.mapRevealed[this._mapId],tx,ty);
  }

  // ── STATUS EFFECTS ────────────────────────────────────────────
  _updateStatusFX(delta, pl) {
    pl.statusFx=pl.statusFx||[];
    pl.statusFx=pl.statusFx.filter(fx=>{
      fx.timer-=delta;
      if (fx.type==='poison'&&fx.timer>0) {
        fx.tickTimer=(fx.tickTimer||0)-delta;
        if (fx.tickTimer<=0) {
          fx.tickTimer=800;
          const dmg=Math.max(1,Math.round(pl.derived.maxHp*.02));
          this._damagePlayer(dmg,'PHYSICAL');
          const cam=this.cameras.main;
          GPE.floatText(`-${dmg}☠`,this._player.x-cam.scrollX,this._player.y-cam.scrollY-30,'poison');
        }
      }
      return fx.timer>0;
    });
  }

  // ── HELPERS ───────────────────────────────────────────────────
  _enemiesInRange(radius) {
    const all=[...this._enemies];
    if (this._boss?.alive) all.push(this._boss);
    return all.filter(e=>e.alive&&e.sprite&&this._distToObject(e.sprite)<=radius+e.def.size*.5);
  }

  _distToObject(obj) {
    return Phaser.Math.Distance.Between(this._player.x,this._player.y,obj.x,obj.y);
  }

  // Consumable use
  _useConsumable(item, invIdx) {
    const pl=GPE.G.player;
    switch(item.effect) {
      case 'hp':
        this._healPlayer(item.value);
        GPE.floatText(`+${item.value}`,this._player.x,this._player.y-40,'heal');
        break;
      case 'stamina':
        pl.stamina=Math.min(pl.derived.maxStamina,pl.stamina+item.value);
        break;
      case 'full':
        pl.hp=pl.derived.maxHp; pl.stamina=pl.derived.maxStamina;
        break;
      case 'cure':
        pl.statusFx=pl.statusFx.filter(f=>f.type!=='poison');
        break;
    }
    GPE.audio.sfx.pickup();
    // Remove from inventory
    if (item.qty&&item.qty>1) { item.qty--; }
    else { pl.inventory[invIdx]=null; }
    const ui=this.scene.get('UIScene');
    if (ui?.refresh) ui.refresh();
  }
}
