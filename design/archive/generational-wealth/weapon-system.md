# Weapon System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay
> **Last Updated**: 2026-03-23
> **Files**: `src/gameplay/weapon-system.ts`, `src/gameplay/weapon-archetypes/*.ts`

## Overview

The Weapon System manages all 16 weapons: auto-fire timing, cooldown tracking,
tier upgrades, archetype-specific behavior (how each weapon type fires, aims, and
moves), projectile lifecycle, and evolution state. Weapons fire automatically based
on their cooldown — the player never presses "attack." Each weapon archetype has
its own firing pattern, hit detection shape, and upgrade path. The system reads
weapon configs from JSON and hero stats from the Hero System.

## Player Fantasy

Weapons should feel powerful and distinct. Vinyl Hum's constant aura pulse feels
different from Rotary Round's heavy single shot. Upgrading a weapon produces a
visible, satisfying power increase. Stacking 4 weapons creates beautiful chaos
on screen. Evolutions feel like a dramatic power spike — the screen lights up.

## Detailed Design

### Core Rules

1. Weapons auto-fire on their cooldown timer. No player input triggers attacks.
2. Each weapon tracks its own cooldown independently. CDR (from hero stats and
   abilities) is applied to the base cooldown.
3. A hero can hold up to 4 weapons. The starting weapon occupies slot 0.
4. Weapons are upgraded in-place (Tier 1→2→3→4) via Choice Matrix selections.
5. Each weapon maps to exactly one of 6 archetypes. The archetype defines firing
   behavior. The weapon's config defines the numbers.

### Weapon Slot Structure

```typescript
interface IWeaponSlot {
    weaponId: WeaponId;
    tier: number;                    // 1-4
    archetype: WeaponArchetype;      // PROXIMITY_AURA | PROJECTILE_GUN | MELEE_FRONT |
                                     // MELEE_SIDES | DROP_ZONE | ORBITAL
    cooldownTimer: number;           // counts down each frame
    baseCooldown: number;            // from config, modified by tier
    effectiveCooldown: number;       // baseCooldown * (1 - hero.cdr)
    baseDamage: number;              // from config, per tier
    evolved: boolean;                // true if evolution triggered
    evolutionId: EvolutionId | null; // which evolution, if evolved
}
```

### Auto-Fire Loop (per weapon, per frame)

```
weapon.cooldownTimer -= dt
if weapon.cooldownTimer <= 0:
    fire(weapon)
    weapon.cooldownTimer = weapon.effectiveCooldown
```

### Archetype Behaviors

#### PROXIMITY_AURA (Vinyl Hum, WiFi Field, Pension Bubble)

- **Fire:** On tick, query spatial hash for all enemies within aura radius
  centered on hero position.
- **Hit detection:** Circle query, radius = weapon.auraRadius * hero.areaMult.
- **Damage:** Applied per-tick to every enemy in range.
- **Visual:** Persistent circle effect around hero. Pulses on damage tick.
- **Aim:** No aiming. Hits all directions.
- **Tier scaling:** Radius increases, tick rate increases, damage increases.
  Some add knockback or slow.

**Pension Bubble variant:** Fires as a pulse (burst) rather than continuous.
On pulse: single burst of damage + knockback to all enemies in ring.

**WiFi Field variant:** Pulse radiates outward. Damage decreases with distance
from hero (signal falloff). Close enemies take more damage.

#### PROJECTILE_GUN (Rotary Round, Dial-Up Burst, Clout Cannon, 401K Shot)

- **Fire:** Spawn projectile(s) from Object Pool at hero position.
- **Direction:** hero.facingAngle for primary. Auto-aim toward nearest enemy
  for secondary directions (at higher tiers).
- **Projectile behavior:** Travels in straight line at projectile speed.
  On contact with enemy (spatial hash collision), apply damage and destroy
  (or pierce, depending on weapon).
- **Pierce:** Some projectiles pass through N enemies before destroying.
  401K Shot has infinite pierce.
- **Hit detection:** Circle collision per projectile (small radius ~0.15u).
- **Tier scaling:** Fire rate, projectile count, spread angle, pierce count.

**Clout Cannon variant:** Single large projectile. On contact, explodes:
AoE circle damage at impact point. Higher tiers add fire patch (drop zone at
impact location).

**Dial-Up Burst variant:** Fires burst of N rounds in rapid succession (within
one trigger cycle). Higher tiers add additional target directions (auto-aim).

#### MELEE_FRONT (Pension Slicer, Participation Trophy, Side Hustle Slash)

- **Fire:** Instant hit check in an arc in front of hero.
- **Direction:** hero.facingAngle.
- **Hit detection:** Circle query at hero position, then filter by angle.
  Only enemies within the arc angle from facing direction take damage.
- **No projectile:** Damage is instantaneous. No travel time.
- **Arc width:** Varies per weapon and tier (60°-220°).
- **Range:** Short (1-2 character widths from hero).
- **Tier scaling:** Arc width, attack speed, range, special effects.
- **Visual:** Swing animation in the arc direction. Brief visible arc sprite.

**Participation Trophy variant:** Narrower arc but creates shockwave on impact
(small AoE beyond the melee range). Higher tiers create ground cracks (drop zone).

**Side Hustle Slash variant:** Very fast, narrow thrust. Longer range. Combo
system (every Nth hit does bonus damage).

#### MELEE_SIDES (Latchkey Lash, Avocado Blades)

- **Fire:** Simultaneous hit check to LEFT and RIGHT of hero.
- **Direction:** perpendicular to hero.facingAngle (±90°).
- **Hit detection:** Two arc queries, one per side.
- **No projectile:** Instantaneous.
- **Tier scaling:** Arc width (expands toward front/back), speed, damage.

**Avocado Blades variant:** Instead of instant arcs, spawns boomerang projectiles
that fly out and return. Damage on both outgoing and return trip. Higher tiers
add more boomerangs in additional directions.

#### DROP_ZONE (Asbestos Cloud, Tide Pod Drop)

- **Fire:** Place a damage zone at a position. Zone persists for duration.
- **Position:**
  - Asbestos Cloud: hero's current position (player drops it where they stand).
  - Tide Pod Drop: smart-targets a random nearby enemy position.
- **Zone behavior:** Circle area. Damages enemies inside every 0.5s (tick rate).
  Zone is stationary (does not move with hero).
- **Hit detection:** Circle query at zone position, applied per tick.
- **Tier scaling:** Zone radius, duration, tick damage, number of zones,
  slow/DOT effects.
- **Visual:** Persistent ground effect. Distinct per weapon (green cloud vs
  colorful swirl).

#### ORBITAL (Fidget Spinner, Floppy Disc Orbit)

- **Fire:** N objects orbit the hero continuously. Damage on contact.
- **Orbit math:**
  ```
  for each disc i:
      angle = baseAngle + (i / discCount) * TWO_PI + rotationSpeed * elapsedTime
      disc.worldX = hero.worldX + cos(angle) * orbitRadius
      disc.worldY = hero.worldY + sin(angle) * orbitRadius
  ```
- **Hit detection:** Circle collision per orbiting disc (small radius).
  Each disc hits independently. An enemy can be hit by multiple discs in
  one rotation.
- **Hit cooldown per enemy per disc:** 0.3s. Prevents the same disc from
  hitting the same enemy every frame as it passes through.
- **Tier scaling:** Disc count, orbit radius, rotation speed, damage,
  special effects (flung projectiles, wind slow).
- **Visual:** Orbiting sprites with trails at higher tiers.

### Evolution Handling

When both a weapon (T4) and its paired ability (T4) are maxed:

1. Evolution flag is set on the weapon slot.
2. Next Choice Matrix level-up offers the evolution as one of the 3 options.
3. If selected: weapon transforms in-place. Same slot, new behavior.
4. Evolved weapons use a separate config block with their own damage values,
   fire patterns, and visual effects.
5. The paired ability is consumed into the evolution (still counts as equipped
   but its standalone effect is replaced by the evolution's integrated effect).

See `weapons.md` for all 16 evolution pairings and effects.

### Weapon Selection for Auto-Aim

When a projectile weapon needs to auto-aim (Dial-Up Burst T3+ secondary direction):

```
nearestEnemy = spatialHash.queryNearest(hero.position, ENEMY_LAYER, AUTO_AIM_RANGE)
if nearestEnemy:
    aimAngle = atan2(nearestEnemy.y - hero.y, nearestEnemy.x - hero.x)
else:
    aimAngle = hero.facingAngle  // fallback to facing
```

| Parameter | Value |
|-----------|-------|
| `AUTO_AIM_RANGE` | 8.0u (half viewport) |

### States and Transitions

Weapons are stateless between fires. They track only their cooldown timer.
Weapon state changes:
- **Acquire:** Weapon added to slot, timer set to 0 (fires immediately).
- **Upgrade:** Tier increases, stats recalculated from config, timer unchanged.
- **Evolve:** Weapon replaced with evolution variant, timer reset.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Hero System** | Inbound | Position, facing, damageMult, areaMult, cdr |
| **Damage System** | Outbound | Calls calculateDamage() per hit |
| **Spatial Hash** | Outbound | Queries for enemies in weapon range/shape |
| **Object Pool** | Outbound | Acquires/releases projectiles, zone effects |
| **Ability System** | Inbound | Reads ability modifiers for damage context |
| **Choice Matrix** | Inbound | Weapon acquire, upgrade, evolution triggers |
| **Config Loader** | Inbound | Reads weapon config (damage, cooldowns, etc.) |
| **Game Loop** | Inbound | Updates in UPDATE phase |

## Formulas

### Effective Cooldown

```
effectiveCooldown = baseCooldown * (1 - min(hero.cdr, 0.60))
```

### Hits Per Second

```
hitsPerSecond = 1 / effectiveCooldown  // for cooldown-based weapons
```

### Orbital Position

```
angle_i = (i / count) * 2PI + speed * time
x_i = heroX + cos(angle_i) * radius
y_i = heroY + sin(angle_i) * radius
```

### Melee Arc Filter

```
relativeAngle = normalize(atan2(enemy.y - hero.y, enemy.x - hero.x) - hero.facingAngle)
inArc = abs(relativeAngle) < (arcWidth / 2)
```

### Aura Effective Radius

```
effectiveRadius = baseRadius * tierRadiusMult * hero.areaMult
```

See balance-system.md Section 5.1 for all base damage and rate values.

## Edge Cases

**Weapon fires at exact same frame as pause:** Fire resolves, THEN pause applies
on the next frame. The projectile/hit is valid.

**Multiple weapons targeting same enemy:** Each weapon deals damage independently.
No diminishing returns. An enemy can take damage from 4 weapons per frame.

**Projectile leaves viewport:** Projectiles that travel beyond the camera's visible
bounds + 5u buffer are released back to the pool. They cannot hit off-screen enemies.

**Weapon acquired when all slots full:** Not possible. Choice Matrix only offers
weapons when the hero has < 4 weapons equipped.

**Evolution offered but not selected:** The evolution remains available. It will
be offered again on subsequent level-ups until selected. The weapon and ability
stay at T4 in the meantime.

**Orbital weapon with 0 orbit radius:** Not possible (minimum radius is always > 0
from config). Guard: if radius <= 0, default to 0.5u.

**Aura weapon at massive radius (Woodstock Spirit + Earl):** At max theoretical
radius (~3.5u), the aura covers a large area. Performance: spatial hash query on
a 3.5u circle touches ~4 cells. With sparse enemy distribution, this is ~0.1ms.
Acceptable.

**Boomerang weapon (Avocado Blades) returning to moved hero:** Boomerangs return
to hero's CURRENT position, not launch position. If the hero moves during the
boomerang's travel, the return arc curves. This creates interesting movement-based
gameplay.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Hero System | Position, facing, stats (damageMult, areaMult, cdr) |
| Damage System | calculateDamage() function |
| Spatial Hash | Enemy queries for hit detection |
| Object Pool | Projectile and zone entity pools |
| Config Loader | Weapon configs |
| Ability System | Modifier values for damage context |

### Downstream

| System | What it needs |
|--------|-------------|
| Evolution System | Weapon tier state for evolution check |
| Choice Matrix | Weapon slot state for offering logic |
| HUD | Weapon icons and tier display |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| All weapon base damage | balance-system.md 5.1 | Varies | Core DPS balance |
| All weapon cooldowns | balance-system.md 5.1 | Varies | Fire rate |
| `AUTO_AIM_RANGE` | 8.0u | 4.0-15.0u | How far auto-aim reaches |
| `PROJECTILE_DESPAWN_BUFFER` | 5.0u | 2.0-10.0u | Distance past viewport before despawn |
| `ORBITAL_HIT_COOLDOWN` | 0.3s | 0.1-0.5s | Per-enemy-per-disc hit cooldown |
| Aura tick rates | Per-weapon | 0.1-1.0s | Damage application frequency |

## Acceptance Criteria

- [ ] Each of 6 archetypes fires with correct behavior pattern
- [ ] Weapons auto-fire on cooldown (no player input needed)
- [ ] CDR correctly reduces cooldown: 0.6s base * (1 - 0.15 CDR) = 0.51s
- [ ] Proximity/Aura hits all enemies within radius
- [ ] Melee Front only hits enemies within the facing arc
- [ ] Melee Sides hits left and right simultaneously
- [ ] Projectiles travel in correct direction and despawn past viewport
- [ ] Drop zones persist for their full duration, damaging enemies per tick
- [ ] Orbitals orbit hero at correct radius and speed
- [ ] Orbital hit cooldown prevents same-frame re-damage per disc
- [ ] Tier upgrades change weapon behavior per weapons.md specifications
- [ ] Evolution transforms weapon in-place when triggered
- [ ] Hero can hold max 4 weapons simultaneously
- [ ] All 16 weapons function correctly at all 4 tiers
- [ ] Auto-aim targets nearest enemy within range
- [ ] Weapon fire resolves before pause takes effect on same frame
