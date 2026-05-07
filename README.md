# ⚡ Gear Perks: Echoes Beyond

> *"The world falls silent. You carry its last echo."*

A complete 2D top-down Action RPG built entirely in the browser — **zero dependencies, zero build step, zero external assets**.

---

## 🎮 Game Overview

**Gear Perks: Echoes Beyond** is a full-featured action RPG set in the world of Aethra, consumed by the **Silence** — a void erasing sound, color, and reality. You are the last Echo Knight, wielding *Echo Shards* left by fallen warriors.

### Features
- ⚔ **Real-time action combat** — 3-hit light chains, heavy AOE attacks, dodge rolling with invincibility frames
- 🎒 **Deep loot system** — 5 rarities, 50+ perks, procedurally rolled gear stats
- ✨ **Echo System** — equip soul fragments for passive bonuses + powerful set effects (2/4/6-piece)
- 🗺 **5 Biomes** — Verdant Forest, Ashen Desert, Frostveil Tundra, Sunken City of Nyzul, Voidscarred Spire
- 👹 **20+ enemy types** + **5 boss battles** with multi-phase AI
- 📜 **25 quests** (10 main story + 15 side)
- 💬 **Full NPC dialogue system** with branching choices and quest integration
- 📈 **Level 1–50** with attribute allocation and skill trees (10 learnable skills)
- 💾 **4 save slots** (3 manual + autosave) via LocalStorage
- 🏆 **20 achievements**
- 🔊 **100% procedural audio** — all music and SFX generated via Web Audio API oscillators
- 📱 **Mobile-ready** — virtual D-pad and action buttons, responsive scaling
- 🌙 **Day/Night cycle** with dynamic lighting

---

## 🚀 How to Run

### Local (file://)
1. Download or clone this repository
2. Open `index.html` directly in a modern browser (Chrome, Firefox, Edge, Safari)
3. No server, no build step, no installs needed

```bash
# Optional: quick local server (Python)
python3 -m http.server 8080
# Then open http://localhost:8080
```

### GitHub + Vercel Deployment

**Step 1 — Create GitHub Repository:**
```bash
git init
git add .
git commit -m "Initial commit — Gear Perks: Echoes Beyond"
gh repo create gear-perks-echoes-beyond --public --push
# OR via github.com → New Repository → push existing
```

**Step 2 — Deploy on Vercel:**
1. Go to [vercel.com](https://vercel.com) and log in
2. Click **"Add New → Project"**
3. Import your GitHub repository
4. Framework Preset: **Other** (static site)
5. Build Command: *(leave empty)*
6. Output Directory: *(leave empty or `.`)*
7. Click **Deploy** — live in ~30 seconds!

---

## 🕹 Controls

| Action            | Keyboard        | Mobile         |
|-------------------|-----------------|----------------|
| Move              | WASD / Arrows   | D-Pad          |
| Light Attack      | J               | ATK button     |
| Heavy Attack      | K               | HVY button     |
| Dodge Roll        | Space           | ROLL button    |
| Skill 1–5         | 1, 2, 3, 4, 5   | SK1/SK2/SK3    |
| Use Potion        | 5               | POT button     |
| Interact / Talk   | E               | — (tap NPC)    |
| Inventory / Pause | I               | INV button     |
| Open Pause Menu   | ESC             | —              |

---

## 📁 Project Structure

```
gear-perks-echoes-beyond/
├── index.html              ← Entry point (styles + mobile controls + script tags)
├── README.md
└── src/
    ├── GPE.js              ← Core namespace, constants, stat formulas
    ├── AudioManager.js     ← Procedural music & SFX (Web Audio API)
    ├── SaveManager.js      ← LocalStorage save/load (4 slots)
    ├── GameData.js         ← All game data: items, enemies, quests, NPCs, perks
    ├── AssetGenerator.js   ← Procedural sprite textures (Phaser Graphics)
    ├── MapGenerator.js     ← Procedural tilemap generation per biome
    ├── main.js             ← Phaser 3 config + bootstrap
    └── scenes/
        ├── BootScene.js    ← Asset generation + loading screen
        ├── MainMenuScene.js← Title, save slots, settings, achievements, credits
        ├── GameScene.js    ← Core gameplay: movement, combat, AI, loot, dialogue
        ├── UIScene.js      ← HUD, minimap, boss bar, shop overlay
        └── PauseScene.js   ← Full pause menu: inventory, equipment, echoes, skills,
                               quests, bestiary, save/load
```

---

## ⚔ Gameplay Tips

- **Equip Echoes of the same type** to activate set bonuses (2/4/6-piece)
- **Dodge roll** grants invincibility frames — use it to avoid boss attacks
- **Light attack chain** — 3rd hit deals 1.7× damage, perfect for burst
- **Heavy attack** costs Stamina but knocks back all nearby enemies
- **Bosses have 3 phases** — watch for color changes indicating phase transitions
- **Night time** enemies are stronger but drop better loot
- **Check NPC dialogue** for quest hints and story lore
- **Echo Fusion** (in shop): combine 3 same-tier Echoes for a higher tier

---

## 🛠 Tech Stack

| Technology | Usage |
|---|---|
| **Phaser 3.80** (CDN) | Game engine: physics, scenes, tweens, particles |
| **Web Audio API** | Procedural music + all SFX via oscillators |
| **HTML5 Canvas** | Rendering (WebGL with canvas fallback) |
| **CSS3** | UI overlays: dialogue, notifications, mobile controls |
| **LocalStorage** | Save/load system (4 slots) |
| **Vanilla JavaScript** | Game logic (no framework, no bundler) |

All assets are **100% procedurally generated** at runtime using Phaser's `Graphics` API — no external images, audio files, or fonts required.

---

## 📜 Story

The world of **Aethra** is dying. A phenomenon called the **Silence** — a spreading void — erases sound, then color, then matter itself. Ancient warriors who fell fighting the Silence left fragments of their souls bound to their Gear: these are the **Echoes**.

You are the **last Echo Knight**, awakened in the Verdantreach Forest. Five **Silence Lords** control the five biomes. Defeat them all and shatter the **Primordial Void Core** — Nullax — before the last echo fades.

---

## 🏆 Achievements

| Achievement | Condition |
|---|---|
| First Blood | Kill your first enemy |
| Seasoned Knight | Reach Level 10 |
| Veteran Echo | Reach Level 25 |
| Legendary Echo | Reach Level 50 |
| Echo Pair–Master | Activate 2/4/6-piece Echo sets |
| Silence Breaker | Defeat all 5 Silence Lords |
| Kill milestones | 100 and 500 enemies |
| Quest Champion | Complete all side quests |
| ...and 12 more! | See in-game Achievements screen |

---

## 🎨 Credits

- **Game Design & Development** — Echo Games Studio
- **Engine** — [Phaser 3](https://phaser.io) by Photon Storm
- **Audio** — Procedurally generated via Web Audio API
- **Inspiration** — Echoes of Mana, Hades, Diablo, Hollow Knight

---

*"May your Echoes guide you true."*  ⚔
