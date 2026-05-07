/* ═══════════════════════════════════════════════════════════
   GPE.js — Gear Perks Echoes Beyond · Core Namespace v1.0
   ═══════════════════════════════════════════════════════════ */
'use strict';

window.GPE = window.GPE || {};

// ── VERSION & GLOBAL FLAGS ───────────────────────────────────
GPE.VERSION = '1.0.0';
GPE.DEBUG    = false;

// ── TILE / WORLD CONSTANTS ──────────────────────────────────
GPE.TILE  = 16;
GPE.MAP_W = 60;
GPE.MAP_H = 50;
GPE.SCALE = 2;           // world-space pixel scale (tiles rendered at TILE*SCALE px)
GPE.VIEW_W = 800;
GPE.VIEW_H = 600;

// ── PLAYER CAPS ─────────────────────────────────────────────
GPE.MAX_LEVEL    = 50;
GPE.INV_SLOTS    = 48;
GPE.ECHO_SLOTS   = 20;
GPE.MAX_CHAIN    = 3;    // light-attack chain length
GPE.IFRAME_MS    = 600;  // invincibility frame duration (ms) on dodge

// ── RARITY TABLE ────────────────────────────────────────────
GPE.RARITY = {
  COMMON:    { id:'COMMON',    name:'Common',    col:0xaaaaaa, txt:'#aaa', weight:50, echoSlots:1, perks:1 },
  UNCOMMON:  { id:'UNCOMMON',  name:'Uncommon',  col:0x44ff88, txt:'#4f8', weight:30, echoSlots:2, perks:1 },
  RARE:      { id:'RARE',      name:'Rare',      col:0x4488ff, txt:'#48f', weight:14, echoSlots:3, perks:2 },
  EPIC:      { id:'EPIC',      name:'Epic',      col:0xaa44ff, txt:'#a4f', weight:5,  echoSlots:4, perks:2 },
  LEGENDARY: { id:'LEGENDARY', name:'Legendary', col:0xff8800, txt:'#f80', weight:1,  echoSlots:5, perks:3 }
};
GPE.RARITY_LIST = Object.values(GPE.RARITY);

// ── ELEMENT TABLE ────────────────────────────────────────────
GPE.ELEM = {
  PHYSICAL:  { id:'PHYSICAL',  name:'Physical',  col:0xdddddd, sym:'⚔' },
  FIRE:      { id:'FIRE',      name:'Fire',      col:0xff4400, sym:'🔥' },
  ICE:       { id:'ICE',       name:'Ice',       col:0x88ddff, sym:'❄' },
  LIGHTNING: { id:'LIGHTNING', name:'Lightning', col:0xffff00, sym:'⚡' },
  VOID:      { id:'VOID',      name:'Void',      col:0xaa00ff, sym:'◉' }
};

// ── BIOME TABLE ──────────────────────────────────────────────
GPE.BIOME = {
  verdant: { id:'verdant', name:'Verdantreach Forest',  bgCol:0x112211, fogCol:0x001100, musicKey:'forest',  ambientLight:0x334433 },
  ashen:   { id:'ashen',   name:'Ashenspark Desert',   bgCol:0x221811, fogCol:0x180d00, musicKey:'desert',  ambientLight:0x443322 },
  frost:   { id:'frost',   name:'Frostveil Tundra',    bgCol:0x111822, fogCol:0x000a18, musicKey:'frost',   ambientLight:0x223344 },
  nyzul:   { id:'nyzul',   name:'Sunken City of Nyzul',bgCol:0x112233, fogCol:0x001020, musicKey:'nyzul',   ambientLight:0x224455 },
  void:    { id:'void',    name:'Voidscarred Spire',   bgCol:0x110022, fogCol:0x080010, musicKey:'void',    ambientLight:0x330055 }
};

// ── SKILL DEFINITIONS ────────────────────────────────────────
GPE.SKILLS = {
  slash:       { id:'slash',       name:'Blade Slash',      desc:'Quick forward slash dealing physical damage.',  cd:1500,  stam:10, elem:'PHYSICAL', dmgMult:1.4,  type:'melee',   icon:'⚔',  col:0xdddddd },
  heavy_slam:  { id:'heavy_slam',  name:'Heavy Slam',       desc:'Powerful slam knocking back nearby enemies.',   cd:3000,  stam:25, elem:'PHYSICAL', dmgMult:2.2,  type:'aoe',     icon:'🔨', col:0xff8800 },
  fireball:    { id:'fireball',    name:'Fireball',          desc:'Launches a fireball that burns on contact.',    cd:2500,  stam:20, elem:'FIRE',     dmgMult:1.8,  type:'projectile',icon:'🔥',col:0xff4400 },
  ice_lance:   { id:'ice_lance',   name:'Ice Lance',         desc:'Ice shard that slows enemies on hit.',          cd:2200,  stam:18, elem:'ICE',      dmgMult:1.6,  type:'projectile',icon:'❄', col:0x88ddff },
  thunder_step:{ id:'thunder_step',name:'Thunder Step',      desc:'Teleport forward dealing lightning AOE on arrival.',cd:4000,stam:30,elem:'LIGHTNING',dmgMult:2.0,type:'teleport',icon:'⚡',col:0xffff00 },
  void_pulse:  { id:'void_pulse',  name:'Void Pulse',        desc:'Dark energy burst that ignores 20% defense.',   cd:3500,  stam:25, elem:'VOID',     dmgMult:2.4,  type:'aoe',     icon:'◉',  col:0xaa00ff },
  heal_echo:   { id:'heal_echo',   name:'Echo Heal',         desc:'Channel Echo energy to restore 30% max HP.',    cd:8000,  stam:35, elem:'PHYSICAL', dmgMult:0,    type:'heal',    icon:'💚', col:0x44ff88 },
  echo_burst:  { id:'echo_burst',  name:'Echo Burst',        desc:'Release all Echo energy in a massive explosion.',cd:6000, stam:40, elem:'VOID',     dmgMult:3.0,  type:'aoe',     icon:'✨', col:0xffaa00 },
  dash_strike: { id:'dash_strike', name:'Dash Strike',       desc:'Dash forward and pierce all enemies in path.',   cd:2800,  stam:22, elem:'PHYSICAL', dmgMult:1.7,  type:'dash',    icon:'💨', col:0x88aaff },
  poison_cloud:{ id:'poison_cloud',name:'Poison Cloud',      desc:'Creates a poison field lasting 4 seconds.',      cd:5000,  stam:28, elem:'PHYSICAL', dmgMult:0.4,  type:'field',   icon:'☠',  col:0x88ff44 }
};

// ── XP FORMULA ───────────────────────────────────────────────
GPE.xpForLevel = lvl => Math.floor(100 * Math.pow(lvl, 1.55));

// ── STAT DERIVATION ──────────────────────────────────────────
/** Recalculate derived stats from attributes + equipment. Mutates player.derived. */
GPE.deriveStats = function(pl) {
  const a = pl.attributes;
  const d = {
    maxHp:      80 + a.vit * 12 + pl.level * 6,
    maxStamina: 80 + a.dex * 5  + pl.level * 2,
    attack:     8  + a.str * 3  + pl.level * 2,
    defense:    3  + a.vit * 2  + pl.level,
    speed:      135 + a.dex * 3,
    critChance: 0.05 + a.dex * 0.005,
    critDmg:    1.5  + a.str * 0.01,
    firePow:    a.int * 2, icePow: a.int * 2,
    lightPow:   a.int * 2, voidPow: a.int * 2,
    lifesteal:  0, goldFind: 0, dodgeCdBonus: 0,
    defPenetration: 0, damageReduction: 0,
    echoAmp:    0
  };

  // Equipment bonuses
  const slots = ['weapon','armor','helmet','boots','accessory1','accessory2'];
  for (const slot of slots) {
    const item = pl.equipment[slot];
    if (!item || !item.stats) continue;
    for (const [k, v] of Object.entries(item.stats)) {
      if (k in d) d[k] += v;
    }
    // Apply perks
    if (item.perks) {
      for (const perk of item.perks) {
        GPE.applyPerkToStats(perk, d);
      }
    }
  }

  // Echo set bonuses
  const echoCounts = {};
  for (const echo of (pl.equippedEchoes || [])) {
    if (!echo) continue;
    echoCounts[echo.type] = (echoCounts[echo.type] || 0) + 1;
    // Echo direct bonus
    if (echo.bonus) {
      for (const [k, v] of Object.entries(echo.bonus)) {
        if (k in d) d[k] += v;
      }
    }
  }
  // Set bonus thresholds: 2=minor, 4=moderate, 6=major
  for (const [type, count] of Object.entries(echoCounts)) {
    if (count >= 2) GPE.applyEchoSetBonus(type, 2, d);
    if (count >= 4) GPE.applyEchoSetBonus(type, 4, d);
    if (count >= 6) GPE.applyEchoSetBonus(type, 6, d);
  }

  pl.derived = d;
  return d;
};

GPE.applyPerkToStats = function(perk, d) {
  const map = {
    lifesteal:     () => d.lifesteal      += (perk.value || 0.05),
    gold_find:     () => d.goldFind       += (perk.value || 0.25),
    crit_chance:   () => d.critChance     += (perk.value || 0.05),
    crit_dmg:      () => d.critDmg        += (perk.value || 0.3),
    fire_dmg:      () => d.firePow        += (perk.value || 10),
    ice_dmg:       () => d.icePow         += (perk.value || 10),
    light_dmg:     () => d.lightPow       += (perk.value || 10),
    void_dmg:      () => d.voidPow        += (perk.value || 10),
    def_pen:       () => d.defPenetration += (perk.value || 0.10),
    dmg_reduce:    () => d.damageReduction+= (perk.value || 0.05),
    echo_amp:      () => d.echoAmp        += (perk.value || 0.15),
    speed_boost:   () => d.speed          += (perk.value || 15),
    dodge_cd:      () => d.dodgeCdBonus   += (perk.value || 500),
    attack_bonus:  () => d.attack         += (perk.value || 5),
    defense_bonus: () => d.defense        += (perk.value || 3),
    hp_regen:      () => {},  // handled in game loop
  };
  if (map[perk.id]) map[perk.id]();
};

GPE.applyEchoSetBonus = function(type, tier, d) {
  const bonuses = {
    warrior:  { 2:{attack:8},    4:{attack:15,critChance:.04}, 6:{attack:25,critDmg:.4} },
    mage:     { 2:{firePow:12},  4:{firePow:20,icePow:20},   6:{firePow:30,icePow:30,lightPow:30} },
    shadow:   { 2:{critChance:.06},4:{critChance:.1,speed:20},6:{critChance:.15,critDmg:.5} },
    guardian: { 2:{defense:8},   4:{defense:14,maxHp:40},    6:{defense:22,maxHp:80,damageReduction:.08} },
    void:     { 2:{voidPow:15},  4:{voidPow:25,defPenetration:.1},6:{voidPow:40,defPenetration:.2,echoAmp:.2} }
  };
  const b = bonuses[type]?.[tier];
  if (!b) return;
  for (const [k, v] of Object.entries(b)) {
    if (k in d) d[k] += v;
  }
};

// ── COMBAT DAMAGE CALCULATION ────────────────────────────────
/**
 * @param {number} atk - attacker's attack stat
 * @param {number} def - defender's defense stat
 * @param {number} mult - damage multiplier (from skill/chain)
 * @param {number} critChance - critical hit chance [0,1]
 * @param {number} critDmg - critical damage multiplier
 * @param {number} defPen - defense penetration [0,1]
 * @returns {{ damage:number, isCrit:boolean }}
 */
GPE.calcDamage = function(atk, def, mult=1, critChance=0.05, critDmg=1.5, defPen=0) {
  const effectiveDef = def * (1 - defPen);
  const base = Math.max(1, atk * mult - effectiveDef * 0.5);
  const variance = GPE.rand.float(0.85, 1.15);
  const isCrit = Math.random() < critChance;
  const raw = base * variance * (isCrit ? critDmg : 1);
  return { damage: Math.round(raw), isCrit };
};

// ── RANDOM UTILITIES ─────────────────────────────────────────
GPE.rand = {
  int:   (lo, hi)  => Math.floor(Math.random() * (hi - lo + 1)) + lo,
  float: (lo, hi)  => Math.random() * (hi - lo) + lo,
  bool:  (p=.5)    => Math.random() < p,
  pick:  (arr)     => arr[Math.floor(Math.random() * arr.length)],
  weighted(items) {
    const tot = items.reduce((s,i) => s + (i.weight||1), 0);
    let r = Math.random() * tot;
    for (const item of items) { r -= (item.weight||1); if (r <= 0) return item; }
    return items[items.length-1];
  },
  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length-1; i > 0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  }
};

// ── NOTIFICATION HELPER ──────────────────────────────────────
GPE.notify = function(msg, type='') {
  const box = document.getElementById('notif-box');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'notif' + (type ? ' '+type : '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
};

// ── FLOATING DAMAGE NUMBERS ──────────────────────────────────
GPE.floatText = function(text, x, y, type='') {
  const el = document.createElement('div');
  el.className = 'dmg-float' + (type ? ' '+type : '');
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top  = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
};

// ── LOADING SCREEN PROGRESS ──────────────────────────────────
GPE.setLoadProgress = function(pct, msg) {
  const bar  = document.getElementById('loading-bar');
  const txt  = document.getElementById('loading-text');
  if (bar) bar.style.width = pct + '%';
  if (txt && msg) txt.textContent = msg;
};

// ── DEFAULT PLAYER FACTORY ───────────────────────────────────
GPE.defaultPlayer = function() {
  return {
    name:        'Echo Knight',
    level:       1,
    xp:          0,
    attributes:  { str:5, dex:5, int:5, vit:5 },
    attrPts:     0,
    skillPts:    1,
    gold:        120,
    hp:          100,
    stamina:     100,
    equipment:   { weapon:null, armor:null, helmet:null, boots:null, accessory1:null, accessory2:null },
    inventory:   new Array(GPE.INV_SLOTS).fill(null),
    echoInv:     new Array(GPE.ECHO_SLOTS).fill(null),
    equippedEchoes: [],
    skills:      ['slash','fireball'],
    unlockedSkills: ['slash','fireball'],
    skillTree:   {},
    quests:      { active:[], completed:[] },
    achievements:{},
    bestiary:    {},
    waypointsUnlocked: [],
    mapRevealed: {},
    playtime:    0,
    currentMap:  'verdant_town',
    currentBiome:'verdant',
    pos:         { x: 480, y: 400 },
    derived:     {},
    statusFx:    [],
    attackChain: 0,
    saved:       false
  };
};

// ── SIMPLE EVENT BUS ─────────────────────────────────────────
GPE.bus = (function(){
  const _e = {};
  return {
    on(ev, fn)  { (_e[ev]||(_e[ev]=[])).push(fn); },
    off(ev, fn) { _e[ev] = (_e[ev]||[]).filter(f=>f!==fn); },
    emit(ev,...args){ (_e[ev]||[]).forEach(f=>f(...args)); },
    once(ev,fn) { const w=(...a)=>{fn(...a);this.off(ev,w)};this.on(ev,w); }
  };
})();

// ── GLOBAL GAME STATE (shared across scenes) ─────────────────
GPE.G = {
  player:       null,   // GPE.defaultPlayer()
  currentScene: null,
  paused:       false,
  dialogue:     null,   // current dialogue node
  questTracker: null,   // quest being tracked on HUD
  dayTime:      0.5,    // 0=midnight 1=noon (cycles)
  weather:      'clear',
  difficulty:   1.0,
};

console.log('[GPE] v' + GPE.VERSION + ' loaded');
