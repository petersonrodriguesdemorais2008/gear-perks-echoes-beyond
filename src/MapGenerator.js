/* ═══════════════════════════════════════════════════════
   MapGenerator.js — Procedural Tile Map Data Generator
   ═══════════════════════════════════════════════════════ */
'use strict';

GPE.MapGen = {

  // Map IDs per biome
  MAPS: {
    verdant:['verdant_town','verdant_1','verdant_2','verdant_3'],
    ashen:  ['ashen_town','ashen_1','ashen_2','ashen_3'],
    frost:  ['frost_town','frost_1','frost_2','frost_3'],
    nyzul:  ['nyzul_town','nyzul_1','nyzul_2','nyzul_3'],
    void:   ['void_spire','void_1','void_2','void_3'],
  },

  // Tile type constants
  T: {
    EMPTY:0, FLOOR:1, WALL:2, WATER:3,
    DOOR:4, CHEST:5, WAYPOINT:6, NPC:7, BOSS:8, EXIT:9
  },

  /**
   * Generate map data for a given mapId.
   * @returns {{ mapId, biome, w, h, layers, objects, exits, spawnPoint }}
   */
  generate(mapId) {
    const biome = this._biomeOf(mapId);
    const isTown = mapId.includes('_town') || mapId.includes('_spire');
    if (isTown) return this._genTown(mapId, biome);
    return this._genWild(mapId, biome);
  },

  _biomeOf(mapId) {
    for (const [biome, maps] of Object.entries(this.MAPS)) {
      if (maps.includes(mapId)) return biome;
    }
    return 'verdant';
  },

  // ── TOWN MAP ─────────────────────────────────────────────────
  _genTown(mapId, biome) {
    const W = GPE.MAP_W, H = GPE.MAP_H;
    const T = this.T;
    const floor = Array.from({length:H}, ()=>new Array(W).fill(T.FLOOR));
    const walls = Array.from({length:H}, ()=>new Array(W).fill(T.EMPTY));
    const objs   = [];

    // Outer walls
    for (let x=0;x<W;x++) { walls[0][x]=T.WALL; walls[H-1][x]=T.WALL; }
    for (let y=0;y<H;y++) { walls[y][0]=T.WALL; walls[y][W-1]=T.WALL; }

    // Central plaza
    const cx=Math.floor(W/2), cy=Math.floor(H/2);

    // Place buildings
    this._placeBuilding(walls, 5,  5,  14, 10);   // NPC building
    this._placeBuilding(walls, W-20,5, 14, 10);   // Shop
    this._placeBuilding(walls, 5,  H-18,14,10);   // Inn
    this._placeBuilding(walls, W-20,H-18,14,10);  // Quest building

    // Waypoint
    objs.push({ type:'waypoint', x:cx, y:cy, id:mapId+'_wp' });

    // NPCs
    const npcDefs = {
      verdant: ['elder_mira','hunter_tom','herbalist_yuki','shopkeeper'],
      ashen:   ['desert_sage','outpost_captain','shopkeeper'],
      frost:   ['frost_keeper','clan_elder','shopkeeper'],
      nyzul:   ['ocean_oracle','shopkeeper'],
      void:    ['void_prophet','shopkeeper'],
    };
    const npcs = npcDefs[biome] || ['shopkeeper'];
    const npcPositions = [{x:8,y:8},{x:W-14,y:8},{x:8,y:H-12},{x:W-14,y:H-12}];
    npcs.forEach((nid,i)=>{
      if (i<npcPositions.length) objs.push({ type:'npc', npcId:nid, ...npcPositions[i] });
    });

    // Exits to wilds
    const wildMap = this.MAPS[biome][1];
    objs.push({ type:'exit', targetMap:wildMap, x:cx, y:H-3, targetX:cx, targetY:5 });

    // Chests (2 per town)
    objs.push({ type:'chest', x:10, y:H-10, loot:'town_chest' });
    objs.push({ type:'chest', x:W-12, y:cy+4, loot:'town_chest' });

    // Decorative "trees" or pillars
    for (let i=0;i<8;i++){
      const px=GPE.rand.int(3,W-4), py=GPE.rand.int(3,H-4);
      if (!walls[py][px] && Math.abs(px-cx)>4 && Math.abs(py-cy)>4) {
        walls[py][px] = T.WALL;
      }
    }

    return {
      mapId, biome, w:W, h:H, isTown:true,
      layers:{ floor, walls },
      objects: objs,
      spawnPoint:{ x:cx, y:cy+3 },
      exits: objs.filter(o=>o.type==='exit'),
      enemyDefs: [],
    };
  },

  _placeBuilding(walls, x, y, w, h) {
    for (let cy=y;cy<y+h;cy++) for (let cx=x;cx<x+w;cx++) {
      if (cy<0||cy>=GPE.MAP_H||cx<0||cx>=GPE.MAP_W) continue;
      if (cy===y||cy===y+h-1||cx===x||cx===x+w-1) {
        // Door in center of south wall
        if (cy===y+h-1 && cx===x+Math.floor(w/2)) walls[cy][cx]=0; // door hole
        else walls[cy][cx]=this.T.WALL;
      }
    }
  },

  // ── WILD MAP ─────────────────────────────────────────────────
  _genWild(mapId, biome) {
    const W = GPE.MAP_W, H = GPE.MAP_H;
    const T = this.T;
    const floor = Array.from({length:H}, ()=>new Array(W).fill(T.FLOOR));
    const walls  = Array.from({length:H}, ()=>new Array(W).fill(T.EMPTY));
    const objs   = [];

    // Outer walls
    for (let x=0;x<W;x++) { walls[0][x]=T.WALL; walls[H-1][x]=T.WALL; }
    for (let y=0;y<H;y++) { walls[y][0]=T.WALL; walls[y][W-1]=T.WALL; }

    // Random rooms / obstacles
    const roomCount = GPE.rand.int(4,9);
    for (let r=0;r<roomCount;r++) {
      const rx=GPE.rand.int(4,W-16), ry=GPE.rand.int(4,H-12);
      const rw=GPE.rand.int(5,12),   rh=GPE.rand.int(4,9);
      this._placeBuilding(walls, rx, ry, rw, rh);
    }

    // Scattered walls (trees, rocks, etc.)
    for (let i=0;i<GPE.rand.int(20,40);i++){
      const wx=GPE.rand.int(2,W-3), wy=GPE.rand.int(2,H-3);
      if (!walls[wy][wx]) walls[wy][wx]=T.WALL;
    }

    // Special: nyzul gets water patches
    if (biome==='nyzul') {
      for (let i=0;i<8;i++){
        const wx=GPE.rand.int(4,W-8), wy=GPE.rand.int(4,H-8);
        for (let dy=0;dy<3;dy++) for (let dx=0;dx<4;dx++){
          if (wy+dy>0&&wy+dy<H-1&&wx+dx>0&&wx+dx<W-1&&!walls[wy+dy][wx+dx])
            floor[wy+dy][wx+dx]=T.WATER;
        }
      }
    }

    // Exits: back to town + forward
    const townMap = this.MAPS[biome][0];
    const idx = this.MAPS[biome].indexOf(mapId);
    objs.push({ type:'exit', targetMap:townMap, x:Math.floor(W/2), y:H-2, targetX:Math.floor(W/2), targetY:H-6 });

    if (idx < this.MAPS[biome].length-1) {
      const nextMap = this.MAPS[biome][idx+1];
      objs.push({ type:'exit', targetMap:nextMap, x:Math.floor(W/2), y:2, targetX:Math.floor(W/2), targetY:6 });
    } else {
      // Last wild map: boss spawn
      objs.push({ type:'boss', bossId: this._bossForBiome(biome), x:Math.floor(W/2), y:Math.floor(H/3) });
    }

    // Chests
    const chestCount = GPE.rand.int(1,4);
    for (let c=0;c<chestCount;c++){
      let cx,cy; let tries=0;
      do { cx=GPE.rand.int(3,W-4); cy=GPE.rand.int(3,H-4); tries++; } while(walls[cy][cx] && tries<20);
      if (!walls[cy][cx]) objs.push({ type:'chest', x:cx, y:cy, loot:'wild_chest' });
    }

    // Enemy spawn zones
    const enemyList = Object.values(GPE.Data.ENEMIES).filter(e=>e.biome===biome);
    const enemyDefs = [];
    const enemyCount = GPE.rand.int(10,20);
    for (let i=0;i<enemyCount;i++){
      const def = GPE.rand.pick(enemyList);
      let ex,ey; let tries=0;
      do { ex=GPE.rand.int(3,W-4); ey=GPE.rand.int(3,H-4); tries++; } while(walls[ey][ex] && tries<30);
      if (!walls[ey][ex]) enemyDefs.push({ defId:def.id, x:ex, y:ey });
    }

    return {
      mapId, biome, w:W, h:H, isTown:false,
      layers:{ floor, walls },
      objects: objs,
      spawnPoint:{ x:Math.floor(W/2), y:Math.floor(H*2/3) },
      exits: objs.filter(o=>o.type==='exit'),
      enemyDefs,
    };
  },

  _bossForBiome(biome) {
    const map = { verdant:'verdant_lord',ashen:'ashen_lord',frost:'frost_lord',nyzul:'nyzul_lord',void:'void_lord' };
    return map[biome] || 'verdant_lord';
  },
};
