# Game Concept -- Generational Wealth

## Overview

Generational Wealth is a bullet heaven / auto-shooter with an isometric viewpoint,
built for web deployment (PixiJS 8 + TypeScript). The player moves a Hero across a
timed 15-minute level while weapons auto-fire. Killing enemies drops DNA. Collecting
DNA levels up. Leveling up triggers the Choice Matrix (3 options). Survive the timer
and defeat the Boss to bank all gold. Die and lose it all.

The hook: every level IS a generation. Boomer, Gen X, Millennial, Gen Z. The tileset,
obstacles, breakables, mobs, and bosses all reflect that era. The playable Heroes ARE
those generations -- each with a unique starting weapon and ability flavor. The theme
is the mechanic.

## Player Fantasy

Chaotic, nostalgic, slightly satirical. Vampire Survivors meets generational culture
war energy. Players should feel the era they're playing through -- recognize the
cultural references, laugh at the tropes, and discover that cross-generational weapon
builds are the key to power.

## Genre & Platform

- **Genre:** Bullet Heaven / Auto-shooter
- **Viewpoint:** Isometric 2D
- **Platform:** Web (PixiJS 8, WebGL)
- **Target Session:** 15-20 minutes per run
- **Monetization:** TBD (likely free with optional cosmetics)

## Core Loop

1. **Select Hero** -- Choose from 4 generational heroes (Boomer, Gen X, Millennial, Gen Z)
2. **Enter Level** -- Each level corresponds to a generation's era
3. **Auto-combat** -- Weapons fire automatically. Player controls movement.
4. **Collect DNA** -- Enemies drop DNA on death. Walk over it to collect.
5. **Level Up** -- DNA fills XP bar. Level up triggers Choice Matrix.
6. **Choice Matrix** -- Pick 1 of 3 options: new weapon, weapon upgrade, ability,
   ability upgrade, or evolution.
7. **Survive 15 minutes** -- Waves escalate. Minibosses at 5 and 10 min.
8. **Defeat Boss** -- Boss spawns at 15 min. Must be killed to bank cash.
9. **Bank or Bust** -- Win: bank all cash. Die: lose it all.
10. **Meta Progression** -- Spend banked cash on permanent Hero attribute upgrades.

## Heroes

4 heroes, one per generation. Each starts with a unique weapon from the global pool.
Each can hold up to 4 weapons and 4 abilities simultaneously.

| Hero | Generation | Starting Weapon | Archetype | Playstyle |
|------|-----------|-----------------|-----------|-----------|
| Earl | Boomer | Vinyl Hum (Proximity/Aura) | Defense | Passive farmer, newbie-friendly |
| Karen | Gen X | Latchkey Lash (Melee Sides) | Melee | Agile rogue, weave through mobs |
| Chad | Millennial | Dial-Up Burst (Projectile/Gun) | Ranged | Classic shooter, aim and kite |
| Zoe | Gen Z | Fidget Spinner (Orbital) | Defense | Aggressive orbit, dive into enemies |

See `design/gdd/weapons.md` for full weapon and evolution details.

## Choice Matrix (Level Up System)

Standard bullet heaven ruleset with weighted selection:

- 3 choices presented on level up
- **Priority weighting:** weapons you don't have > upgrades for weapons you own > abilities
- **Evolution check:** if a weapon is at max tier AND its paired ability is at max tier,
  offer evolution as a choice
- **Pool expansion:** unlockable weapons (starts at 4) and abilities (starts at 8) widen
  the pool as meta progression advances

## Weapon System

- 16 weapons total (4 per generation)
- 6 mechanical archetypes: Melee Front, Melee Sides, Proximity/Aura, Projectile/Gun,
  Drop/Zone, Orbital
- 3 categories: Melee (5), Ranged (6), Defense (5)
- 4 upgrade tiers per weapon via Choice Matrix
- 16 evolution pairings -- all cross-generational (weapon from one gen + ability from
  different gen)

See `design/gdd/weapons.md` for full details.

## Ability System

- 24 abilities total (6 per generation)
- Abilities provide passive buffs: speed, damage, projectile speed, duration,
  area, defense, utility
- 4 upgrade tiers per ability
- Abilities are the second half of evolution pairings

## Level Structure

4 levels, one per generation. Large, traversable isometric environments.

| Level | Generation | Theme | Core Feature |
|-------|-----------|-------|-------------|
| 1 | Boomer | "The Neighborhood" -- endless 60s-70s suburbs | The Ceaseless Cul-de-Sac |
| 2 | Gen X | "The Strip Mall Wasteland" -- decaying 80s-90s commercial | The Overpass |
| 3 | Millennial | "The Open Office" -- infinite startup fever dream | The Forever Food Court |
| 4 | Gen Z | "The Infinite Feed" -- internet made physical | The Algorithm Bridge |

Each level has:
- Era-appropriate tileset and color palette
- One signature geographic feature
- 4 types of indestructible obstacles
- 4 types of breakable objects (drop gold / food / boosters)
- Visual storytelling details that sell the era

See `design/gdd/level-environments.md` for full details.

## Mob Set

Build one core set first, re-skin per level later.

| Mob Type | Behavior | Notes |
|----------|----------|-------|
| Basic | Follows player, collision damage, low HP | Bread and butter |
| Fast Basic | Same, higher speed | Pressure unit |
| Meaty Basic | Same, 3x HP, larger sprite | Tank unit |
| Ranged | Slower basic with projectile attack | Forces dodging |
| Miniboss | Single attack pattern, high HP | Spawns at 5 and 10 min |
| Boss | Two attacks (melee + ranged spread), very high HP | Spawns at 15 min. Requires near-maxed loadout. |

## Announcer Host System

Each level has a host character -- a portrait in the HUD corner who announces events
via speech bubbles in that generation's language and slang.

| Level | Host | Personality |
|-------|------|-------------|
| Boomer | Walt Riggins | Gruff retired foreman, grudging respect |
| Gen X | Diane Kowalski | Deeply unbothered, sarcastic support |
| Millennial | Marcus Chen | Anxious enthusiasm, ironic layers |
| Gen Z | Skye Okafor-Martinez | Deadpan-to-hype, meme logic |

See `design/gdd/announcer-hosts.md` for full details.

## Meta Progression

Between-run upgrade screen. Spend banked cash to permanently level up Hero attributes
across all characters. Standard Vampire Survivors progression loop:

- Attribute upgrades (HP, speed, damage, pickup range, etc.)
- Weapon pool expansion (unlock new weapons for the Choice Matrix)
- Ability pool expansion
- Character unlocks (scale to 20-30 heroes over time)
- Cosmetics (TBD)

## Collectible System

Each minute during a run, a 20% chance rolls to spawn a generation-themed collectible
far from the player. A minimap blip and directional arrow guide the player to it,
forcing a risk/reward travel decision. Collectibles persist across all runs in the
**Generational Library** — a showcase in the main menu hub.

## Achievement System

Multilayered achievement tracking across all systems: kills, evolutions, weapons,
abilities, collectibles, boss defeats, and run milestones. Accessible from the main
menu hub.

## Main Menu Hub

The main menu provides 3 destinations plus hero selection:

1. **Hero Select** — Choose from unlocked heroes. Prominent total cash display
   (Generational Wealth identity).
2. **Generational Upgrade Center** — Meta progression shop.
3. **Generational Library** — Collectible showcase organized by generation.
4. **Achievements** — Multilayered achievement tracker.

## Minimap

Top-right corner minimap showing: player position, bosses, minibosses, power-ups,
and collectible blips with directional arrows.

## Currency

The in-game currency is **Cash** (not gold). Thematic framing: Generational Wealth
is about earning, banking, and spending cash. Prominent cash displays throughout.
Cash scaling rewards late-game survival — minutes 10-15 are where the real money is.

## Technical Priorities

- **PixiJS 8 WebGL deployment** -- all performance decisions must account for browser
- **Object pooling from day one** -- bullet heaven entity counts require it
- **Isometric rendering** -- layer order must be established in foundation
- **Sprite batching** -- shared texture atlases, ParticleContainer for mass entities
- **60fps target** -- 16.6ms frame budget with 2000+ active sprites

## Scope Strategy

**Vertical slice first.** Build one fully realized level (Boomer) with one Hero (Earl),
core loop functional end-to-end. Then layer in:

1. Remaining Heroes (Karen, Chad, Zoe)
2. Remaining levels (Gen X, Millennial, Gen Z)
3. Full weapon and ability pool
4. Meta progression
5. Polish, balance, and juice

Do not build wide. Build one vertical slice that proves the core loop works.

## Design Document Index

| Document | Status | Path |
|----------|--------|------|
| Game Concept | Complete | `design/gdd/game-concept.md` |
| Weapons | Complete | `design/gdd/weapons.md` |
| Announcer Hosts | Complete | `design/gdd/announcer-hosts.md` |
| Level Environments | Complete | `design/gdd/level-environments.md` |
| Balance System | Complete | `design/gdd/balance-system.md` |
| Systems Index | Complete | `design/gdd/systems-index.md` |
| Individual System GDDs | Pending | See systems-index.md for full list |
