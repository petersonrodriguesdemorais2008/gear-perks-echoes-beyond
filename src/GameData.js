/* ═══════════════════════════════════════════════════════
   GameData.js — Items, Enemies, Quests, NPCs, Perks
   ═══════════════════════════════════════════════════════ */
'use strict';

GPE.Data = {};

// ── PERKS POOL (50+) ─────────────────────────────────────────
GPE.Data.PERKS = [
  { id:'lifesteal',     name:'Lifesteal',         desc:'Restore 5% damage dealt as HP.',          value:0.05 },
  { id:'gold_find',     name:'Fortune Seeker',     desc:'Enemies drop 25% more gold.',             value:0.25 },
  { id:'crit_chance',   name:'Sharp Edge',         desc:'Critical hit chance +5%.',                value:0.05 },
  { id:'crit_dmg',      name:'Brutality',          desc:'Critical hit damage +30%.',               value:0.30 },
  { id:'fire_dmg',      name:'Pyromancer',         desc:'Fire damage +15%.',                       value:15   },
  { id:'ice_dmg',       name:'Frost Touch',        desc:'Ice damage +15%.',                        value:15   },
  { id:'light_dmg',     name:'Thunderstruck',      desc:'Lightning damage +15%.',                  value:15   },
  { id:'void_dmg',      name:'Void Touched',       desc:'Void damage +15%.',                       value:15   },
  { id:'def_pen',       name:'Armor Shredder',     desc:'Ignore 10% of enemy defense.',            value:0.10 },
  { id:'dmg_reduce',    name:'Iron Will',          desc:'Reduce incoming damage by 5%.',           value:0.05 },
  { id:'echo_amp',      name:'Echo Resonance',     desc:'Echo skill effects +15%.',                value:0.15 },
  { id:'speed_boost',   name:'Fleet Footed',       desc:'Movement speed +15.',                     value:15   },
  { id:'dodge_cd',      name:'Wind Dancer',        desc:'Dodge cooldown reduced by 500ms.',        value:500  },
  { id:'attack_bonus',  name:'Power Strike',       desc:'Attack power +5.',                        value:5    },
  { id:'defense_bonus', name:'Bulwark',            desc:'Defense +3.',                             value:3    },
  { id:'hp_regen',      name:'Vitality Flow',      desc:'Regenerate 1% max HP every 3 seconds.',  value:0.01 },
  { id:'lifesteal',     name:'Vampiric Blade',     desc:'Lifesteal increased to 8%.',              value:0.08 },
  { id:'crit_chance',   name:'Assassin\'s Mark',   desc:'Critical hit chance +8%.',                value:0.08 },
  { id:'fire_dmg',      name:'Flame Forged',       desc:'Fire damage +20%.',                       value:20   },
  { id:'void_dmg',      name:'Void Hunger',        desc:'Void damage +20%, -2% max HP.',           value:20   },
  { id:'def_pen',       name:'Rupture',            desc:'Ignore 15% of enemy defense.',            value:0.15 },
  { id:'dmg_reduce',    name:'Granite Skin',       desc:'Reduce incoming damage by 8%.',           value:0.08 },
  { id:'gold_find',     name:'Treasure Nose',      desc:'Enemies drop 40% more gold.',             value:0.40 },
  { id:'echo_amp',      name:'Echo Mastery',       desc:'Echo skill effects +25%.',                value:0.25 },
  { id:'speed_boost',   name:'Storm Walker',       desc:'Movement speed +25.',                     value:25   },
  { id:'attack_bonus',  name:'Titan\'s Grip',      desc:'Attack power +10.',                       value:10   },
  { id:'defense_bonus', name:'Fortress',           desc:'Defense +6.',                             value:6    },
  { id:'crit_dmg',      name:'Executioner',        desc:'Critical hit damage +50%.',               value:0.50 },
  { id:'ice_dmg',       name:'Blizzard Heart',     desc:'Ice damage +20%.',                        value:20   },
  { id:'light_dmg',     name:'Storm\'s Eye',       desc:'Lightning damage +20%.',                  value:20   },
];

// ── ECHO TYPES ────────────────────────────────────────────────
GPE.Data.ECHO_TYPES = ['warrior','mage','shadow','guardian','void'];

GPE.Data.ECHOES = {
  warrior: [
    { id:'echo_w1', name:'Echo of Valor',    type:'warrior', tier:1, bonus:{attack:4,critChance:.02}, desc:'A warrior\'s battle cry echoes within.' },
    { id:'echo_w2', name:'Echo of Conquest', type:'warrior', tier:2, bonus:{attack:9,critChance:.04,critDmg:.15}, desc:'The echo of a hundred victories.' },
    { id:'echo_w3', name:'Echo of Warlords', type:'warrior', tier:3, bonus:{attack:18,critChance:.07,critDmg:.3,speed:10}, desc:'Ancient warlords lend their strength.' },
  ],
  mage: [
    { id:'echo_m1', name:'Echo of Arcane',   type:'mage',    tier:1, bonus:{firePow:8,icePow:8},       desc:'Magic residue of a fallen spellcaster.' },
    { id:'echo_m2', name:'Echo of Flames',   type:'mage',    tier:2, bonus:{firePow:18,lightPow:12},   desc:'The memory of a great pyromancer.' },
    { id:'echo_m3', name:'Echo of the Storm',type:'mage',    tier:3, bonus:{firePow:28,icePow:22,lightPow:22}, desc:'A tempest mage\'s lingering power.' },
  ],
  shadow: [
    { id:'echo_s1', name:'Echo of Stealth',  type:'shadow',  tier:1, bonus:{critChance:.05,speed:10},  desc:'A rogue\'s ghostly whisper.' },
    { id:'echo_s2', name:'Echo of Knives',   type:'shadow',  tier:2, bonus:{critChance:.09,critDmg:.25,speed:18}, desc:'Countless thrown blades echo.' },
    { id:'echo_s3', name:'Echo of the Void Shadow',type:'shadow',tier:3, bonus:{critChance:.14,critDmg:.45,speed:28,defPenetration:.08}, desc:'A master assassin lives on.' },
  ],
  guardian: [
    { id:'echo_g1', name:'Echo of Shield',   type:'guardian',tier:1, bonus:{defense:6,maxHp:20},       desc:'A guardian\'s unwavering will.' },
    { id:'echo_g2', name:'Echo of Fortress', type:'guardian',tier:2, bonus:{defense:14,maxHp:45,damageReduction:.04}, desc:'An impenetrable wall of resolve.' },
    { id:'echo_g3', name:'Echo of the Bulwark',type:'guardian',tier:3,bonus:{defense:24,maxHp:80,damageReduction:.09}, desc:'The last guardian\'s final stand.' },
  ],
  void: [
    { id:'echo_v1', name:'Echo of Darkness', type:'void',    tier:1, bonus:{voidPow:12,defPenetration:.05}, desc:'Void energy coalesces within.' },
    { id:'echo_v2', name:'Echo of Oblivion', type:'void',    tier:2, bonus:{voidPow:22,defPenetration:.10,attack:6}, desc:'The void consumes and empowers.' },
    { id:'echo_v3', name:'Echo of the Primordial',type:'void',tier:3,bonus:{voidPow:38,defPenetration:.18,attack:12,echoAmp:.15}, desc:'Primordial darkness, barely contained.' },
  ],
};

// ── WEAPONS ──────────────────────────────────────────────────
GPE.Data.WEAPON_BASES = [
  { id:'iron_sword',   name:'Iron Sword',     type:'weapon', slot:'weapon', icon:'⚔', biome:'verdant', stats:{attack:8},  desc:'A sturdy iron blade.' },
  { id:'bronze_blade', name:'Bronze Blade',   type:'weapon', slot:'weapon', icon:'⚔', biome:'verdant', stats:{attack:12}, desc:'Bronze alloy sword.' },
  { id:'flame_edge',   name:'Flame Edge',     type:'weapon', slot:'weapon', icon:'🗡', biome:'ashen',   stats:{attack:18,firePow:10}, desc:'A blade that burns.' },
  { id:'frost_glaive', name:'Frost Glaive',   type:'weapon', slot:'weapon', icon:'⚔', biome:'frost',   stats:{attack:22,icePow:12}, desc:'A glaive of eternal ice.' },
  { id:'thunder_axe',  name:'Thunder Axe',    type:'weapon', slot:'weapon', icon:'🪓', biome:'nyzul',   stats:{attack:28,lightPow:15}, desc:'Crackling with electricity.' },
  { id:'void_blade',   name:'Void Reaper',    type:'weapon', slot:'weapon', icon:'⚔', biome:'void',    stats:{attack:38,voidPow:20,defPenetration:.08}, desc:'Forged from pure void energy.' },
  { id:'echo_sword',   name:'Echo Resonator', type:'weapon', slot:'weapon', icon:'✨', biome:'any',     stats:{attack:15,echoAmp:.2}, desc:'Amplifies Echo power.' },
  { id:'twin_daggers', name:'Twin Daggers',   type:'weapon', slot:'weapon', icon:'🗡', biome:'verdant', stats:{attack:9,critChance:.08,speed:10}, desc:'Fast dual blades.' },
  { id:'war_hammer',   name:'War Hammer',     type:'weapon', slot:'weapon', icon:'🔨', biome:'frost',   stats:{attack:35,defense:5}, desc:'Slow but devastating.' },
  { id:'chaos_staff',  name:'Chaos Staff',    type:'weapon', slot:'weapon', icon:'🔮', biome:'void',    stats:{attack:20,firePow:18,icePow:18,lightPow:18,voidPow:18}, desc:'A staff of pure chaos.' },
];

GPE.Data.ARMOR_BASES = [
  { id:'leather_armor',name:'Leather Armor', type:'armor',  slot:'armor',   icon:'👘', biome:'verdant', stats:{defense:4,maxHp:15},  desc:'Basic leather protection.' },
  { id:'chain_mail',   name:'Chain Mail',    type:'armor',  slot:'armor',   icon:'🛡', biome:'verdant', stats:{defense:8,maxHp:25},  desc:'Interlocked metal rings.' },
  { id:'ember_coat',   name:'Ember Coat',    type:'armor',  slot:'armor',   icon:'🧥', biome:'ashen',   stats:{defense:12,maxHp:30,firePow:8}, desc:'Fire-resistant material.' },
  { id:'frost_plate',  name:'Frost Plate',   type:'armor',  slot:'armor',   icon:'🛡', biome:'frost',   stats:{defense:18,maxHp:45,damageReduction:.04}, desc:'Heavy arctic armor.' },
  { id:'storm_shroud', name:'Storm Shroud',  type:'armor',  slot:'armor',   icon:'👘', biome:'nyzul',   stats:{defense:14,maxHp:35,speed:12}, desc:'Woven with lightning.' },
  { id:'void_mantle',  name:'Void Mantle',   type:'armor',  slot:'armor',   icon:'🧥', biome:'void',    stats:{defense:22,maxHp:50,voidPow:15,damageReduction:.07}, desc:'Absorbs void energy.' },
];

GPE.Data.HELMET_BASES = [
  { id:'iron_helm',    name:'Iron Helm',     type:'helmet', slot:'helmet',  icon:'⛑', biome:'verdant', stats:{defense:3,maxHp:10},  desc:'Simple iron headgear.' },
  { id:'mage_hood',    name:'Mage Hood',     type:'helmet', slot:'helmet',  icon:'🎩', biome:'verdant', stats:{defense:2,firePow:6,icePow:6}, desc:'Enhances magical focus.' },
  { id:'flame_crown',  name:'Flame Crown',   type:'helmet', slot:'helmet',  icon:'👑', biome:'ashen',   stats:{defense:6,firePow:14,critChance:.03}, desc:'Crown of fire.' },
  { id:'ice_visor',    name:'Ice Visor',     type:'helmet', slot:'helmet',  icon:'⛑', biome:'frost',   stats:{defense:10,icePow:12,maxHp:20}, desc:'Vision enhanced by ice crystals.' },
  { id:'thunder_helm', name:'Thunder Helm',  type:'helmet', slot:'helmet',  icon:'⛑', biome:'nyzul',   stats:{defense:8,lightPow:16,speed:8}, desc:'Buzzes with electricity.' },
  { id:'void_crown',   name:'Void Crown',    type:'helmet', slot:'helmet',  icon:'👑', biome:'void',    stats:{defense:14,voidPow:22,critChance:.05,echoAmp:.10}, desc:'Dark crown of the void.' },
];

GPE.Data.BOOTS_BASES = [
  { id:'leather_boots',name:'Leather Boots', type:'boots',  slot:'boots',   icon:'👢', biome:'verdant', stats:{speed:10,defense:1},  desc:'Comfortable traveling boots.' },
  { id:'swift_boots',  name:'Swift Boots',   type:'boots',  slot:'boots',   icon:'👟', biome:'verdant', stats:{speed:22,dodgeCdBonus:200}, desc:'Light boots for quick movement.' },
  { id:'ember_treads', name:'Ember Treads',  type:'boots',  slot:'boots',   icon:'👢', biome:'ashen',   stats:{speed:15,firePow:8,defense:4}, desc:'Boots that leave fire trails.' },
  { id:'frost_walkers',name:'Frost Walkers', type:'boots',  slot:'boots',   icon:'👟', biome:'frost',   stats:{speed:12,icePow:10,damageReduction:.03}, desc:'Walk on ice without penalty.' },
  { id:'void_steps',   name:'Void Steps',    type:'boots',  slot:'boots',   icon:'👢', biome:'void',    stats:{speed:20,voidPow:12,dodgeCdBonus:400,defPenetration:.05}, desc:'Steps that phase through reality.' },
];

GPE.Data.ACCESSORY_BASES = [
  { id:'lucky_charm',  name:'Lucky Charm',   type:'accessory',slot:'accessory1',icon:'🍀',biome:'verdant',stats:{critChance:.04,goldFind:.15}, desc:'Brings fortune.' },
  { id:'warriors_ring',name:'Warrior\'s Ring',type:'accessory',slot:'accessory1',icon:'💍',biome:'verdant',stats:{attack:6,critDmg:.2}, desc:'Ring of combat mastery.' },
  { id:'mages_gem',    name:'Mage\'s Gem',   type:'accessory',slot:'accessory1',icon:'💎',biome:'ashen',  stats:{firePow:12,icePow:12,lightPow:8}, desc:'Amplifies all elements.' },
  { id:'echo_crystal', name:'Echo Crystal',  type:'accessory',slot:'accessory1',icon:'✨',biome:'any',    stats:{echoAmp:.2,maxHp:20}, desc:'Pure echo energy.' },
  { id:'void_pendant', name:'Void Pendant',  type:'accessory',slot:'accessory1',icon:'🔮',biome:'void',   stats:{voidPow:20,defPenetration:.08,critChance:.03}, desc:'Dark energy coalesces here.' },
];

GPE.Data.ALL_BASES = [
  ...GPE.Data.WEAPON_BASES, ...GPE.Data.ARMOR_BASES,
  ...GPE.Data.HELMET_BASES, ...GPE.Data.BOOTS_BASES,
  ...GPE.Data.ACCESSORY_BASES
];

// ── CONSUMABLES ──────────────────────────────────────────────
GPE.Data.CONSUMABLES = {
  hp_potion_s:  { id:'hp_potion_s',  name:'Small HP Potion',  icon:'🧪', col:0xff4444, type:'consume', effect:'hp', value:40,  sellPrice:15,  desc:'Restores 40 HP.' },
  hp_potion_m:  { id:'hp_potion_m',  name:'HP Potion',        icon:'🧪', col:0xff2222, type:'consume', effect:'hp', value:100, sellPrice:40,  desc:'Restores 100 HP.' },
  hp_potion_l:  { id:'hp_potion_l',  name:'Large HP Potion',  icon:'🧪', col:0xff0000, type:'consume', effect:'hp', value:250, sellPrice:90,  desc:'Restores 250 HP.' },
  st_potion:    { id:'st_potion',    name:'Stamina Potion',   icon:'🧪', col:0x44ff88, type:'consume', effect:'stamina', value:80, sellPrice:30, desc:'Restores 80 Stamina.' },
  elixir:       { id:'elixir',       name:'Full Elixir',      icon:'⚗',  col:0xffaa00, type:'consume', effect:'full', value:1, sellPrice:200, desc:'Fully restores HP and Stamina.' },
  antidote:     { id:'antidote',     name:'Antidote',         icon:'💊', col:0x88ff44, type:'consume', effect:'cure', value:1,  sellPrice:25,  desc:'Cures poison.' },
};

// ── ENEMY DEFINITIONS ─────────────────────────────────────────
GPE.Data.ENEMIES = {
  // Verdant Forest (biome 1)
  slime:       { id:'slime',       name:'Forest Slime',    biome:'verdant', hp:30,  atk:5,  def:1,  spd:60,  xp:8,   gold:[1,5],  size:20, col:0x44ff44, shape:'circle',  ai:'patrol',  elem:'PHYSICAL', drops:['hp_potion_s'], echoChance:.05, dropChance:.3 },
  forest_wolf: { id:'forest_wolf', name:'Dire Wolf',       biome:'verdant', hp:55,  atk:10, def:3,  spd:110, xp:18,  gold:[3,9],  size:22, col:0x885533, shape:'quad',    ai:'chase',   elem:'PHYSICAL', drops:['hp_potion_s'], echoChance:.08, dropChance:.35 },
  vine_goblin: { id:'vine_goblin', name:'Vine Goblin',     biome:'verdant', hp:40,  atk:8,  def:2,  spd:90,  xp:14,  gold:[4,12], size:18, col:0x448844, shape:'tri',     ai:'chase',   elem:'PHYSICAL', drops:['hp_potion_s'], echoChance:.07, dropChance:.3  },
  tree_ent:    { id:'tree_ent',    name:'Ancient Ent',     biome:'verdant', hp:120, atk:14, def:8,  spd:50,  xp:35,  gold:[8,20], size:32, col:0x336633, shape:'quad',    ai:'patrol',  elem:'PHYSICAL', drops:['hp_potion_m'], echoChance:.15, dropChance:.5  },
  poison_snake:{ id:'poison_snake',name:'Poison Asp',      biome:'verdant', hp:35,  atk:7,  def:1,  spd:100, xp:12,  gold:[2,7],  size:14, col:0x88cc44, shape:'tri',     ai:'chase',   elem:'PHYSICAL', drops:['antidote'],   echoChance:.06, dropChance:.25 },
  // Ashen Desert (biome 2)
  fire_beetle: { id:'fire_beetle', name:'Fire Beetle',     biome:'ashen',   hp:65,  atk:14, def:5,  spd:75,  xp:22,  gold:[5,15], size:22, col:0xff6600, shape:'circle',  ai:'chase',   elem:'FIRE',     drops:['hp_potion_s'], echoChance:.10, dropChance:.35 },
  sand_worm:   { id:'sand_worm',   name:'Sand Worm',       biome:'ashen',   hp:100, atk:18, def:7,  spd:60,  xp:32,  gold:[8,22], size:28, col:0xcc8844, shape:'circle',  ai:'patrol',  elem:'PHYSICAL', drops:['hp_potion_m'], echoChance:.12, dropChance:.4  },
  ember_imp:   { id:'ember_imp',   name:'Ember Imp',       biome:'ashen',   hp:50,  atk:16, def:3,  spd:105, xp:28,  gold:[6,18], size:16, col:0xff4400, shape:'tri',     ai:'ranged',  elem:'FIRE',     drops:['hp_potion_s'], echoChance:.10, dropChance:.3  },
  lava_golem:  { id:'lava_golem',  name:'Lava Golem',      biome:'ashen',   hp:180, atk:22, def:12, spd:45,  xp:55,  gold:[15,35],size:36, col:0xff2200, shape:'quad',    ai:'patrol',  elem:'FIRE',     drops:['hp_potion_m'], echoChance:.20, dropChance:.55 },
  dust_spirit: { id:'dust_spirit', name:'Dust Spirit',     biome:'ashen',   hp:45,  atk:12, def:2,  spd:115, xp:20,  gold:[4,14], size:16, col:0xddbb88, shape:'circle',  ai:'chase',   elem:'PHYSICAL', drops:['antidote'],   echoChance:.08, dropChance:.3  },
  // Frostveil Tundra (biome 3)
  ice_sprite:  { id:'ice_sprite',  name:'Ice Sprite',      biome:'frost',   hp:60,  atk:16, def:6,  spd:90,  xp:30,  gold:[7,18], size:18, col:0x88ddff, shape:'tri',     ai:'ranged',  elem:'ICE',      drops:['hp_potion_s'], echoChance:.12, dropChance:.35 },
  frost_bear:  { id:'frost_bear',  name:'Frost Bear',      biome:'frost',   hp:160, atk:24, def:14, spd:70,  xp:50,  gold:[12,30],size:34, col:0xaaeeff, shape:'quad',    ai:'chase',   elem:'ICE',      drops:['hp_potion_m'], echoChance:.18, dropChance:.5  },
  blizzard_hawk:{ id:'blizzard_hawk',name:'Blizzard Hawk', biome:'frost',   hp:70,  atk:20, def:8,  spd:130, xp:38,  gold:[9,22], size:20, col:0xccffff, shape:'tri',     ai:'chase',   elem:'ICE',      drops:['hp_potion_s'], echoChance:.13, dropChance:.35 },
  ice_titan:   { id:'ice_titan',   name:'Ice Titan',       biome:'frost',   hp:220, atk:28, def:18, spd:50,  xp:70,  gold:[20,45],size:40, col:0x66aacc, shape:'quad',    ai:'patrol',  elem:'ICE',      drops:['hp_potion_l'], echoChance:.25, dropChance:.6  },
  // Sunken City (biome 4)
  water_shade: { id:'water_shade', name:'Water Shade',     biome:'nyzul',   hp:90,  atk:22, def:10, spd:100, xp:45,  gold:[10,25],size:22, col:0x44aaff, shape:'circle',  ai:'chase',   elem:'LIGHTNING',drops:['hp_potion_m'], echoChance:.15, dropChance:.4  },
  sea_guardian:{ id:'sea_guardian',name:'Sea Guardian',    biome:'nyzul',   hp:200, atk:26, def:16, spd:65,  xp:65,  gold:[18,40],size:36, col:0x2288cc, shape:'quad',    ai:'patrol',  elem:'LIGHTNING',drops:['hp_potion_m'], echoChance:.20, dropChance:.55 },
  storm_crab:  { id:'storm_crab',  name:'Storm Crab',      biome:'nyzul',   hp:130, atk:28, def:20, spd:55,  xp:58,  gold:[15,35],size:30, col:0x44ccff, shape:'circle',  ai:'patrol',  elem:'LIGHTNING',drops:['hp_potion_m'], echoChance:.18, dropChance:.45 },
  // Voidscarred Spire (biome 5)
  void_shade:  { id:'void_shade',  name:'Void Shade',      biome:'void',    hp:110, atk:30, def:12, spd:110, xp:60,  gold:[15,35],size:22, col:0xaa44ff, shape:'circle',  ai:'chase',   elem:'VOID',     drops:['hp_potion_l'], echoChance:.22, dropChance:.45 },
  void_knight: { id:'void_knight', name:'Void Knight',     biome:'void',    hp:250, atk:35, def:22, spd:80,  xp:85,  gold:[25,55],size:32, col:0x6600cc, shape:'quad',    ai:'chase',   elem:'VOID',     drops:['hp_potion_l'], echoChance:.28, dropChance:.55 },
  primordial:  { id:'primordial',  name:'Primordial Wisp', biome:'void',    hp:80,  atk:25, def:8,  spd:130, xp:50,  gold:[12,28],size:18, col:0xff44ff, shape:'tri',     ai:'ranged',  elem:'VOID',     drops:['hp_potion_m'], echoChance:.20, dropChance:.4  },
};

// ── BOSS DEFINITIONS ─────────────────────────────────────────
GPE.Data.BOSSES = {
  verdant_lord: {
    id:'verdant_lord', name:'Sylvanos, Silence Lord of the Forest',
    biome:'verdant', hp:800, atk:25, def:12, spd:80, xp:500, gold:[80,120],
    size:48, col:0x228822, elem:'PHYSICAL', phases:3,
    desc:'An ancient forest spirit corrupted by the Silence.',
    drops:['echo_w2','echo_m2','hp_potion_l'],
    phaseThresholds:[0.66, 0.33],
    phaseAbilities:[
      ['slam','vine_trap'],
      ['slam','vine_trap','poison_nova'],
      ['slam','vine_trap','poison_nova','berserk']
    ],
  },
  ashen_lord: {
    id:'ashen_lord', name:'Ignus, Silence Lord of the Desert',
    biome:'ashen', hp:1200, atk:35, def:18, spd:75, xp:800, gold:[120,180],
    size:52, col:0xff4400, elem:'FIRE', phases:3,
    desc:'A volcanic titan burning with Silence fire.',
    drops:['echo_m2','echo_w2','hp_potion_l'],
    phaseThresholds:[0.66, 0.33],
    phaseAbilities:[['fireball','lava_wave'],['fireball','lava_wave','eruption'],['fireball','lava_wave','eruption','inferno']],
  },
  frost_lord: {
    id:'frost_lord', name:'Glacius, Silence Lord of the Tundra',
    biome:'frost', hp:1600, atk:42, def:25, spd:70, xp:1100, gold:[150,220],
    size:56, col:0x88ddff, elem:'ICE', phases:3,
    desc:'A frozen colossus that freezes reality itself.',
    drops:['echo_g2','echo_s2','hp_potion_l'],
    phaseThresholds:[0.66, 0.33],
    phaseAbilities:[['ice_spike','freeze_nova'],['ice_spike','freeze_nova','blizzard'],['ice_spike','freeze_nova','blizzard','absolute_zero']],
  },
  nyzul_lord: {
    id:'nyzul_lord', name:'Voltharax, Silence Lord of the Deep',
    biome:'nyzul', hp:2000, atk:50, def:30, spd:85, xp:1400, gold:[200,280],
    size:60, col:0x4488ff, elem:'LIGHTNING', phases:3,
    desc:'An ancient sea leviathan crackling with silence lightning.',
    drops:['echo_s2','echo_v2','hp_potion_l'],
    phaseThresholds:[0.66, 0.33],
    phaseAbilities:[['thunder_slam','chain_lightning'],['thunder_slam','chain_lightning','storm_surge'],['thunder_slam','chain_lightning','storm_surge','maelstrom']],
  },
  void_lord: {
    id:'void_lord', name:'Nullax, the Primordial Void Core',
    biome:'void', hp:3000, atk:65, def:40, spd:90, xp:2500, gold:[400,600],
    size:72, col:0xaa00ff, elem:'VOID', phases:3,
    desc:'The source of the Silence. Reality frays at its touch.',
    drops:['echo_v3','echo_w3','hp_potion_l'],
    phaseThresholds:[0.66, 0.33],
    phaseAbilities:[['void_burst','reality_tear'],['void_burst','reality_tear','null_field'],['void_burst','reality_tear','null_field','annihilation']],
  },
};

// ── QUESTS ────────────────────────────────────────────────────
GPE.Data.QUESTS = {
  // Main story
  mq01: { id:'mq01', name:'Awakening Echo', type:'main', biome:'verdant',
    desc:'The Verdantreach Forest is falling silent. Find the source of corruption.',
    objectives:[ { type:'kill', target:'vine_goblin', count:5, label:'Defeat 5 Vine Goblins' },
                 { type:'kill', target:'verdant_lord', count:1, label:'Defeat Sylvanos, Silence Lord' } ],
    rewards:{ xp:300, gold:150, item:'echo_w1' }, npcId:'elder_mira' },
  mq02: { id:'mq02', name:'Ashes of Silence', type:'main', biome:'ashen',
    desc:'The desert burns with Silence fire. Vanquish the flame lord.',
    objectives:[ { type:'kill', target:'lava_golem', count:3, label:'Defeat 3 Lava Golems' },
                 { type:'kill', target:'ashen_lord',  count:1, label:'Defeat Ignus, Silence Lord' } ],
    rewards:{ xp:600, gold:280, item:'echo_m1' }, npcId:'desert_sage' },
  mq03: { id:'mq03', name:'The Frozen Silence', type:'main', biome:'frost',
    desc:'The tundra grows colder than death. Shatter the ice lord.',
    objectives:[ { type:'kill', target:'ice_titan',  count:2, label:'Defeat 2 Ice Titans' },
                 { type:'kill', target:'frost_lord',  count:1, label:'Defeat Glacius, Silence Lord' } ],
    rewards:{ xp:900, gold:400, item:'echo_g1' }, npcId:'frost_keeper' },
  mq04: { id:'mq04', name:'Depths of Silence', type:'main', biome:'nyzul',
    desc:'The sunken city awakens in darkness. Dive in and destroy the storm lord.',
    objectives:[ { type:'kill', target:'sea_guardian', count:2, label:'Defeat 2 Sea Guardians' },
                 { type:'kill', target:'nyzul_lord',   count:1, label:'Defeat Voltharax, Silence Lord' } ],
    rewards:{ xp:1300, gold:600, item:'echo_s1' }, npcId:'ocean_oracle' },
  mq05: { id:'mq05', name:'The Final Echo', type:'main', biome:'void',
    desc:'All roads lead to the Voidscarred Spire. End the Silence.',
    objectives:[ { type:'kill', target:'void_knight', count:3, label:'Defeat 3 Void Knights' },
                 { type:'kill', target:'void_lord',   count:1, label:'Defeat Nullax, the Void Core' } ],
    rewards:{ xp:3000, gold:2000, item:'echo_v3' }, npcId:'void_prophet' },
  // Side quests
  sq01: { id:'sq01', name:'Wolf Culling',     type:'side', biome:'verdant',
    desc:'Dire Wolves attack the village nightly.',
    objectives:[{ type:'kill', target:'forest_wolf', count:8, label:'Defeat 8 Dire Wolves' }],
    rewards:{ xp:100, gold:80 }, npcId:'hunter_tom' },
  sq02: { id:'sq02', name:'Herbalist\'s Bane', type:'side', biome:'verdant',
    desc:'Collect Poison Asp venom for the village herbalist.',
    objectives:[{ type:'kill', target:'poison_snake', count:5, label:'Defeat 5 Poison Asps' }],
    rewards:{ xp:80, gold:60, item:'hp_potion_m' }, npcId:'herbalist_yuki' },
  sq03: { id:'sq03', name:'Ember Purge',       type:'side', biome:'ashen',
    desc:'Ember Imps sabotage the desert outpost.',
    objectives:[{ type:'kill', target:'ember_imp', count:10, label:'Defeat 10 Ember Imps' }],
    rewards:{ xp:180, gold:120 }, npcId:'outpost_captain' },
  sq04: { id:'sq04', name:'Frostbite Hunt',    type:'side', biome:'frost',
    desc:'Three Blizzard Hawks stole the tundra clan\'s relics.',
    objectives:[{ type:'kill', target:'blizzard_hawk', count:3, label:'Defeat 3 Blizzard Hawks' }],
    rewards:{ xp:220, gold:160, item:'echo_s1' }, npcId:'clan_elder' },
  sq05: { id:'sq05', name:'Silencing the Shades',type:'side', biome:'void',
    desc:'Void Shades infiltrate all the biomes. Purge them.',
    objectives:[{ type:'kill', target:'void_shade', count:12, label:'Defeat 12 Void Shades' }],
    rewards:{ xp:400, gold:350, item:'echo_v2' }, npcId:'void_prophet' },
};

// ── NPCs & DIALOGUE ───────────────────────────────────────────
GPE.Data.NPCS = {
  elder_mira: { id:'elder_mira', name:'Elder Mira', title:'Village Elder', icon:'👵', questId:'mq01',
    dialogue:[
      { id:'greet', text:'Traveler... you carry the mark of an Echo Knight. Blessed are the Echoes that guided you here.', choices:[
        { text:'What is happening to the forest?', next:'forest_lore' },
        { text:'I accept the quest.',              next:'quest_accept', action:'quest_mq01' },
        { text:'Tell me about Echoes.',            next:'echo_lore' },
        { text:'Goodbye.',                         next:'bye' },
      ]},
      { id:'forest_lore', text:'The Silence spreads from the heart of the Verdantreach. Trees die without sound. Animals freeze mid-breath. Sylvanos, once our forest guardian, has been corrupted. Only an Echo Knight can shatter a Silence Lord.', choices:[
        { text:'I will help.', next:'quest_accept', action:'quest_mq01' },
        { text:'Back.',        next:'greet' },
      ]},
      { id:'echo_lore', text:'Echoes are fragments of fallen warriors\' souls, preserved in their Gear. When you equip an Echo, their strength flows into you. Combine Echoes of the same type to unlock terrifying power.', choices:[
        { text:'Fascinating. Tell me about the Silence.', next:'forest_lore' },
        { text:'Back.', next:'greet' },
      ]},
      { id:'quest_accept', text:'Bless you, Echo Knight. Defeat the Vine Goblins spreading the corruption, then confront Sylvanos himself. The forest\'s soul depends on you.', choices:[
        { text:'I will not fail.', next:'bye' },
      ]},
      { id:'bye', text:'May your Echoes guide you true, brave one.', choices:[] },
    ]
  },
  hunter_tom: { id:'hunter_tom', name:'Hunter Tom', title:'Verdant Hunter', icon:'🏹', questId:'sq01',
    dialogue:[
      { id:'greet', text:'Thank the stars you\'re here! Dire Wolves have been destroying our livestock. Eight of the big ones prowl east of the village.', choices:[
        { text:'I\'ll take care of them.', next:'accept', action:'quest_sq01' },
        { text:'Reward?',                  next:'reward_info' },
        { text:'Not interested.',          next:'bye' },
      ]},
      { id:'reward_info', text:'I\'ll share what gold I have saved. It\'s not much, but it\'s honest work.', choices:[
        { text:'Deal. I\'ll do it.', next:'accept', action:'quest_sq01' },
        { text:'Back.',              next:'greet' },
      ]},
      { id:'accept', text:'You\'re a lifesaver. Watch their bite — they go for the legs first.', choices:[
        { text:'Got it.', next:'bye' },
      ]},
      { id:'bye', text:'Stay sharp out there!', choices:[] },
    ]
  },
  herbalist_yuki: { id:'herbalist_yuki', name:'Yuki the Herbalist', title:'Village Healer', icon:'🧑‍⚕️', questId:'sq02',
    dialogue:[
      { id:'greet', text:'Oh! You look capable. I need Poison Asp venom to craft antidotes — we\'re running dry. The snakes nest in the old tree stumps to the south.', choices:[
        { text:'I\'ll gather the venom.', next:'accept', action:'quest_sq02' },
        { text:'Dangerous work.',         next:'more_info' },
        { text:'Not now.',                next:'bye' },
      ]},
      { id:'more_info', text:'Indeed, but if you dodge quickly you can avoid most bites. I\'ll have a potion ready as thanks.', choices:[
        { text:'I\'ll do it.', next:'accept', action:'quest_sq02' },
        { text:'Back.',        next:'greet' },
      ]},
      { id:'accept', text:'Thank you so much! Be careful out there — and if you get bitten, come see me immediately!', choices:[
        { text:'Will do.', next:'bye' },
      ]},
      { id:'bye', text:'Good luck!', choices:[] },
    ]
  },
  desert_sage: { id:'desert_sage', name:'Desert Sage Kareem', title:'Ashen Oracle', icon:'🧙', questId:'mq02',
    dialogue:[
      { id:'greet', text:'The sands whisper of your coming, Echo Knight. The Silence has turned the desert\'s fire against us. Ignus burns without warmth.', choices:[
        { text:'How do I stop him?',  next:'boss_info' },
        { text:'Accept the quest.',   next:'accept', action:'quest_mq02' },
        { text:'Later.',              next:'bye' },
      ]},
      { id:'boss_info', text:'Ignus dwells in the Volcanic Core at the desert\'s heart. Weaken him by defeating his Lava Golem servants first — they channel his power. Then strike at Ignus himself.', choices:[
        { text:'I\'m ready.', next:'accept', action:'quest_mq02' },
        { text:'Back.',       next:'greet' },
      ]},
      { id:'accept', text:'Take this knowledge with you: Fire resists Ice but yields to Lightning. Your element choices matter greatly against Ignus.', choices:[
        { text:'Understood.', next:'bye' },
      ]},
      { id:'bye', text:'The sands preserve your footsteps, warrior.', choices:[] },
    ]
  },
  shopkeeper: { id:'shopkeeper', name:'Merchant Guild', title:'Equipment Shop', icon:'🛒', questId:null,
    dialogue:[
      { id:'greet', text:'Welcome, traveler! I deal in the finest Gear in the land. What can I get for you?', choices:[
        { text:'[OPEN SHOP]',    next:'bye', action:'open_shop' },
        { text:'Just browsing.', next:'bye' },
      ]},
      { id:'bye', text:'Come back anytime! And stay safe out there!', choices:[] },
    ]
  },
  void_prophet: { id:'void_prophet', name:'The Void Prophet', title:'Last of the Echo Seers', icon:'🔮', questId:'mq05',
    dialogue:[
      { id:'greet', text:'I have waited... eons... for you, Echo Knight. The Void Core stirs. Four lords have fallen, yet the Silence only grows. The source... Nullax... must be destroyed.', choices:[
        { text:'Tell me about Nullax.',         next:'boss_lore' },
        { text:'I\'m ready to face the Void.',  next:'accept', action:'quest_mq05' },
        { text:'What awaits beyond the Spire?', next:'beyond' },
      ]},
      { id:'boss_lore', text:'Nullax is not a being — it is a concept made flesh. The concept of Silence. To destroy it, you must channel the Echoes of all fallen warriors into a single, perfect strike.', choices:[
        { text:'How do I prepare?',  next:'prepare' },
        { text:'Back.',              next:'greet' },
      ]},
      { id:'prepare', text:'Max out your Echo equipment. Unlock the set bonuses. And above all — trust the Echoes within your Gear. They chose you for a reason.', choices:[
        { text:'I am ready.', next:'accept', action:'quest_mq05' },
        { text:'Back.',       next:'greet' },
      ]},
      { id:'beyond', text:'If you succeed... silence becomes sound again. Color returns. The Echoes are... freed. And perhaps you too will become an Echo, guiding the next Knight.', choices:[
        { text:'That\'s beautiful.', next:'accept', action:'quest_mq05' },
        { text:'Back.',              next:'greet' },
      ]},
      { id:'accept', text:'Then go. The Echoes of every warrior who ever fell... they march with you now. Make their sacrifice mean something.', choices:[
        { text:'I will end this.', next:'bye' },
      ]},
      { id:'bye', text:'...go now. The Void waits.', choices:[] },
    ]
  },
};

// ── SHOP INVENTORIES ──────────────────────────────────────────
GPE.Data.SHOPS = {
  verdant_shop: {
    weapons:    ['iron_sword','twin_daggers','bronze_blade'],
    armor:      ['leather_armor','chain_mail'],
    helmets:    ['iron_helm','mage_hood'],
    boots:      ['leather_boots','swift_boots'],
    consumables:['hp_potion_s','hp_potion_m','st_potion','antidote'],
    echoes:     ['echo_w1','echo_m1','echo_s1'],
  },
  ashen_shop: {
    weapons:    ['flame_edge','echo_sword'],
    armor:      ['ember_coat'],
    helmets:    ['flame_crown'],
    boots:      ['ember_treads'],
    consumables:['hp_potion_s','hp_potion_m','hp_potion_l','st_potion','antidote'],
    echoes:     ['echo_w1','echo_m1','echo_g1','echo_s1'],
  },
  void_shop: {
    weapons:    ['void_blade','chaos_staff','war_hammer'],
    armor:      ['void_mantle'],
    helmets:    ['void_crown'],
    boots:      ['void_steps'],
    consumables:['hp_potion_m','hp_potion_l','elixir'],
    echoes:     ['echo_v1','echo_v2','echo_w2','echo_m2'],
  },
};

// ── ACHIEVEMENTS ──────────────────────────────────────────────
GPE.Data.ACHIEVEMENTS = [
  { id:'first_blood',    name:'First Blood',       desc:'Kill your first enemy.',                          icon:'🩸' },
  { id:'level_10',       name:'Seasoned Knight',   desc:'Reach Level 10.',                                 icon:'⬆' },
  { id:'level_25',       name:'Veteran Echo',      desc:'Reach Level 25.',                                 icon:'⭐' },
  { id:'level_50',       name:'Legendary Echo',    desc:'Reach Level 50.',                                 icon:'🌟' },
  { id:'boss_1',         name:'Verdant Slayer',    desc:'Defeat Sylvanos the Silence Lord.',               icon:'🌿' },
  { id:'boss_2',         name:'Desert Conqueror',  desc:'Defeat Ignus the Silence Lord.',                  icon:'🔥' },
  { id:'boss_3',         name:'Frost Breaker',     desc:'Defeat Glacius the Silence Lord.',                icon:'❄' },
  { id:'boss_4',         name:'Deep Diver',        desc:'Defeat Voltharax the Silence Lord.',              icon:'🌊' },
  { id:'boss_5',         name:'Void Slayer',       desc:'Defeat Nullax the Void Core.',                    icon:'◉' },
  { id:'echo_set_2',     name:'Echo Pair',         desc:'Activate a 2-piece Echo set bonus.',              icon:'✨' },
  { id:'echo_set_4',     name:'Echo Quartet',      desc:'Activate a 4-piece Echo set bonus.',              icon:'💎' },
  { id:'echo_set_6',     name:'Echo Master',       desc:'Activate a 6-piece Echo set bonus.',              icon:'👑' },
  { id:'echo_collector', name:'Echo Collector',    desc:'Collect 10 different Echoes.',                    icon:'🏆' },
  { id:'kill_100',       name:'Centurion',         desc:'Kill 100 enemies total.',                         icon:'⚔' },
  { id:'kill_500',       name:'Warmonger',         desc:'Kill 500 enemies total.',                         icon:'💀' },
  { id:'gold_1000',      name:'Gold Hoarder',      desc:'Accumulate 1000 gold.',                           icon:'💰' },
  { id:'crit_chain',     name:'Critical Maestro',  desc:'Land 3 consecutive critical hits.',               icon:'💥' },
  { id:'no_potion_boss', name:'Untouchable',       desc:'Defeat a boss without using potions.',            icon:'🛡' },
  { id:'all_quests',     name:'Quest Champion',    desc:'Complete all side quests.',                       icon:'📜' },
  { id:'all_bosses',     name:'Silence Breaker',   desc:'Defeat all 5 Silence Lords.',                     icon:'🌈' },
];

// ── ITEM PRICING ─────────────────────────────────────────────
GPE.Data.RARITY_PRICE_MULT = { COMMON:1, UNCOMMON:2.5, RARE:5, EPIC:12, LEGENDARY:30 };

GPE.Data.getItemPrice = function(item) {
  const base = item.stats ? Object.values(item.stats).reduce((s,v)=>s+Math.abs(v),0)*8 : 20;
  const mult = GPE.Data.RARITY_PRICE_MULT[item.rarity?.id || 'COMMON'] || 1;
  return Math.round(base * mult * GPE.rand.float(.8, 1.2));
};

console.log('[GameData] Loaded');
