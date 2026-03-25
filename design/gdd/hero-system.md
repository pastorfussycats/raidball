# Hero System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay
> **Last Updated**: 2026-03-23
> **Files**: `src/gameplay/hero.ts`, `src/entities/hero-entity.ts`

## Overview

The Hero System manages the player's character entity: movement, stat calculation
(base + meta upgrades + ability buffs), damage intake with invincibility frames,
death/revival, facing direction, and the hero's collision/rendering representation.
It is the central entity that every other gameplay system interacts with — weapons
fire from the hero, enemies target the hero, pickups are collected by the hero.

## Player Fantasy

The hero feels responsive and alive. Movement is instant and precise. Getting hit
has clear feedback (flash, screen shake, sound). The hero's stats visibly improve
throughout a run as abilities and meta upgrades stack. Each of the 4 heroes feels
mechanically distinct from the first second of play.

## Detailed Design

### Core Rules

1. One hero is active per run. Selected on the Hero Select screen.
2. The hero moves in world space based on Input System's `moveDirection` vector,
   multiplied by current move speed.
3. The hero's **effective stats** are calculated at run start (base + meta upgrades)
   and recalculated whenever an ability is acquired or upgraded.
4. The hero does NOT attack. Weapons auto-fire independently (Weapon System).
   The hero's role is movement and stat provision.
5. The hero has a **facing direction** determined by the last non-zero movement
   input. Facing direction is used by directional weapons (melee front, projectile
   forward direction).

### Hero Entity Properties

```typescript
interface IHeroEntity {
    // Identity
    heroId: HeroId;               // EARL | KAREN | CHAD | ZOE
    generation: Generation;        // BOOMER | GEN_X | MILLENNIAL | GEN_Z

    // Position
    worldX: number;
    worldY: number;
    facingAngle: number;           // radians, 0 = right, PI/2 = down (iso)

    // Effective Stats (base + meta + abilities, recalculated on change)
    maxHP: number;
    currentHP: number;
    moveSpeed: number;             // world units/second
    hpRegen: number;               // HP per second
    pickupRange: number;           // world units
    damageMult: number;            // global weapon damage multiplier
    armor: number;                 // flat damage reduction
    luck: number;                  // 0-10, affects Choice Matrix
    cdr: number;                   // 0.0-0.6 (capped at 60%)
    areaMult: number;              // weapon AoE multiplier
    revivals: number;              // remaining revival count

    // State
    invincible: boolean;
    invincibilityTimer: number;
    alive: boolean;
    weapons: IWeaponSlot[];        // max 4
    abilities: IAbilitySlot[];     // max 4
}
```

### Movement

```
velocityX = inputDirection.x * moveSpeed
velocityY = inputDirection.y * moveSpeed
newX = worldX + velocityX * dt
newY = worldY + velocityY * dt
```

After calculating new position, the Spatial Hash checks for solid collisions
with obstacles. If blocked, the hero slides along the obstacle edge (handled
by collision resolution).

**Facing direction:** Updated whenever `inputDirection` is non-zero:
```
if (isMoving) {
    facingAngle = atan2(inputDirection.y, inputDirection.x)
}
```

When the hero stops moving, `facingAngle` retains the last direction. This is
critical for directional weapons (melee front swings in facing direction).

### Stat Calculation

Effective stats are computed as:

```
effectiveStat = baseStat + metaUpgradeBonus + sum(abilityBonuses)
```

Specific formulas per stat:

| Stat | Formula |
|------|---------|
| maxHP | `base + (metaLevel * 10) + socialSecurityBonus` |
| moveSpeed | `base + (metaLevel * 0.1) + bootstrapsBonus + hustleCultureBurst` |
| hpRegen | `base + (metaLevel * 0.1) + socialSecurityRegenBonus` |
| pickupRange | `base * sideHustleMult + (metaLevel * 0.3)` |
| damageMult | `base + (metaLevel * 0.05)` |
| armor | `base + metaLevel` |
| luck | `min(base + metaLevel + fomoBonus, 10)` |
| cdr | `min(base + metaLevel * 0.02 + quietQuittingBonus + helicopterCDR, 0.60)` |
| areaMult | `base * (1 + woodstockBonus) + (metaLevel * 0.05)` |
| revivals | `metaLevel` |

Stats are recalculated:
- On run start (base + meta)
- On ability acquire (add ability bonus)
- On ability upgrade (recalculate ability bonus)
- On evolution trigger (evolution may modify stats)

### Damage Intake

When the hero is hit (collision event from Spatial Hash):

```
1. If hero.invincible → ignore hit, return
2. Calculate incoming damage:
   effectiveDamage = max(rawDamage - hero.armor, 1)  // minimum 1
3. hero.currentHP -= effectiveDamage
4. Trigger hit effects:
   - Set hero.invincible = true
   - Set hero.invincibilityTimer = INVINCIBILITY_DURATION (0.5s)
   - Screen shake (light)
   - Flash hero sprite (alpha oscillation)
   - Play hit SFX
   - Emit onHeroDamaged event (for HUD HP bar update)
5. Check death:
   if hero.currentHP <= 0:
       if hero.revivals > 0:
           triggerRevival()
       else:
           triggerDeath()
```

### Revival

```
hero.currentHP = 1
hero.revivals -= 1
hero.invincible = true
hero.invincibilityTimer = REVIVAL_INVINCIBILITY (2.0s)
// Visual: burst of light effect, brief slowdown
// Audio: revival chime
// Emit onHeroRevived event
```

### Death

```
hero.alive = false
hero.currentHP = 0
// Visual: death animation (hero collapses, fade to grey)
// Audio: death sound
// Freeze game for 1.5s (dramatic pause)
// Emit onHeroDied event → Scene Manager transitions to RESULTS (Run Failed)
// Cash earned this run: LOST (not banked)
```

### HP Regeneration

Applied every frame in the UPDATE phase:

```
if hero.alive && hero.currentHP < hero.maxHP:
    hero.currentHP = min(hero.currentHP + hero.hpRegen * dt, hero.maxHP)
```

Plus on-kill heal from Grill Master ability (applied via event listener on
enemy death events).

### Invincibility Timer

Updated every frame:

```
if hero.invincible:
    hero.invincibilityTimer -= dt
    if hero.invincibilityTimer <= 0:
        hero.invincible = false
        hero.sprite.alpha = 1.0  // restore full opacity
```

During invincibility, sprite alpha oscillates:
```
hero.sprite.alpha = 0.3 + 0.7 * abs(sin(elapsedTime * FLASH_RATE * PI))
```

### Weapon and Ability Slots

The hero holds references to equipped weapons and abilities:
- **Weapons:** max 4 slots. First slot is the starting weapon (assigned at run start).
  Additional weapons acquired via Choice Matrix.
- **Abilities:** max 4 slots. Acquired via Choice Matrix.

The hero does NOT manage weapon firing or ability effects — those systems read
from the hero's slot arrays and manage themselves.

### States and Transitions

| State | Description |
|-------|-------------|
| **ALIVE** | Normal gameplay. Movement, damage intake, regen active. |
| **INVINCIBLE** | Subset of ALIVE. Cannot take damage. Timer-based. |
| **REVIVING** | Brief state during revival burst. 2s invincibility follows. |
| **DEAD** | No movement, no updates. Run ends. |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Input System** | Inbound | Reads moveDirection, isMoving |
| **Spatial Hash** | Bidirectional | Registers hero position; receives collision events |
| **Damage System** | Inbound | Receives damage events (contact + projectile) |
| **Weapon System** | Outbound | Provides worldX, worldY, facingAngle, damageMult, areaMult, cdr |
| **Ability System** | Outbound | Provides stat bonuses; hero recalculates on ability change |
| **Loot & Pickup** | Outbound | Provides pickupRange for magnet queries |
| **XP & Level System** | Outbound | Receives level-up events |
| **HUD** | Outbound | Provides currentHP, maxHP for HP bar; provides weapon/ability slots |
| **Camera** | Outbound | Provides worldX, worldY, moveDirection for follow + look-ahead |
| **Config Loader** | Inbound | Reads hero base stats from heroes.json |
| **Meta Progression** | Inbound | Reads meta upgrade levels for stat calculation |
| **Isometric Renderer** | Outbound | Hero sprite positioned and depth-sorted |

## Formulas

### Movement Speed (effective)

```
effectiveSpeed = (baseSpeed + metaSpeedBonus + bootstrapsBonus + hustleBurst) * speedMultipliers
```

All speed bonuses are additive. No speed multipliers exist currently (could be
added for future debuffs like slow zones).

### Damage Taken

```
effectiveDamage = max(rawDamage - armor, 1)
```

### HP Regen per Second

```
healPerFrame = hpRegen * dt
currentHP = min(currentHP + healPerFrame, maxHP)
```

### Facing Angle

```
facingAngle = atan2(moveDirection.y, moveDirection.x)
```

Note: in isometric space, "right" on screen maps to `atan2(0, 1) = 0`.
The Weapon System uses this angle directly for projectile direction.

## Edge Cases

**Hero at exactly 0 HP with revival:** Revival triggers. HP set to 1. If
multiple damage sources hit on the same frame reducing HP below 0, the
overshoot is ignored (HP clamped at 0, then revival sets to 1).

**Armor exceeds damage:** Minimum 1 damage always dealt. Even with max armor
(base 4 + 6 meta = 10) and early-game Basic contact (8 damage), effective
damage = max(8-10, 1) = 1. Earl becomes very tanky early but not invincible.

**Speed stacking:** Bootstraps T4 (+1.2) + Hustle Culture T4 burst (+2.5) +
Earl base (3.2) + 8 meta levels (+0.8) = 7.7 u/s. Fast Basics move at 3.0 u/s.
Hero massively outruns them. This is intentional — speed investment pays off.

**Multiple abilities modifying same stat:** All bonuses are additive within their
type (flat + flat), then multiplicative across types (result * multiplier).
This follows the damage formula stacking order in balance-system.md.

**Hero switching mid-run:** Not supported. Hero is locked for the run.

**No input (AFK):** Hero stands still. Enemies approach and deal contact damage.
Without movement, hero dies quickly. This is intentional — bullet heaven
requires constant movement.

**Pickup range at 0:** Would mean no auto-collection. The hero would have to
walk directly over items. Not reachable in practice (minimum base is 1.2u).

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Input System | moveDirection, isMoving |
| Spatial Hash | Collision events, solid collision resolution |
| Config Loader | Base stats from heroes.json |
| Meta Progression | Meta upgrade levels for stat bonuses |

### Downstream

| System | What it needs |
|--------|-------------|
| Weapon System | Position, facing, damageMult, areaMult, cdr |
| Ability System | Stat recalculation triggers |
| Camera | Position, movement direction |
| HUD | HP, weapon slots, ability slots |
| Loot & Pickup | pickupRange |
| XP & Level | Level-up trigger target |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `INVINCIBILITY_DURATION` | 0.5s | 0.2-1.0s | Contact damage cooldown |
| `REVIVAL_INVINCIBILITY` | 2.0s | 1.0-3.0s | Revival protection window |
| `FLASH_RATE` | 10Hz | 5-20Hz | Invincibility visual feedback speed |
| `DEATH_PAUSE_DURATION` | 1.5s | 0.5-3.0s | Dramatic freeze on death |
| Hero base stats | See balance-system.md 1.2 | Per-stat ranges there | Core identity |

## Acceptance Criteria

- [ ] Hero moves in correct direction based on input (WASD + isometric mapping)
- [ ] Diagonal movement is same speed as cardinal (normalized)
- [ ] Hero stops at obstacle edges and slides along walls
- [ ] Facing direction updates on movement, retains on stop
- [ ] Damage reduces HP by (raw - armor, min 1)
- [ ] Invincibility frames prevent re-damage for 0.5s
- [ ] Hero sprite flashes during invincibility
- [ ] Revival triggers at 0 HP when revivals > 0: HP → 1, 2s invincibility
- [ ] Death triggers at 0 HP with 0 revivals: freeze, transition to results
- [ ] HP regen applies per-frame, capped at maxHP
- [ ] Effective stats correctly combine base + meta + abilities
- [ ] Each hero (Earl, Karen, Chad, Zoe) has distinct base stats matching balance-system.md
- [ ] Weapon slots max at 4, ability slots max at 4
- [ ] All 4 heroes feel mechanically distinct within 10 seconds of play
