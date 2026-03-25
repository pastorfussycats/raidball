# Ability System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay
> **Last Updated**: 2026-03-23
> **File**: `src/gameplay/ability-system.ts`

## Overview

The Ability System manages all 24 passive abilities: acquisition, tier upgrades
(T1-T4), effect application (stat buffs, on-kill triggers, timed pulses, debuff
application), and evolution pairing state. Abilities are the build-diversity layer —
they modify how weapons and the hero perform, and 16 of them serve as the second
half of evolution pairings. The system reads from the hero's ability slots and
applies effects to the appropriate systems each frame.

## Player Fantasy

Each ability pickup should feel like a meaningful build decision. "Do I take the
damage ability that pairs with my weapon for evolution, or the utility ability that
makes me faster?" Abilities that stack with weapons should produce visible,
compound power growth. On-kill abilities should create satisfying chain reactions
in dense waves.

## Detailed Design

### Core Rules

1. A hero can hold up to 4 abilities simultaneously.
2. Abilities are acquired and upgraded via the Choice Matrix.
3. Abilities are **passive** — they apply automatically with no player input.
4. Each ability has a single effect type and T1-T4 scaling values.
5. 16 abilities have evolution pairings (with a specific weapon). 8 are utility-only
   (no evolution).
6. All ability values are loaded from `abilities.json` config. No hardcoded values.

### Ability Slot Structure

```typescript
interface IAbilitySlot {
    abilityId: AbilityId;
    tier: number;               // 1-4
    generation: Generation;     // which gen this ability belongs to
    effectType: AbilityEffectType;
    evolutionWeaponId: WeaponId | null;  // null for utility abilities
    values: IAbilityTierValues; // current tier's numeric values
}
```

### Effect Types and Application

Each ability type applies its effect through a different mechanism:

#### STAT_MODIFIER (applies to hero stats)

Applied on acquire and recalculated on upgrade. Modifies hero effective stats.

| Ability | Effect |
|---------|--------|
| Social Security (B-2) | +maxHP, +hpRegen |
| Woodstock Spirit (B-3) | +areaMult |
| Bootstraps (B-4) | +moveSpeed (flat, passive) |
| Quiet Quitting (M-3) | +CDR (global) |
| Side Hustle (M-6) | *pickupRange (multiplier) |

Application: Hero System recalculates effective stats when these abilities are
acquired or upgraded.

#### FLAT_DAMAGE (adds to damage formula step 2)

Provides a flat additive bonus to every weapon hit.

| Ability | Effect |
|---------|--------|
| Lawn Maintenance (B-1) | +8/16/25/35 flat damage per hit |

Application: Damage System reads total flat bonuses from all equipped abilities
when constructing the damage context.

#### ON_KILL (triggers on enemy death)

Fires a callback whenever any enemy dies from any source.

| Ability | Effect |
|---------|--------|
| OK Boomer (M-1) | Chain lightning: arc damage to nearby enemies |
| Grill Master (B-6) | Heal hero for flat HP |
| Hustle Culture (M-5) | Grant temporary speed burst |

Application: Listen to the `onEnemyDeath` event. Execute effect at death position.
OK Boomer chain can itself cause kills, but chains DO NOT re-trigger OK Boomer
(prevents infinite loops).

#### TIMED_PULSE (fires on interval, independent of weapons)

Automatic periodic effect, separate from weapon cooldowns.

| Ability | Effect |
|---------|--------|
| TikTok Dance (Z-2) | Area burst damage every 5-8s around hero |

Application: Maintains its own timer in the ABILITY phase. On pulse, queries
spatial hash for enemies in radius and applies ability damage (through Damage
System's ability damage path).

#### ON_HIT (triggers per weapon hit)

Fires a callback on every weapon hit against an enemy.

| Ability | Effect |
|---------|--------|
| Cancel Culture (Z-4) | Apply vulnerability debuff to target |
| Mall Cop Energy (X-6) | % chance to stun target |
| Participation Points (M-4) | Add damage stack on target (per-target tracking) |

Application: Weapon System calls ability on-hit hooks after each hit resolves.
The ability applies its effect to the target enemy entity.

#### PROJECTILE_MODIFIER (modifies gun-type weapon projectiles)

Applied when projectile weapons fire, modifying the projectile properties.

| Ability | Effect |
|---------|--------|
| Stranger Danger (X-2) | +projectile speed |
| Lead Paint (X-3) | +projectile count |
| Avocado Toast (M-2) | +explosion on impact (splash damage) |
| Infinite Loop (Z-6) | +pierce count; orbital reverse sweep |

Application: Weapon System reads these modifiers when constructing projectile
entities. Values are applied at fire time, not retroactively to existing projectiles.

#### PULL (modifies aura weapons)

| Ability | Effect |
|---------|--------|
| Doomscrolling (Z-1) | Pull enemies toward hero when aura is active |

Application: In LATE_UPDATE, if hero has an active aura weapon AND Doomscrolling,
apply inward force to enemies within pull radius.

#### ECONOMY (modifies resource gains)

| Ability | Effect |
|---------|--------|
| Pension Plan (B-5) | Gold/cash multiplier on all sources |
| Mixtape Mastery (X-5) | XP multiplier on all kills |
| FOMO (Z-5) | +Luck, elite gold multiplier |

Application: Loot & Pickup System and XP & Level System read these multipliers
when calculating drop values and XP gain.

#### DURATION_MODIFIER (extends timed effects)

| Ability | Effect |
|---------|--------|
| Whatever Mom (X-4) | Duration multiplier on all lingering weapon effects |

Application: Weapon System reads this multiplier when setting zone durations,
slow durations, and lingering damage patch timers.

#### KNOCKBACK_MODIFIER

| Ability | Effect |
|---------|--------|
| Helicopter Parenting (X-1) | Knockback multiplier + CDR on knockback weapons |

Application: Knockback-applying weapons read this multiplier. CDR portion adds
to global CDR pool for qualifying weapons only.

#### CRIT (adds critical hit chance)

| Ability | Effect |
|---------|--------|
| Crypto Bro (Z-3) | +crit chance, +crit multiplier |

Application: Damage System rolls crit per hit using these values.

### Stacking Rules

- **Same ability:** Cannot equip duplicates. Upgrading increases tier (T1→T4).
- **Multiple stat modifiers:** All additive bonuses sum. All multipliers multiply.
- **Multiple on-hit effects:** All fire independently per hit.
- **Multiple on-kill effects:** All fire independently per kill.

### Evolution Tracking

The Ability System tracks which abilities are at T4. On each tier change, it
checks the evolution table:

```
if (ability.tier === 4 && ability.evolutionWeaponId !== null) {
    const pairedWeapon = hero.weapons.find(w => w.weaponId === ability.evolutionWeaponId)
    if (pairedWeapon && pairedWeapon.tier === 4) {
        emit('evolutionReady', { weaponId, abilityId, evolutionId })
    }
}
```

The Evolution System listens for `evolutionReady` and flags it for the Choice Matrix.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Hero System** | Outbound | Provides stat modifiers; triggers stat recalculation |
| **Damage System** | Outbound | Provides flat bonuses, crit values, on-hit effects |
| **Weapon System** | Outbound | Provides projectile modifiers, duration mults |
| **Loot & Pickup** | Outbound | Provides economy multipliers (cash, XP) |
| **XP & Level** | Outbound | Provides XP multiplier |
| **Enemy AI** | Outbound | Applies debuffs (stun, slow, vulnerability) |
| **Evolution System** | Outbound | Emits evolutionReady events |
| **Choice Matrix** | Inbound | Ability acquire and upgrade triggers |
| **Config Loader** | Inbound | Reads abilities.json for all tier values |
| **Game Loop** | Inbound | Timed pulse abilities update in UPDATE phase |
| **HUD** | Outbound | Ability icons and tier display |

## Formulas

All ability T1-T4 values are defined in balance-system.md Section 2.
This system applies them; it does not define them.

### Stat Modifier Application

```
effectiveStat = baseStat + sum(flatBonuses) + sum(metaBonuses)
effectiveStat *= product(multiplierBonuses)
```

### On-Kill Chain Prevention

```
if (killSource === 'OK_BOOMER_CHAIN'):
    skip OK Boomer trigger  // prevent infinite recursion
```

### Crit Roll

```
isCrit = Math.random() < cryptoBroCritChance
```

## Edge Cases

**Ability acquired when all 4 slots full:** Choice Matrix should not offer new
abilities when slots are full — only upgrades to existing abilities.

**OK Boomer chain kills triggering OK Boomer:** Explicitly prevented. Chain kills
from OK Boomer do NOT re-trigger OK Boomer. Chains resolve once per original kill.

**Participation Points on boss (long fight):** Stacks accumulate over the fight.
At T4: 8 stacks * 12% = 96% bonus. Stacks decay after 2s without hitting the
same target. The boss fight requires sustained engagement to maintain stacks.

**Multiple crit sources:** Currently only Crypto Bro provides crit. If future
abilities add crit, crit chances sum additively and crit multipliers use the
highest value (not multiplicative stack).

**Doomscrolling without aura weapon:** Pull effect does nothing. It only activates
when the hero has at least one PROXIMITY_AURA weapon equipped.

**Ability upgrade during active effect:** If TikTok Dance upgrades mid-timer, the
new values apply on the NEXT pulse (current pulse completes at old values).

**Mall Cop Energy stun on stunned enemy:** Refreshes stun duration. Does not stack.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Choice Matrix | Acquire and upgrade triggers |
| Config Loader | Ability configs with tier values |

### Downstream

| System | What it needs |
|--------|-------------|
| Hero System | Stat modifiers |
| Damage System | Flat bonuses, crit, on-hit effects |
| Weapon System | Projectile/duration modifiers |
| Loot & Pickup / XP & Level | Economy multipliers |
| Evolution System | Evolution readiness |

## Tuning Knobs

All 24 abilities' T1-T4 values are tuning knobs — see balance-system.md Section 2
for the full table. Each value is loaded from config.

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| OK Boomer chain limit | 3 | 1-5 | Max chain hops. More = stronger AOE clear. |
| TikTok Dance interval | 5-8s by tier | 3-12s | Pulse frequency |
| Mall Cop Energy stun chance | 8-28% by tier | 5-40% | Crowd control frequency |
| Participation Points decay | 1.5-2.0s | 1.0-3.0s | Stack maintenance difficulty |
| Doomscrolling pull force | 1.0-2.8 u/s | 0.5-4.0 u/s | Pull aggression |

## Acceptance Criteria

- [ ] All 24 abilities loadable from config and functional at T1-T4
- [ ] Stat modifier abilities correctly update hero effective stats
- [ ] Lawn Maintenance T4: every weapon hit deals +35 flat damage (before multipliers)
- [ ] OK Boomer: chain triggers on kill, chains do NOT re-trigger OK Boomer
- [ ] Grill Master: heals hero on every kill
- [ ] Hustle Culture: speed burst on kill, timer resets on subsequent kills
- [ ] TikTok Dance: timed pulse fires at correct interval with correct damage
- [ ] Cancel Culture: debuffed enemies take increased damage from all sources
- [ ] Mall Cop Energy: stun triggers at correct probability
- [ ] Participation Points: stacks accumulate per target, decay correctly
- [ ] Crypto Bro: crits produce visually distinct (yellow, larger) damage numbers
- [ ] Doomscrolling: enemies pulled inward only when aura weapon is equipped
- [ ] Lead Paint: extra projectiles distribute evenly in spread
- [ ] Economy abilities (Pension Plan, Mixtape Mastery, FOMO) modify drops correctly
- [ ] Evolution readiness detected when weapon T4 + ability T4
- [ ] Max 4 ability slots enforced
- [ ] Ability upgrade applies new values correctly (no stale values)
