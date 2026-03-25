# Wave Spawner

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay
> **Last Updated**: 2026-03-23
> **File**: `src/systems/wave-spawner.ts`

## Overview

The Wave Spawner drives the 15-minute difficulty curve by controlling WHAT enemies
spawn, WHEN they spawn, WHERE they appear, and HOW MANY are on screen. It reads
the minute-by-minute wave composition from config, respects the concurrent entity
cap (80), manages spawn clustering patterns, and triggers miniboss/boss events at
the correct minutes. This system IS the pacing of the game.

## Player Fantasy

The first minute should feel manageable — "I can do this." By minute 5, the player
should feel the pressure building. By minute 10, they should be relying on their
build. By minute 14, it should feel like controlled chaos. Minute 15: the boss
arrives and everything you've built is tested.

## Detailed Design

### Core Rules

1. The spawner reads `elapsedTime` and `currentMinute` from the Game Loop.
2. Each minute has a defined spawn rate (enemies/sec) and mob composition (% per type).
3. Enemies spawn continuously at the defined rate throughout each minute.
4. The **concurrent entity cap** (80 enemies on screen) is hard-enforced. New spawns
   are deferred until entities die.
5. Miniboss spawns at minute 5 and minute 10. Boss spawns at minute 15.
6. All spawn data is loaded from `waves.json` config.

### Spawn Rate Table

| Min | Rate (enemies/sec) | Total | Composition |
|-----|-------------------|-------|-------------|
| 1 | 1.0 | 60 | 100% Basic |
| 2 | 1.5 | 90 | 70% Basic, 30% Fast |
| 3 | 2.0 | 120 | 60% Basic, 40% Fast |
| 4 | 2.5 | 150 | 50% Basic, 30% Fast, 20% Meaty |
| 5 | 2.5 | 150 | 40% Basic, 25% Fast, 20% Meaty, 10% Ranged + MINIBOSS |
| 6 | 3.0 | 180 | 35% Basic, 25% Fast, 20% Meaty, 20% Ranged |
| 7 | 3.5 | 210 | 35% Basic, 25% Fast, 20% Meaty, 20% Ranged |
| 8 | 4.0 | 240 | 30% Basic, 25% Fast, 25% Meaty, 20% Ranged |
| 9 | 4.5 | 270 | 30% Basic, 25% Fast, 25% Meaty, 20% Ranged |
| 10 | 5.0 | 300 | 30% Basic, 20% Fast, 25% Meaty, 20% Ranged + MINIBOSS |
| 11 | 6.0 | 360 | 30% Basic, 20% Fast, 25% Meaty, 25% Ranged |
| 12 | 7.0 | 420 | 25% Basic, 20% Fast, 30% Meaty, 25% Ranged |
| 13 | 7.5 | 450 | 25% Basic, 20% Fast, 30% Meaty, 25% Ranged |
| 14 | 8.0 | 480 | 25% Basic, 20% Fast, 30% Meaty, 25% Ranged |
| 15 | 4.0 (reduced) | ~240 | 25% Basic, 15% Fast, 35% Meaty, 25% Ranged + BOSS |

### Spawn Position Logic

Enemies spawn at the **edge of the viewport** plus a random offset:

```
spawnAngle = random(0, TWO_PI)
spawnDistance = viewportRadius + random(1.0, 3.0)  // just outside visible area
spawnX = hero.worldX + cos(spawnAngle) * spawnDistance
spawnY = hero.worldY + sin(spawnAngle) * spawnDistance
```

The spawn never places an enemy at the screen center or within the hero's immediate
vicinity. Minimum spawn distance from hero: `viewportRadius` (~10u).

**Spawn clustering:** 60% of enemies spawn in clusters:
```
clusterCenterAngle = random(0, TWO_PI)  // pick a direction
for each enemy in cluster (4-8 enemies):
    offset = randomInCircle(2.0)  // within 2u of cluster center
    spawnX = clusterCenter.x + offset.x
    spawnY = clusterCenter.y + offset.y
```

40% spawn evenly distributed around the viewport edge (uniform angle distribution).

### Sub-Wave Structure

**Minutes 1-4:** Continuous spawn at listed rate. No sub-waves.

**Minutes 5, 10 (miniboss minutes):**
- Phase A (0-40s): Regular mobs at 70% of listed rate. Miniboss enters at 0s.
- Phase B (40-60s): Rate drops to 40% as miniboss fight concludes.

**Minutes 6-9, 11-14:** Three 20-second sub-waves with composition shift:
- Sub-wave 1 (0-20s): Standard composition
- Sub-wave 2 (20-40s): +10% Fast Basics substituted in (speed pressure spike)
- Sub-wave 3 (40-60s): Return to standard composition

**Minute 15 (Boss):**
- Boss spawns at 0s with 3s screen-edge warning flash
- Regular spawns continue at 4.0/sec for entire boss fight
- Boss spawn direction: farthest viewport edge from hero

### Spawn Accumulator

The spawner uses an **accumulator** to convert spawn rate to discrete spawn events:

```
spawnAccumulator += spawnRate * dt
while spawnAccumulator >= 1.0:
    spawnAccumulator -= 1.0
    spawnOneEnemy()
```

This handles fractional spawn rates smoothly across variable frame times.

### Entity Cap Enforcement

```
if activeEnemyCount >= MAX_CONCURRENT_ENEMIES:
    // Do NOT spawn. Accumulator keeps its value.
    // Spawns resume as soon as enemies die and count drops below cap.
    return
```

| Parameter | Value |
|-----------|-------|
| `MAX_CONCURRENT_ENEMIES` | 80 |

The cap includes all regular enemies + miniboss + boss. A boss counts as 1 entity.
During the boss fight: up to 79 regular enemies + 1 boss.

### Mob Type Selection

When spawning an enemy, select type using weighted random from current minute's
composition:

```
roll = random(0, 1)
cumulativeWeight = 0
for each mobType in composition:
    cumulativeWeight += weight
    if roll < cumulativeWeight:
        return mobType
```

### Miniboss/Boss Events

**Miniboss spawn (minute 5, minute 10):**
1. 3-second warning: screen-edge flash indicator showing entry direction
2. Announcer host triggers miniboss announcement
3. Camera briefly pans toward entry point (if boss reveal is enabled)
4. Miniboss entity acquired from pool, placed at viewport edge
5. Emit `onMinibossSpawned` event

**Boss spawn (minute 15):**
1. 3-second warning: dramatic screen-edge flash, screen darkens slightly
2. Announcer host triggers boss announcement
3. Camera locks and pans to show boss entry point
4. Boss entity acquired from pool, placed at farthest edge from hero
5. Regular spawn rate reduced to 4.0/sec
6. Emit `onBossSpawned` event
7. Camera pans back to hero (1.5s)

**Boss death:**
1. All remaining regular enemies instantly die (cleared)
2. Boss death VFX (dramatic explosion, screen flash)
3. Emit `onBossDefeated` event
4. Run timer stops. Victory.
5. Scene Manager transitions to RESULTS (cash banked).

### Stat Scaling Application

When spawning an enemy, the spawner applies the scaling formula from
balance-system.md to calculate the enemy's stats for the current minute:

```
const minute = gameLoop.currentMinute
const scaleFactor = minute <= 7
    ? Math.pow(1.22, minute - 1)
    : Math.pow(1.22, 6) * Math.pow(1.28, minute - 7)

enemy.maxHP = Math.floor(baseHP * scaleFactor)
enemy.currentHP = enemy.maxHP
enemy.contactDamage = Math.floor(baseDamage * scaleFactor)
enemy.xpValue = Math.floor(baseXP * scaleFactor)
enemy.cashValue = baseCash * (1 + (minute - 1) * 0.35)  // linear cash scaling
```

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Game Loop** | Inbound | Reads elapsedTime, currentMinute. Runs in PRE_UPDATE phase. |
| **Object Pool** | Outbound | Acquires enemy entities from pools |
| **Enemy AI** | Outbound | Newly spawned enemies begin pursuing hero |
| **Camera** | Outbound | Boss/miniboss spawn triggers camera events |
| **Announcer Host** | Outbound | Spawn events trigger announcements |
| **Config Loader** | Inbound | Reads waves.json for composition and rates |
| **HUD** | Outbound | Provides wave/minute info for timer display |
| **Spatial Hash** | Indirect | Newly spawned enemies register via Object Pool |

## Formulas

### Spawn Accumulator

```
spawnAccumulator += rate * dt
enemies_to_spawn = floor(spawnAccumulator)
spawnAccumulator -= enemies_to_spawn
```

### Viewport Edge Spawn Position

```
viewportRadius = max(viewWidth, viewHeight) / 2  // in world units
spawnDist = viewportRadius + random(1.0, 3.0)
```

### Cluster Placement

```
clusterSize = randomInt(4, 8)
clusterSpread = 2.0  // world units
```

### Total Enemies per Run

```
totalEnemies ≈ 3,730 (excluding boss)
```

See balance-system.md Section 4.2 for minute-by-minute breakdown.

## Edge Cases

**Player standing still near map edge:** Spawns occur 360° around the hero. Some
spawn positions may be beyond the map boundary. If spawn position is outside map
bounds, clamp to nearest in-bounds position along the map edge.

**Entity cap reached for extended period:** If the player isn't killing fast enough,
spawns accumulate in the accumulator but are deferred. When enemies die and count
drops, burst spawning occurs (several enemies spawn rapidly to catch up). Cap the
burst to `MAX_BURST_SPAWN` (5 per frame) to prevent frame spike.

**Miniboss spawn when entity cap is reached:** Miniboss spawn is EXEMPT from the
entity cap. It always spawns. Cap is effectively 81 during miniboss presence.
Boss is also exempt (cap becomes 81 during boss fight).

**Minute transition during pause:** The game loop's `elapsedTime` does not increment
during pause. The spawner correctly stays on the same minute. No spawns occur
during pause.

**Boss killed before regular enemies cleared:** On boss death, all remaining
regular enemies are instantly killed (pool released). This prevents a "cleanup"
phase that would be anti-climactic.

**Multiple minibosses alive:** The second miniboss (minute 10) can spawn while
the first (minute 5) is still alive if the player hasn't killed it. Both exist
simultaneously. This is intentional — a consequence of struggling.

**Spawn inside obstacle:** After calculating spawn position, verify against
obstacle layer. If inside an obstacle, offset to nearest free position. Use
spatial hash to check for obstacle overlap.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Game Loop | elapsedTime, currentMinute |
| Object Pool | Enemy entity pools |
| Config Loader | Wave composition and rate data |

### Downstream

| System | What it needs |
|--------|-------------|
| Enemy AI | Newly spawned enemies to control |
| Camera | Boss/miniboss spawn events |
| Announcer Host | Spawn event notifications |
| HUD | Current minute / wave information |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| Spawn rates per minute | See table | 0.5-12.0/sec | Density of enemies |
| Composition per minute | See table | Any % split | Mix of enemy types |
| `MAX_CONCURRENT_ENEMIES` | 80 | 50-120 | Performance vs density |
| `MAX_BURST_SPAWN` | 5/frame | 3-10 | Catch-up spawn limit |
| Cluster size | 4-8 | 2-12 | Cluster density |
| Cluster spread | 2.0u | 1.0-4.0u | Cluster tightness |
| Miniboss spawn minutes | 5, 10 | Any minute | Pacing landmarks |
| Boss spawn minute | 15 | Any minute | Level length |
| Boss warning duration | 3.0s | 1.0-5.0s | Preparation time |

## Acceptance Criteria

- [ ] Minute 1: only Basic enemies spawn at ~1.0/sec
- [ ] Minute 2: Fast Basics introduced at correct ratio
- [ ] Minute 4: Meaty Basics first appear
- [ ] Minute 5: Miniboss spawns with 3s warning + ranged enemies introduced
- [ ] Minute 10: Second miniboss spawns with denser waves
- [ ] Minute 15: Boss spawns with dramatic entry, reduced regular spawn rate
- [ ] Entity cap: never more than 80 regular enemies on screen (miniboss/boss exempt)
- [ ] Spawn accumulator handles fractional rates smoothly
- [ ] Sub-waves create mid-minute speed pressure spike (verified at minutes 6-9)
- [ ] Spawn positions are always outside viewport (no enemies popping in on screen)
- [ ] Clustering: 60% of spawns form 4-8 unit clusters
- [ ] Boss death clears all remaining regular enemies
- [ ] No spawns occur during pause
- [ ] Stat scaling matches balance-system.md at each minute
- [ ] Cash scaling uses linear formula (not exponential)
- [ ] Spawn-inside-obstacle prevention works
