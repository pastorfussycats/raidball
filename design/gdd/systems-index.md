# Systems Index: Generational Wealth

> **Status**: Approved
> **Created**: 2026-03-23
> **Last Updated**: 2026-03-23
> **Source Concept**: design/gdd/game-concept.md

---

## Overview

Generational Wealth is a bullet heaven / auto-shooter requiring 31 interconnected
systems spanning core engine foundations, 7 gameplay systems, 4 progression systems,
2 economy systems, persistence, 6 UI/presentation systems, 2 metagame feature
systems, and audio. The core loop (move → auto-fire → kill → collect DNA → level up
→ choose upgrade → survive → bank cash) drives system priority: anything the core
loop touches is MVP, anything that wraps it in polish is Vertical Slice, and
metagame retention hooks are Alpha.

The balance bible (`design/gdd/balance-system.md`) provides the mathematical
foundation connecting heroes, weapons, abilities, mobs, and wave scaling. Individual
system GDDs define behavior and implementation; the balance system defines the
numbers those behaviors use.

---

## Systems Enumeration

| # | System Name | Category | Priority | Status | Design Doc | Depends On |
|---|-------------|----------|----------|--------|------------|------------|
| 1 | Game Loop & Ticker | Core | MVP | Designed | design/gdd/game-loop-ticker.md | None |
| 2 | Input System | Core | MVP | Designed | design/gdd/input-system.md | None |
| 3 | Object Pool | Core | MVP | Designed | design/gdd/object-pool.md | None |
| 4 | Config Loader | Core | MVP | Designed | design/gdd/config-loader.md | None |
| 5 | Scene Manager | Core | MVP | Designed | design/gdd/scene-manager.md | None |
| 6 | Isometric Renderer | Core | MVP | Designed | design/gdd/isometric-renderer.md | Game Loop, Object Pool |
| 7 | Camera & Viewport | Core | MVP | Designed | design/gdd/camera-viewport.md | Game Loop, Isometric Renderer |
| 8 | Spatial Hash / Collision | Core | MVP | Designed | design/gdd/spatial-hash-collision.md | Game Loop, Object Pool |
| 9 | Audio Manager | Core | V. Slice | Not Started | — | Game Loop, Config Loader |
| 10 | Hero System | Gameplay | MVP | Designed | design/gdd/hero-system.md | Input, Spatial Hash, Iso Renderer, Config Loader |
| 11 | Damage System | Gameplay | MVP | Designed | design/gdd/damage-system.md | Config Loader |
| 12 | Weapon System | Gameplay | MVP | Designed | design/gdd/weapon-system.md | Hero, Damage, Object Pool, Spatial Hash, Config Loader |
| 13 | Enemy AI System | Gameplay | MVP | Designed | design/gdd/enemy-ai-system.md | Spatial Hash, Object Pool, Iso Renderer, Config Loader |
| 14 | Ability System | Gameplay | MVP | Designed | design/gdd/ability-system.md | Hero, Damage, Config Loader |
| 15 | Wave Spawner | Gameplay | MVP | Designed | design/gdd/wave-spawner.md | Enemy AI, Object Pool, Game Loop, Config Loader |
| 16 | Loot & Pickup System | Economy | MVP | Designed | design/gdd/loot-pickup-system.md | Object Pool, Spatial Hash, Hero, Config Loader |
| 17 | Breakable System | Economy | V. Slice | Not Started | — | Spatial Hash, Loot & Pickup, Iso Renderer, Config Loader |
| 18 | Evolution System | Gameplay | V. Slice | Partial (weapons.md) | — | Weapon, Ability, Config Loader |
| 19 | XP & Level System | Progression | MVP | Designed | design/gdd/xp-level-system.md | Loot & Pickup, Hero, Config Loader |
| 20 | Choice Matrix | Progression | MVP | Designed | design/gdd/choice-matrix.md | XP & Level, Weapon, Ability, Evolution, Config Loader |
| 21 | Meta Progression | Progression | V. Slice | Partial (balance-system.md) | — | Save System, Hero, Config Loader |
| 22 | Unlock / Pool Expansion | Progression | Alpha | Not Started | — | Meta Progression, Choice Matrix, Save System |
| 23 | Save System | Persistence | V. Slice | Not Started | — | Config Loader |
| 24 | HUD | UI | MVP | Designed | design/gdd/hud.md | Hero, Weapon, Ability, XP & Level, Game Loop |
| 25 | Choice Matrix UI | UI | MVP | Designed | design/gdd/choice-matrix-ui.md | Choice Matrix |
| 26 | Minimap | UI | V. Slice | Not Started | — | Camera, Hero, Enemy AI, Collectible System |
| 27 | Announcer Host | UI | V. Slice | Designed | design/gdd/announcer-hosts.md | Wave Spawner, Hero, HUD, Config Loader |
| 28 | Menu System / Hub | UI | V. Slice | Not Started | — | Scene Manager, Save System, Meta Progression |
| 29 | Loot Drop VFX | UI | V. Slice | Not Started | — | Loot & Pickup, Object Pool |
| 30 | Collectible System | Feature | Alpha | Not Started | — | Wave Spawner, Minimap, Loot & Pickup, Save System, Config Loader |
| 31 | Achievement System | Feature | Alpha | Not Started | — | Save System, all gameplay systems (event listener) |

---

## Categories

| Category | Description | Systems |
|----------|-------------|---------|
| **Core** | Foundation systems everything depends on | Game Loop, Input, Object Pool, Config Loader, Scene Manager, Iso Renderer, Camera, Spatial Hash, Audio Manager |
| **Gameplay** | Systems that make the game fun | Hero, Damage, Weapon, Enemy AI, Ability, Wave Spawner, Evolution |
| **Progression** | How the player grows within and across runs | XP & Level, Choice Matrix, Meta Progression, Unlock / Pool Expansion |
| **Economy** | Resource creation and consumption | Loot & Pickup, Breakable |
| **Persistence** | Save state and continuity | Save System |
| **UI** | Player-facing information and menus | HUD, Choice Matrix UI, Minimap, Announcer Host, Menu System / Hub, Loot Drop VFX |
| **Feature** | Metagame retention hooks | Collectible System, Achievement System |

---

## Priority Tiers

| Tier | Definition | Systems Count | Target Milestone |
|------|------------|---------------|------------------|
| **MVP** | Core loop functional: move, shoot, kill, collect, level up, choose, survive. One hero (Earl), one level (Boomer), basic UI. | 19 | First Playable |
| **Vertical Slice** | One complete, polished level. Save/load, meta shop, announcer, minimap, audio, breakables, evolutions, loot juice. | 9 | Vertical Slice / Demo |
| **Alpha** | Collectibles, achievements, pool expansion for 20-30 heroes. All metagame hooks. | 3 | Alpha |

---

## Dependency Map

### Foundation Layer (no dependencies)

1. **Game Loop & Ticker** — PixiJS Ticker wrapper. Delta time, pause/resume. Everything runs on this.
2. **Input System** — Keyboard + touch input for hero movement. Can't test anything without it.
3. **Object Pool** — Reusable entity pools. Non-negotiable for bullet heaven performance at 2000+ sprites.
4. **Config Loader** — Reads JSON from `public/data/`. All balance values are data-driven.
5. **Scene Manager** — State machine for game screens. Menu → select → gameplay → results → hub.

### Core Layer (depends on Foundation)

1. **Isometric Renderer** — depends on: Game Loop, Object Pool. Tile rendering, Y-sort depth, sprite layers.
2. **Camera & Viewport** — depends on: Game Loop, Isometric Renderer. Follow player, viewport culling.
3. **Spatial Hash / Collision** — depends on: Game Loop, Object Pool. Broadphase grid for all interactions.
4. **Audio Manager** — depends on: Game Loop, Config Loader. Howler.js wrapper. Music, SFX, voice blips.

### Gameplay Layer (depends on Core)

1. **Hero System** — depends on: Input, Spatial Hash, Iso Renderer, Config Loader. Player entity with stats.
2. **Damage System** — depends on: Config Loader. Pure math module. Formula chain for all combat.
3. **Weapon System** — depends on: Hero, Damage, Object Pool, Spatial Hash, Config Loader. 16 weapons, 6 archetypes.
4. **Enemy AI System** — depends on: Spatial Hash, Object Pool, Iso Renderer, Config Loader. 6 mob behaviors.
5. **Ability System** — depends on: Hero, Damage, Config Loader. 24 passive abilities feeding damage formula.
6. **Wave Spawner** — depends on: Enemy AI, Object Pool, Game Loop, Config Loader. Minute-by-minute schedule.
7. **Loot & Pickup System** — depends on: Object Pool, Spatial Hash, Hero, Config Loader. DNA, cash, food, boosters.
8. **Breakable System** — depends on: Spatial Hash, Loot & Pickup, Iso Renderer, Config Loader. Destructibles with loot tables.
9. **Evolution System** — depends on: Weapon, Ability, Config Loader. Cross-gen T4+T4 pairing check.

### Progression Layer (depends on Gameplay)

1. **XP & Level System** — depends on: Loot & Pickup, Hero, Config Loader. DNA → XP → level up trigger.
2. **Choice Matrix** — depends on: XP & Level, Weapon, Ability, Evolution, Config Loader. Weighted 3-option selection.
3. **Meta Progression** — depends on: Save System, Hero, Config Loader. Between-run cash sink.
4. **Unlock / Pool Expansion** — depends on: Meta Progression, Choice Matrix, Save System. Dynamic pool for 20-30 heroes.

### Persistence Layer

1. **Save System** — depends on: Config Loader. LocalStorage/IndexedDB. Meta state, collectibles, achievements.

### Presentation Layer (depends on Gameplay + Progression)

1. **HUD** — depends on: Hero, Weapon, Ability, XP & Level, Game Loop. HP/XP bars, slots, timer, cash counter.
2. **Choice Matrix UI** — depends on: Choice Matrix. Full-screen overlay, 3 cards, pause.
3. **Minimap** — depends on: Camera, Hero, Enemy AI, Collectible System. Player, bosses, power-ups, collectible blips.
4. **Announcer Host** — depends on: Wave Spawner, Hero, HUD, Config Loader. Portrait, speech bubbles, event triggers.
5. **Menu System / Hub** — depends on: Scene Manager, Save System, Meta Progression. 3 destinations: Upgrade Center, Library, Achievements. Cash display on hero select.
6. **Loot Drop VFX** — depends on: Loot & Pickup, Object Pool. Death bursts, cash spray, power-up glow, magnet feel.

### Feature Layer (Metagame)

1. **Collectible System** — depends on: Wave Spawner, Minimap, Loot & Pickup, Save System, Config Loader. 20%/min spawn, themed items, Generational Library.
2. **Achievement System** — depends on: Save System, all gameplay systems. Multilayered event listener across all actions.

---

## Recommended Design Order

| Order | System | Priority | Layer | Est. Effort |
|-------|--------|----------|-------|-------------|
| 1 | Game Loop & Ticker | MVP | Foundation | S |
| 2 | Input System | MVP | Foundation | S |
| 3 | Object Pool | MVP | Foundation | M |
| 4 | Config Loader | MVP | Foundation | S |
| 5 | Scene Manager | MVP | Foundation | S |
| 6 | Isometric Renderer | MVP | Core | L |
| 7 | Camera & Viewport | MVP | Core | S |
| 8 | Spatial Hash / Collision | MVP | Core | M |
| 9 | Hero System | MVP | Gameplay | M |
| 10 | Damage System | MVP | Gameplay | S |
| 11 | Weapon System | MVP | Gameplay | L |
| 12 | Enemy AI System | MVP | Gameplay | M |
| 13 | Ability System | MVP | Gameplay | M |
| 14 | Wave Spawner | MVP | Gameplay | M |
| 15 | Loot & Pickup System | MVP | Economy | M |
| 16 | XP & Level System | MVP | Progression | S |
| 17 | Choice Matrix | MVP | Progression | M |
| 18 | HUD | MVP | UI | M |
| 19 | Choice Matrix UI | MVP | UI | S |
| — | **--- MVP COMPLETE ---** | | | |
| 20 | Audio Manager | V. Slice | Core | S |
| 21 | Breakable System | V. Slice | Gameplay | S |
| 22 | Evolution System | V. Slice | Gameplay | S |
| 23 | Save System | V. Slice | Persistence | M |
| 24 | Meta Progression | V. Slice | Progression | M |
| 25 | Loot Drop VFX | V. Slice | UI | M |
| 26 | Minimap | V. Slice | UI | M |
| 27 | Announcer Host | V. Slice | UI | M |
| 28 | Menu System / Hub | V. Slice | UI | M |
| — | **--- VERTICAL SLICE COMPLETE ---** | | | |
| 29 | Unlock / Pool Expansion | Alpha | Progression | M |
| 30 | Collectible System | Alpha | Feature | M |
| 31 | Achievement System | Alpha | Feature | M |

Effort estimates: S = 1 session, M = 2-3 sessions, L = 4+ sessions.

---

## Circular Dependencies

None found. The dependency graph is a clean DAG. The Damage System is a pure math
module with no upward dependencies, keeping the weapon/ability/enemy triangle clean.

---

## High-Risk Systems

| System | Risk Type | Risk Description | Mitigation |
|--------|-----------|-----------------|------------|
| Object Pool | Technical | Must handle thousands of entities at 60fps in WebGL. Wrong pooling architecture = everything is slow. | Prototype first. Benchmark with 2000 sprites on target browsers. |
| Spatial Hash / Collision | Technical | Broadphase must handle weapon-hit checks across 80+ enemies and multiple AoE shapes per frame at 16.6ms budget. | Prototype with stress test. Validate cell size vs entity density. |
| Weapon System | Design + Technical | 6 different archetypes with distinct behaviors (arcs, orbitals, zones, projectiles). Most complex single system. | Build one archetype at a time. Start with Proximity/Aura (simplest — Vinyl Hum). |
| Wave Spawner | Balance | Spawn rate + composition + scaling determines the entire difficulty curve. Easy to make too easy or impossible. | Playtest early. All values in config, not code. Use balance-system.md as baseline. |
| Isometric Renderer | Technical | Y-sort depth ordering with hundreds of moving entities on large maps. Wrong sort = visual chaos and broken immersion. | Establish sort formula early. Test with overlapping sprites at scale. |
| Unlock / Pool Expansion | Design | Must support scaling from 4 to 30 heroes without breaking Choice Matrix weighting or causing pool dilution. | Design the weighting algorithm to be pool-size-aware from day one. |

---

## Currency Note

The in-game currency is **Cash** (not gold). All references in balance-system.md
to "gold" should be read as "cash" for implementation. The thematic framing is
Generational Wealth — earning, banking, and spending cash is the meta identity.
Update balance-system.md references during implementation.

---

## Main Menu Hub Structure

The main menu provides 3 destinations plus hero selection:

1. **Hero Select** — Choose from unlocked heroes. Prominent total cash display.
2. **Generational Upgrade Center** — Meta progression shop. Spend cash on permanent
   attribute upgrades and pool unlocks.
3. **Generational Library** — Collectible showcase. All items collected across all
   runs, organized by generation.
4. **Achievements** — Multilayered achievement tracker across all systems.

---

## Progress Tracker

| Metric | Count |
|--------|-------|
| Total systems identified | 31 |
| Design docs complete (system GDDs) | 19 (ALL MVP systems designed) |
| Design docs complete (design docs) | 5 (concept, weapons, announcer, levels, balance) |
| Design docs partial (covered by balance-system.md) | ~10 |
| Design docs not started | ~11 |
| MVP systems (total) | 19 |
| MVP systems with GDDs | 19 / 19 ✅ |
| Vertical Slice systems (total) | 9 |
| Alpha systems (total) | 3 |

---

## Existing Design Documents

| Document | Status | Path | Systems Covered |
|----------|--------|------|-----------------|
| Game Concept | Complete | design/gdd/game-concept.md | All (overview) |
| Weapons | Complete | design/gdd/weapons.md | Weapon System, Evolution System |
| Announcer Hosts | Complete | design/gdd/announcer-hosts.md | Announcer Host |
| Level Environments | Complete | design/gdd/level-environments.md | Iso Renderer (tileset), Breakable System |
| Balance System | Complete | design/gdd/balance-system.md | Hero, Damage, Ability, Enemy AI, Wave Spawner, XP & Level, Loot & Pickup, Meta Progression |
| Game Loop & Ticker | Complete | design/gdd/game-loop-ticker.md | Game Loop & Ticker |
| Input System | Complete | design/gdd/input-system.md | Input System |
| Object Pool | Complete | design/gdd/object-pool.md | Object Pool |
| Config Loader | Complete | design/gdd/config-loader.md | Config Loader |
| Scene Manager | Complete | design/gdd/scene-manager.md | Scene Manager (includes Pause, Settings) |
| Isometric Renderer | Complete | design/gdd/isometric-renderer.md | Isometric Renderer (depth sort, atmosphere, parallax) |
| Camera & Viewport | Complete | design/gdd/camera-viewport.md | Camera & Viewport (smooth follow, screen shake, culling) |
| Spatial Hash / Collision | Complete | design/gdd/spatial-hash-collision.md | Spatial Hash, Collision Detection, Hit Resolution |

---

## Next Steps

- [x] ~~Foundation layer GDDs: Game Loop, Input, Object Pool, Config Loader, Scene Manager~~
- [x] ~~Core layer GDDs: Isometric Renderer, Camera & Viewport, Spatial Hash / Collision~~
- [ ] Prototype Object Pool + Spatial Hash early (high-risk systems)
- [ ] Gameplay layer GDDs: Hero, Damage, Weapon, Enemy AI, Ability, Wave Spawner, Loot & Pickup
- [ ] Progression layer GDDs: XP & Level, Choice Matrix
- [ ] UI layer GDDs: HUD, Choice Matrix UI
- [ ] Run `/design-review` on each completed system GDD
- [ ] Run `/gate-check pre-production` when all MVP system GDDs are complete
- [ ] Update currency references from "gold" to "cash" across all docs
