# Loot & Pickup System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay / Economy
> **Last Updated**: 2026-03-23
> **Files**: `src/systems/loot-system.ts`, `src/entities/pickup-entity.ts`

## Overview

The Loot & Pickup System handles everything that drops from dead enemies and
breakables: DNA gems (XP), cash coins, food (healing), and boosters. It manages
drop spawning, pickup magnet behavior (items fly toward the hero when within
pickup range), collection processing, and loot table resolution. This system is
the reward loop — every kill produces visible, collectible feedback.

## Player Fantasy

Kills should feel rewarding. Enemies explode into drops. DNA gems carpet the
ground. Cash coins glitter. Walking through a field of drops with a large pickup
range feels like vacuuming treasure. Miniboss drops should feel like hitting a
jackpot — a burst of high-value loot.

## Detailed Design

### Core Rules

1. Every enemy death spawns at least 1 drop (DNA gem for XP).
2. Drops are physical entities from the Object Pool, rendered as sprites.
3. Drops are collectible by the hero via **pickup range** (magnet).
4. Once within magnet range, drops accelerate toward the hero. On contact,
   they're collected (applied + returned to pool).
5. Drop values scale with the enemy's minute-adjusted stats (from balance-system.md).
6. All loot tables are in `breakable-loot.json` and `mobs.json` config.

### Drop Types

| Drop | Visual | Value | Source |
|------|--------|-------|--------|
| **DNA Gem (Small)** | Blue crystal, bobs | XP = enemy.xpValue | All enemies |
| **DNA Gem (Large)** | Larger blue crystal, stronger glow | XP = 5x small | Miniboss, Boss, rare drop |
| **Cash Coin** | Gold coin, spins | Cash = enemy.cashValue | All enemies (fractional) |
| **Cash Bundle** | Stack of coins, shimmers | Cash = 10x coin | Miniboss, Boss, breakables |
| **Food (Small)** | Red apple / sandwich | Heal 15 HP | Breakable loot table, 5% enemy drop |
| **Food (Large)** | Full meal / pizza | Heal 35 HP | Breakable loot table (rare), miniboss |
| **Booster** | Star/lightning icon, pulses | Temporary buff (10s) | Miniboss guaranteed, breakable rare |

### Drop Spawn on Enemy Death

When an enemy dies, the Loot & Pickup System spawns drops at the death position:

```
onEnemyDeath(enemy):
    // Always drop DNA
    spawnDNA(enemy.position, enemy.xpValue)

    // Cash drop (fractional accumulation)
    cashTracker.add(enemy.cashValue)
    while cashTracker.accumulated >= 1.0:
        cashTracker.accumulated -= 1.0
        spawnCashCoin(enemy.position, 1)

    // Small food drop chance
    if random() < FOOD_DROP_CHANCE:
        spawnFood(enemy.position, 'small')

    // Miniboss / Boss bonus drops
    if enemy.mobType === MINIBOSS:
        spawnCashBundle(enemy.position)
        spawnFood(enemy.position, 'large')
        spawnBooster(enemy.position)

    if enemy.mobType === BOSS:
        spawnCashBurst(enemy.position, BOSS_CASH_VALUE)  // scatter of coins
        spawnFood(enemy.position, 'large')
        spawnDNALarge(enemy.position, enemy.xpValue)
```

| Parameter | Value |
|-----------|-------|
| `FOOD_DROP_CHANCE` | 0.05 (5% per kill) |
| `BOSS_CASH_VALUE` | 20 (from balance-system.md) |

### Cash Fractional Accumulation

Enemy base cash values are tiny (0.04 per Basic). Cash accumulates internally
as a float. When the accumulated value crosses 1.0, a physical coin entity spawns:

```typescript
class CashTracker {
    private _accumulated: number = 0;

    add(value: number): number {
        this._accumulated += value;
        let coins = Math.floor(this._accumulated);
        this._accumulated -= coins;
        return coins; // number of coins to spawn
    }
}
```

This means: kill 25 Basics at minute 1 → 25 * 0.04 = 1.0 → 1 cash coin spawns.
By minute 10: kill 1 Basic → 0.04 * 4.15 = 0.166. Kill 7 → 1.16 → 1 coin.

### Drop Spawn Animation

Drops don't appear statically — they burst outward from the death position:

```
// Each drop gets a random velocity burst
burstAngle = random(0, TWO_PI)
burstSpeed = random(BURST_MIN_SPEED, BURST_MAX_SPEED)
drop.velocityX = cos(burstAngle) * burstSpeed
drop.velocityY = sin(burstAngle) * burstSpeed

// Over 300ms, velocity decays to 0 (friction)
drop.velocityX *= BURST_FRICTION  // per frame
drop.velocityY *= BURST_FRICTION
```

| Parameter | Value |
|-----------|-------|
| `BURST_MIN_SPEED` | 2.0 u/s |
| `BURST_MAX_SPEED` | 5.0 u/s |
| `BURST_FRICTION` | 0.88 per frame |
| Burst duration | ~300ms (until velocity < 0.1) |

After the burst settles, drops begin bobbing (DNA/cash) and are collectible.

**Miniboss death burst:** More drops, higher burst speed (6.0-10.0 u/s), wider
scatter. Creates a satisfying "explosion of loot."

**Boss death burst:** Maximum intensity. 20+ drops scatter in all directions.
Screen flash. Cash coins rain down. DNA gems carpet the area.

### Pickup Magnet Behavior

Pickups within the hero's `pickupRange` are magneted:

```
// In LATE_UPDATE phase
pickupsInRange = spatialHash.query(
    Circle(hero.worldX, hero.worldY, hero.pickupRange),
    PICKUP_LAYER
)

for each pickup in pickupsInRange:
    if pickup.burstSettled:  // don't magnet during burst animation
        direction = normalize(hero.position - pickup.position)
        magnetSpeed = MAGNET_BASE_SPEED + MAGNET_ACCEL * pickup.magnetTime
        pickup.position += direction * magnetSpeed * dt
        pickup.magnetTime += dt
```

| Parameter | Value |
|-----------|-------|
| `MAGNET_BASE_SPEED` | 4.0 u/s (starts at hero speed) |
| `MAGNET_ACCEL` | 15.0 u/s² (accelerates toward hero) |

The acceleration means pickups start moving slowly then zip toward the hero.
This creates the satisfying "vacuum" feel.

### Collection Processing

When a magneted pickup touches the hero (circle-circle overlap with hero collision):

```
onPickupCollected(pickup):
    switch pickup.type:
        case DNA_SMALL:
            xpSystem.addXP(pickup.value * xpMultiplier)  // Mixtape Mastery
        case DNA_LARGE:
            xpSystem.addXP(pickup.value * xpMultiplier)
        case CASH_COIN:
            hero.runCash += pickup.value * cashMultiplier  // Pension Plan
        case CASH_BUNDLE:
            hero.runCash += pickup.value * cashMultiplier
        case FOOD_SMALL:
            hero.currentHP = min(hero.currentHP + 15, hero.maxHP)
        case FOOD_LARGE:
            hero.currentHP = min(hero.currentHP + 35, hero.maxHP)
        case BOOSTER:
            applyBooster(pickup.boosterType)

    // Visual: pickup "pops" (scale up briefly then disappear)
    // Audio: collection sound (varies by type)
    // Return to pool
    pickupPool.release(pickup)
```

### Booster Types

Temporary buffs lasting 10 seconds:

| Booster | Effect | Visual |
|---------|--------|--------|
| Speed Boost | +2.0 u/s move speed | Blue trail behind hero |
| Damage Boost | +30% damage multiplier | Red glow on hero |
| Magnet Boost | 3x pickup range | Green pulse ring |
| Shield | Invincibility for 5s | Golden bubble around hero |

Boosters drop from minibosses (guaranteed, random type) and rare breakable drops.

### Breakable Loot Table

When a breakable object is destroyed (by player projectiles), it rolls on the
breakable loot table:

```
roll = random(0, 1)
if roll < 0.50: drop nothing (50%)
elif roll < 0.75: drop 1-3 cash coins (25%)
elif roll < 0.90: drop small food (15%)
elif roll < 0.97: drop cash bundle (7%)
else: drop booster (3%)
```

Specific breakables have modified tables (see level-environments.md):
- Barbecue Grills: guaranteed food
- Espresso Machines: guaranteed food
- Garden Sheds / Hype Crates: guaranteed high loot (cash bundle or booster)

### Drop Lifetime

Drops that are not collected within `DROP_LIFETIME` seconds begin flashing
(alpha oscillation) for 3 seconds, then disappear (returned to pool):

```
if drop.age > DROP_LIFETIME:
    drop.flashing = true
    if drop.age > DROP_LIFETIME + 3.0:
        pickupPool.release(drop)
```

| Parameter | Value |
|-----------|-------|
| `DROP_LIFETIME` | 30s |
| Flash warning | 3s before despawn |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Enemy AI** | Inbound | onEnemyDeath events trigger drops |
| **Breakable System** | Inbound | onBreakableDestroyed events trigger loot table |
| **Object Pool** | Bidirectional | Acquire/release pickup entities |
| **Spatial Hash** | Bidirectional | Register pickups; hero proximity queries |
| **Hero System** | Inbound | Reads pickupRange for magnet; applies heals |
| **XP & Level** | Outbound | DNA collection triggers XP gain |
| **Ability System** | Inbound | Reads economy multipliers (Pension Plan, Mixtape Mastery, FOMO) |
| **Isometric Renderer** | Outbound | Pickup sprites rendered with bob animation |
| **Game Loop** | Inbound | Updates in LATE_UPDATE phase (magnet pull) |
| **Config Loader** | Inbound | Reads loot tables and drop values |
| **HUD** | Outbound | Cash total updated on collection |

## Formulas

### Cash Value per Kill

```
cashPerKill = baseCash * (1 + (minute - 1) * 0.35)
```

### XP Value per Kill

```
xpPerKill = baseXP * scaleFactor(minute)  // exponential scaling
effectiveXP = xpPerKill * mixtapeMasteryMult * fomoBonusMult
```

### Magnet Speed

```
speed(t) = MAGNET_BASE_SPEED + MAGNET_ACCEL * t
```

Where `t` is time since the pickup entered magnet range.

### Expected Drops per Run

- DNA gems: ~3,730 (one per kill)
- Cash coins: ~310 worth (fractional accumulation)
- Food drops: ~186 (5% of kills)
- Boosters: 2 guaranteed (minibosses) + ~3-5 from breakables

## Edge Cases

**Pickup spawns inside obstacle:** Burst velocity pushes drops away from spawn
point. If a drop settles inside an obstacle, it remains collectible (pickups don't
collide with obstacles, they're on a different collision layer).

**Hero dies with drops on ground:** All uncollected drops remain but cannot be
collected (hero is dead). They despawn naturally or on scene clear.

**Pickup range is 0:** Theoretical edge case. Hero would need to walk directly
onto drops. Not reachable in practice (minimum base: 1.2u for Zoe).

**1000+ drops on screen:** Performance concern. DNA gems use ParticlePool
(ParticleContainer), so even 1000 are a single draw call. The spatial hash
handles magnet queries efficiently. Cap drop entities at 500; if exceeded,
oldest drops are auto-collected (forced magnet to hero at max speed).

**Cash overflow:** Cash is stored as a number. JavaScript Number.MAX_SAFE_INTEGER
is 2^53. At ~310 cash per run, this is unreachable.

**Booster during existing booster:** Same-type boosters refresh duration (don't
stack intensity). Different-type boosters stack independently.

**Boss death loot burst + scene clear timing:** Boss death triggers loot burst
BEFORE the scene transitions. The burst plays (300ms), drops are magneted
(~500ms with accelerated magnet), then scene transitions. Total delay: ~1.5s
before results screen.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Enemy AI | Death events with position, type, values |
| Breakable System | Destruction events |
| Object Pool | Pickup entity pools |
| Spatial Hash | Proximity queries for magnet |
| Hero System | pickupRange, currentHP for heals |
| Ability System | Economy multipliers |
| Config Loader | Loot tables, drop values |

### Downstream

| System | What it needs |
|--------|-------------|
| XP & Level | XP gain from DNA collection |
| HUD | Cash total, XP gain visual feedback |
| Isometric Renderer | Pickup sprites with bob/burst animation |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `FOOD_DROP_CHANCE` | 5% | 2-15% | Healing availability. Higher = easier survival. |
| `BURST_MAX_SPEED` | 5.0 u/s | 2.0-10.0 | Drop scatter distance |
| `BURST_FRICTION` | 0.88 | 0.80-0.95 | How quickly drops settle |
| `MAGNET_BASE_SPEED` | 4.0 u/s | 2.0-8.0 | Initial pull speed |
| `MAGNET_ACCEL` | 15.0 u/s² | 5.0-30.0 | Pull acceleration. Higher = snappier vacuum. |
| `DROP_LIFETIME` | 30s | 15-60s | How long drops persist |
| `MAX_DROP_ENTITIES` | 500 | 200-1000 | Performance cap |
| Food heal values | 15/35 HP | 10-50 | Healing per food |
| Booster duration | 10s | 5-20s | Buff length |
| Breakable loot weights | See table | Any % split | Breakable reward distribution |

## Acceptance Criteria

- [ ] Every enemy death spawns at least 1 DNA gem
- [ ] Cash fractional accumulation: 25 Basic kills at minute 1 = exactly 1 cash coin
- [ ] Drop burst animation scatters drops outward from death position
- [ ] Miniboss death: large burst with cash bundle + food + booster
- [ ] Boss death: massive burst with 20+ drops
- [ ] Pickup magnet: drops within hero.pickupRange accelerate toward hero
- [ ] Magnet acceleration feels like a satisfying vacuum
- [ ] DNA collection triggers XP gain (verified in HUD XP bar)
- [ ] Cash collection updates run total (verified in HUD cash counter)
- [ ] Food collection heals hero (verified in HUD HP bar)
- [ ] Booster applies temporary buff with visual indicator
- [ ] Drops flash and despawn after 30s + 3s warning
- [ ] Economy multipliers (Pension Plan, Mixtape Mastery) correctly modify values
- [ ] Breakable loot table produces correct drop distribution over 100+ samples
- [ ] Performance: 500 pickup sprites maintain 60fps (ParticleContainer)
- [ ] Drop cap at 500: oldest drops auto-collected when exceeded
