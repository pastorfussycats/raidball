# Damage System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Gameplay
> **Last Updated**: 2026-03-23
> **File**: `src/systems/damage-system.ts`

## Overview

The Damage System is a pure calculation module. It takes a weapon hit event (or
contact damage event) as input, runs it through the damage formula chain, applies
modifiers from abilities and debuffs, and outputs a final damage number. It does
NOT own entities, manage HP, or handle collision — it is called BY other systems
when damage needs to be computed. This separation keeps the formula chain testable
and centralized.

## Player Fantasy

Big numbers that feel earned. Early hits feel precise and measured. Late-game
evolved weapons with stacked abilities produce satisfying damage spikes that
visually melt enemy crowds. The player should feel every investment in damage
abilities compounding.

## Detailed Design

### Core Rules

1. The Damage System is **stateless**. It takes input, returns output. No per-frame
   update. No entities owned.
2. Every point of damage in the game flows through one function: `calculateDamage()`.
3. The formula chain has a strict order. Modifiers are applied in sequence, not
   ad-hoc. Changing the order changes the math.
4. Damage numbers are always integers (floored after final calculation).

### The Damage Formula Chain

```typescript
function calculateDamage(context: IDamageContext): IDamageResult {
    // Step 1: Base weapon damage
    let damage = context.weaponBaseDamage;

    // Step 2: Flat ability bonuses (additive)
    damage += context.flatBonuses;  // e.g., Lawn Maintenance T4 = +35

    // Step 3: Hero damage multiplier
    damage *= context.heroDamageMult;  // e.g., Chad = 1.15, + meta

    // Step 4: Ability percentage multipliers (multiplicative stack)
    damage *= context.abilityMultiplier;  // product of all % buffs

    // Step 5: Target vulnerability (Cancel Culture debuff)
    damage *= context.targetVulnerability;  // 1.0 default, up to 1.25

    // Step 6: Critical hit
    if (context.isCritical) {
        damage *= context.critMultiplier;  // Crypto Bro: up to 2.25x
    }

    // Step 7: Floor to integer
    damage = Math.floor(damage);

    // Step 8: Minimum damage
    damage = Math.max(damage, 1);

    return {
        finalDamage: damage,
        isCritical: context.isCritical,
        damageType: context.damageType
    };
}
```

### Damage Context (Input)

```typescript
interface IDamageContext {
    // Source
    weaponBaseDamage: number;       // From weapon tier table
    weaponId: WeaponId;
    damageType: DamageType;         // WEAPON | CONTACT | ABILITY | EVOLUTION

    // Hero modifiers
    heroDamageMult: number;         // Hero base + meta upgrades
    flatBonuses: number;            // Sum of all flat ability bonuses (Lawn Maintenance)

    // Ability modifiers
    abilityMultiplier: number;      // Product of all % multipliers
    isCritical: boolean;            // Roll result from Crypto Bro
    critMultiplier: number;         // Crypto Bro tier value (1.5-2.25x)

    // Target modifiers
    targetVulnerability: number;    // Cancel Culture debuff (1.0-1.25x)
    targetArmor: number;            // Only for hero damage intake (mobs have no armor)

    // Context
    sourceEntity: IEntity;          // Who dealt it
    targetEntity: IEntity;          // Who receives it
}
```

### Damage Result (Output)

```typescript
interface IDamageResult {
    finalDamage: number;            // Integer, min 1
    isCritical: boolean;            // For VFX (larger damage number, different color)
    damageType: DamageType;         // For sound selection
}
```

### Damage Types

| Type | Source | Notes |
|------|--------|-------|
| WEAPON | Player weapons hitting enemies | Full formula chain |
| CONTACT | Enemy collision with hero | Simple: rawDamage - hero.armor, min 1 |
| ABILITY | Ability direct damage (TikTok Dance pulse, OK Boomer chain) | Uses ability damage value, NOT weapon formula |
| EVOLUTION | Evolution special effects | Uses evolution-specific damage |
| PROJECTILE | Enemy ranged projectile hitting hero | Same as CONTACT but from projectile |

### Contact Damage (Simplified Path)

When enemies hit the hero, the formula is simpler — no weapon chain:

```
effectiveDamage = max(enemy.contactDamage - hero.armor, 1)
```

No crits, no ability multipliers, no vulnerability. Just raw damage minus armor.

### Ability Damage (Independent Path)

Some abilities deal damage directly (not through weapons):
- **TikTok Dance:** Timed burst, fixed damage value from ability tier
- **OK Boomer:** Chain lightning on kill, fixed arc damage from ability tier

These use the ability's own damage value and are affected by:
- Hero Area Mult (for radius-based ability damage)
- Target vulnerability (Cancel Culture debuff)
- NOT affected by hero Damage Mult or flat weapon bonuses (they're ability damage)

### Critical Hit Resolution

Crypto Bro ability provides crit chance. Rolled per hit:

```
roll = random(0, 1)
isCritical = roll < cryptoBroCritChance  // 5%-20% by tier
critMultiplier = cryptoBroCritMultiplier  // 1.5-2.25 by tier
```

If the hero does not have Crypto Bro, `isCritical` is always false.

### Damage Number Display

After `calculateDamage()` returns, the calling system:
1. Applies damage to target HP
2. Spawns a **damage number** VFX from the Object Pool
3. Damage number properties:
   - Normal hit: white text, small size, floats upward
   - Critical hit: yellow text, larger size, bounces upward with emphasis
   - Ability damage: blue text
   - Healing: green text (positive number)

### On-Kill Processing

When damage reduces an enemy's HP to 0:

1. **Kill event emitted** — listened to by:
   - Loot & Pickup (spawn drops)
   - XP & Level (add XP)
   - OK Boomer ability (trigger chain lightning)
   - Grill Master ability (trigger on-kill heal)
   - Hustle Culture ability (trigger speed burst)
   - Participation Points (reset stacks on target death)
2. **Enemy returned to Object Pool**
3. **Death VFX spawned**

### Debuff Tracking

The Damage System does not own debuffs but reads them from targets:

| Debuff | Source | Effect | Duration |
|--------|--------|--------|----------|
| Cancelled | Cancel Culture ability | +10-25% vulnerability | 2.0-3.5s |
| Data Corruption | Floppy Disc Orbit T3+ | +10-15% vulnerability | 1.5-2.0s |
| Slowed | Various weapons | No damage effect (movement only) | Varies |
| Stunned | Mall Cop Energy | No damage effect (prevents actions) | 0.5-1.0s |

Vulnerability debuffs stack multiplicatively:
```
totalVulnerability = cancelledMult * dataCorruptionMult
```

Example: Cancelled T4 (1.25) * Data Corruption T4 (1.15) = 1.4375x damage.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Weapon System** | Inbound | Calls calculateDamage() with weapon context |
| **Spatial Hash** | Inbound | Contact damage events call simplified path |
| **Hero System** | Inbound | Provides hero stats for formula; receives damage results |
| **Enemy AI** | Inbound | Enemy HP modified by damage result |
| **Ability System** | Inbound | Provides modifier values; some abilities call directly |
| **Loot & Pickup** | Outbound | Kill events trigger drops |
| **XP & Level** | Outbound | Kill events trigger XP gain |
| **Object Pool** | Outbound | Spawns damage number VFX |
| **Config Loader** | Inbound | Reads weapon damage values, ability multiplier values |

## Formulas

### Full Weapon Damage Chain

```
finalDamage = floor(max(
    (weaponBase + flatBonuses) * heroDmgMult * abilityMult * vulnerability * critMult,
    1
))
```

### Contact Damage

```
finalDamage = max(rawDamage - heroArmor, 1)
```

### Expected DPS (for balance reference)

```
weaponDPS = finalDamagePerHit * hitsPerSecond
totalDPS = sum(all equipped weapon DPS values)
```

See balance-system.md Section 5.3 for full DPS verification table.

### Crit Expected Value

```
expectedDamageMult = (1 - critChance) * 1.0 + critChance * critMultiplier
```

At Crypto Bro T4: `0.80 * 1.0 + 0.20 * 2.25 = 1.25x` average damage increase.

## Edge Cases

**Damage overflow:** Final damage is capped at `MAX_SAFE_INTEGER`. Not reachable
in practice but guarded.

**Multiple vulnerability debuffs:** Stack multiplicatively (not additively). Two
25% debuffs = 1.25 * 1.25 = 1.5625x, not 1.50x.

**Weapon hits dead enemy:** If an enemy dies to hit A and hit B arrives same frame,
hit B is discarded (enemy already dead/despawned). The pool release clears the
entity from the spatial hash, preventing subsequent hits.

**Zero base damage weapon:** Not possible in current design. All weapons have
base damage > 0. Guard: if `weaponBaseDamage <= 0`, return damage = 1.

**Armor exceeding damage (hero intake):** Max armor reachable: base 4 (Earl) +
6 meta = 10. Minute-1 Basic contact: 8. Effective: max(8-10, 1) = 1. Earl takes
1 damage per contact from minute-1 basics. By minute 3, Basic contact is 12 — back
to meaningful damage (12-10 = 2).

**Critical hit on DOT/aura:** Crits roll per-tick for aura/DOT weapons. At 20%
crit chance and 3.33 ticks/sec (Vinyl Hum T4), expect ~0.67 crits/sec. This
creates satisfying yellow number pops amidst normal white numbers.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Config Loader | Weapon damage values, ability modifier values |

### Downstream

| System | What it needs |
|--------|-------------|
| Weapon System | calculateDamage() call |
| Hero System | Damage intake path |
| All kill-triggered abilities | Kill event emission |
| Loot & Pickup | Kill event → drops |
| XP & Level | Kill event → XP |
| HUD | Damage number display |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `MIN_DAMAGE` | 1 | 1 (don't change) | Prevents invincibility exploits |
| Weapon base damage values | See balance-system.md 5.1 | Varies | Core balance |
| Flat ability bonuses | See balance-system.md Section 2 | Varies | Additive damage layer |
| Crit chance / multiplier | See Crypto Bro values | 0-30% / 1.0-3.0x | Variance and spike damage |
| Vulnerability debuff values | See Cancel Culture, Floppy Disc | 0-30% | Target debuff impact |

## Acceptance Criteria

- [ ] Formula chain order matches specification: base → flat → heroMult → abilityMult → vulnerability → crit
- [ ] Final damage is always an integer (floored)
- [ ] Final damage is always >= 1 (minimum damage)
- [ ] Contact damage uses simplified path: rawDamage - armor, min 1
- [ ] Critical hits produce larger, yellow damage numbers
- [ ] Cancel Culture debuff increases damage from ALL sources on debuffed target
- [ ] Multiple vulnerability debuffs stack multiplicatively
- [ ] Kill events trigger: loot drops, XP gain, on-kill abilities
- [ ] Dead enemies cannot be hit again (no double-kill, no phantom damage)
- [ ] Damage numbers spawn from Object Pool (no runtime allocation)
- [ ] Verify Example 1 from balance-system.md: Earl Vinyl Hum T1 vs Basic = 8 per tick
- [ ] Verify Example 2: Chad Dial-Up Burst T3 + Lawn Maintenance T2 = 43.7 per round
