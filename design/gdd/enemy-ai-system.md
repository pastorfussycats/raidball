# Enemy AI System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay
> **Last Updated**: 2026-03-23
> **Files**: `src/systems/enemy-ai.ts`, `src/entities/enemy-entity.ts`

## Overview

The Enemy AI System drives the behavior of all 6 mob types: movement toward the
player, attack patterns (contact, ranged, charge, boss cycle), obstacle avoidance,
status effect responses (slow, stun, knockback), and HP tracking. Enemies are simple
by design — bullet heavens rely on overwhelming numbers and variety, not individual
enemy intelligence. Each mob type has one behavior pattern that creates its gameplay
identity.

## Player Fantasy

A constant, escalating pressure from every direction. Basic enemies feel like a
relentless tide. Fast enemies feel genuinely threatening when they flank. Meaty
enemies feel like walls you have to chew through. Ranged enemies force you to dodge.
Minibosses feel like mini-events. The Boss feels like a final exam that tests
everything you built.

## Detailed Design

### Core Rules

1. All enemies target the hero. There is no enemy-enemy interaction, no formations,
   no squad AI. Each enemy acts independently.
2. Enemy movement uses simple **direct pursuit** — move toward hero's current
   position. No pathfinding algorithm, no prediction.
3. Obstacle avoidance uses a **steering nudge** — when an enemy's movement would
   collide with an obstacle, it steers around by sliding along the obstacle edge
   (same as hero solid collision resolution).
4. Enemies are spawned by the Wave Spawner, managed by the Object Pool, and
   positioned by the Enemy AI System.
5. All enemy stats scale per minute using the formulas in balance-system.md Section 3.2.

### Enemy Entity Properties

```typescript
interface IEnemyEntity extends IPoolable {
    mobType: MobType;               // BASIC | FAST | MEATY | RANGED | MINIBOSS | BOSS
    currentHP: number;
    maxHP: number;
    moveSpeed: number;
    contactDamage: number;
    projectileDamage: number;       // 0 for non-ranged types
    xpValue: number;
    cashValue: number;
    collisionRadius: number;
    knockbackResist: number;        // 0.0-1.0

    // State
    worldX: number;
    worldY: number;
    stunTimer: number;              // > 0 means stunned
    slowMultiplier: number;         // 1.0 = normal, < 1.0 = slowed
    slowTimer: number;
    vulnerabilityMult: number;      // from Cancel Culture debuff
    vulnerabilityTimer: number;
    attackCooldown: number;         // for ranged/miniboss/boss
}
```

### Behavior Patterns

#### BASIC (follows, contact damage)

```
Every frame:
    if stunned: do nothing
    direction = normalize(hero.position - this.position)
    this.position += direction * moveSpeed * slowMultiplier * dt
```

On collision with hero → contact damage (handled by Spatial Hash → Damage System).
No attack cooldown. Contact damage uses the hero's invincibility window (0.5s).

#### FAST (same as Basic, higher speed)

Identical behavior to Basic. Difference is purely in stats:
- Higher moveSpeed (3.0 vs 1.8 u/s)
- Lower HP (14 vs 20)
- Slightly less contact damage (6 vs 8)

The speed difference creates emergent gameplay: fast enemies outflank slow ones,
reaching the player first and creating pressure from unexpected angles.

#### MEATY (same as Basic, tankier, slower)

Identical behavior to Basic. Stat differences:
- Lower moveSpeed (1.2 u/s)
- 3x HP (65 base)
- Higher contact damage (12)
- 30% knockback resistance
- Larger sprite and collision radius (0.5u vs 0.3u)

Creates "walls" that slow kiting patterns and force the player to commit DPS.

#### RANGED (follows slowly, fires projectile)

```
Every frame:
    if stunned: do nothing
    direction = normalize(hero.position - this.position)
    distToHero = distance(hero.position, this.position)

    // Move toward hero but maintain preferred distance
    if distToHero > RANGED_PREFERRED_DISTANCE:
        this.position += direction * moveSpeed * slowMultiplier * dt
    elif distToHero < RANGED_MIN_DISTANCE:
        this.position -= direction * moveSpeed * slowMultiplier * dt * 0.5  // back away slowly

    // Fire projectile on cooldown
    attackCooldown -= dt
    if attackCooldown <= 0 && distToHero < RANGED_FIRE_RANGE:
        fireProjectile(direction)
        attackCooldown = RANGED_FIRE_INTERVAL
```

| Parameter | Value |
|-----------|-------|
| `RANGED_PREFERRED_DISTANCE` | 5.0u |
| `RANGED_MIN_DISTANCE` | 3.0u |
| `RANGED_FIRE_RANGE` | 8.0u |
| `RANGED_FIRE_INTERVAL` | 2.5s |
| Projectile speed | 4.0 u/s |

Ranged projectiles are spawned from the Object Pool (ENEMY_PROJECTILE layer).
They travel in a straight line toward the hero's position AT TIME OF FIRE (no
tracking). Destroyed on contact with hero or obstacle.

#### MINIBOSS (charge + spread)

```
State machine with 2 states:

IDLE:
    Move toward hero at moveSpeed
    attackCooldown -= dt
    if attackCooldown <= 0:
        transition to CHARGING

CHARGING:
    Show telegraph (0.8s warning — red highlight on ground)
    After telegraph:
        Charge toward hero's position (at fire moment) for 3u in straight line
        At end of charge: fire 3-projectile spread (15° spacing)
        attackCooldown = 5.0s
        transition to IDLE
```

| Parameter | Value |
|-----------|-------|
| Charge distance | 3.0u |
| Charge speed | 6.0 u/s (fast burst) |
| Telegraph duration | 0.8s |
| Spread angle | 15° per projectile (3 total = 30° cone) |
| Attack interval | 5.0s |
| Stun resist | 50% (duration halved) |
| Knockback resist | 60% |

#### BOSS (melee slam + ranged spread cycle)

```
Continuous state machine:

MOVING:
    Move toward hero at moveSpeed (1.4 u/s)
    Track two independent attack timers:

    slamTimer -= dt
    if slamTimer <= 0:
        transition to SLAM_TELEGRAPH

    spreadTimer -= dt
    if spreadTimer <= 0:
        fireSpread()
        spreadTimer = 3.0s

SLAM_TELEGRAPH:
    Stop moving
    Show red floor circle (2.5u radius) for 0.6s
    After telegraph: execute slam

SLAMMING:
    AoE damage (60 damage) to all within 2.5u radius
    Screen shake (heavy)
    slamTimer = 6.0s
    transition to MOVING
```

Boss attack cycle (from balance-system.md):
```
0.0s — Ranged spread (5 projectiles, 45° total)
3.0s — Ranged spread
4.0s — Melee slam (telegraph at 3.4s)
6.0s — Ranged spread
9.0s — Ranged spread
10.0s — Melee slam (telegraph at 9.4s)
... repeats
```

| Parameter | Value |
|-----------|-------|
| Slam radius | 2.5u |
| Slam damage | 60 |
| Slam telegraph | 0.6s |
| Spread projectiles | 5 |
| Spread cone | 45° |
| Spread interval | 3.0s |
| Slam interval | 6.0s |
| Knockback resist | 100% (immune) |
| Stun resist | 100% (immune) |
| Slow resist | 100% (immune) |

### Status Effects

| Effect | Source | Behavior Change |
|--------|--------|----------------|
| **Stun** | Mall Cop Energy ability | Enemy stops moving and attacking. Timer-based. Miniboss: duration halved. Boss: immune. |
| **Slow** | Various weapons (Vinyl Hum T3+, Asbestos Cloud T3+, Fidget Spinner T4 wind) | moveSpeed *= slowMultiplier (< 1.0). Boss: immune. |
| **Knockback** | Pension Bubble, Helicopter Parenting | Enemy pushed away from hit source. Distance = base * (1 - knockbackResist). Boss: immune. |
| **Vulnerability** | Cancel Culture, Floppy Disc Orbit T3+ | Damage taken multiplied. Timer-based. Boss: AFFECTED (not immune). |

Status effects are applied by the weapons/abilities that cause them. The Enemy AI
reads the timers and multipliers each frame and adjusts behavior accordingly.

### Death Processing

When enemy HP reaches 0:

```
1. Stop all movement and attacks
2. Emit onEnemyDeath event with: position, mobType, xpValue, cashValue
3. Play death animation (brief flash → sprite shrinks → gone, ~200ms)
4. Loot & Pickup system spawns drops at death position
5. Return entity to Object Pool
```

### Spawn Entry Animation

When acquired from pool (spawned by Wave Spawner):

1. Entity starts slightly above its world position (visual elevation)
2. Falls to ground position over 200ms
3. Squash-on-land animation plays (from Isometric Renderer)
4. Entity becomes active (starts pursuing hero)

During the 200ms entry, the entity is NOT targetable by weapons (prevents
killing enemies before they visually appear).

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Game Loop** | Inbound | Updates in UPDATE phase |
| **Hero System** | Inbound | Reads hero position for pursuit targeting |
| **Spatial Hash** | Bidirectional | Registers position; receives solid collision |
| **Damage System** | Inbound | HP reduced by damage results |
| **Object Pool** | Bidirectional | Acquired on spawn, released on death |
| **Wave Spawner** | Inbound | Spawner calls pool.acquire() and sets initial position |
| **Loot & Pickup** | Outbound | Death event triggers loot drops |
| **Weapon System** | Inbound | Weapons query spatial hash to find enemies |
| **Config Loader** | Inbound | Reads mob stats from mobs.json |
| **Isometric Renderer** | Outbound | Sprite positioned and depth-sorted |

## Formulas

### Direct Pursuit

```
dx = hero.worldX - enemy.worldX
dy = hero.worldY - enemy.worldY
dist = sqrt(dx*dx + dy*dy)
dirX = dx / dist
dirY = dy / dist
enemy.worldX += dirX * enemy.moveSpeed * enemy.slowMultiplier * dt
enemy.worldY += dirY * enemy.moveSpeed * enemy.slowMultiplier * dt
```

### Stat Scaling (per minute)

```
Phase 1 (min 1-7): stat(m) = baseStat * 1.22^(m-1)
Phase 2 (min 8-15): stat(m) = stat(7) * 1.28^(m-7)
```

See balance-system.md Section 3.2 for full scaling tables.

### Knockback

```
knockbackDistance = baseKnockback * (1 - enemy.knockbackResist)
knockbackDirection = normalize(enemy.position - hitSource.position)
enemy.position += knockbackDirection * knockbackDistance
```

Applied instantly (single frame displacement), not over time.

## Edge Cases

**Enemy spawns inside obstacle:** Wave Spawner spawns at viewport edge. If that
position overlaps an obstacle, nudge the spawn point to the nearest free cell
in the spatial hash grid.

**All enemies stunned simultaneously:** Game continues. Wave spawner keeps spawning.
Stunned enemies just stand there. Timer expires, they resume.

**Boss stuck on obstacle:** Boss has 100% knockback immunity but still respects
solid collision. If the boss path to the hero is blocked by obstacles, it slides
along them (same as all entities). The boss should never get permanently stuck
because map design ensures no dead-end traps large enough to contain the boss.

**Enemy at exact hero position:** Direction vector is (0,0). Guard: if distance
is < 0.01, use a random direction. Prevents NaN from normalizing zero vector.

**Ranged enemy firing into obstacle:** Ranged projectiles are destroyed on
obstacle contact. If the ranged enemy is behind an obstacle relative to the hero,
its projectiles hit the obstacle and are wasted. The ranged enemy does not check
line-of-sight — it fires regardless. This is intentional: simple AI.

**Miniboss charge through obstacle:** The charge is a straight-line movement.
If an obstacle is in the path, the miniboss stops at the obstacle (solid collision).
The spread still fires from wherever it stopped.

**Death during stun:** Valid. Stunned enemies can still take damage and die.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Hero System | Target position |
| Spatial Hash | Solid collision, damage events |
| Object Pool | Entity lifecycle |
| Config Loader | Mob stats and scaling params |
| Wave Spawner | Spawn triggers |

### Downstream

| System | What it needs |
|--------|-------------|
| Damage System | Enemy HP state for damage application |
| Loot & Pickup | Death events for drop spawning |
| Spatial Hash | Enemy positions for weapon queries |
| HUD / Minimap | Miniboss/Boss position for display |
| Announcer Host | Miniboss/Boss spawn for announcements |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| All mob base stats | balance-system.md 3.1 | Varies | Core difficulty |
| Scaling rates (Phase 1/2) | 1.22 / 1.28 | 1.15-1.35 | Difficulty curve steepness |
| `RANGED_FIRE_INTERVAL` | 2.5s | 1.5-4.0s | Ranged enemy aggression |
| `RANGED_PREFERRED_DISTANCE` | 5.0u | 3.0-8.0u | How far ranged enemies stand back |
| Boss slam telegraph | 0.6s | 0.3-1.0s | Dodge window. Shorter = harder. |
| Boss spread count | 5 projectiles | 3-8 | Dodge difficulty |
| Spawn entry invulnerability | 200ms | 100-400ms | How long new spawns are untargetable |

## Acceptance Criteria

- [ ] Basic enemies move directly toward hero at correct speed
- [ ] Fast enemies are noticeably faster than Basics
- [ ] Meaty enemies are visibly larger, slower, and tankier
- [ ] Ranged enemies maintain distance and fire projectiles
- [ ] Ranged projectiles travel toward hero's position at time of fire (no tracking)
- [ ] Miniboss telegraphs charge with 0.8s red highlight
- [ ] Miniboss fires 3-projectile spread at end of charge
- [ ] Boss alternates between slam and spread on correct cycle
- [ ] Boss slam is telegraphed and dodgeable
- [ ] Boss is immune to stun, knockback, and slow
- [ ] Boss vulnerability debuff (Cancel Culture) works correctly
- [ ] Stunned enemies stop moving and attacking
- [ ] Slowed enemies move at reduced speed
- [ ] Knocked-back enemies are pushed away (respecting knockback resist)
- [ ] Enemies navigate around obstacles (slide, don't pass through)
- [ ] Enemy death triggers drops and death VFX
- [ ] Spawn entry animation plays with squash-on-land
- [ ] Newly spawned enemies are untargetable for 200ms
- [ ] Stat scaling matches balance-system.md tables at minutes 1, 5, 10, 14
