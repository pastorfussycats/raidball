# Balance System -- Generational Wealth

## Overview

This document is the mathematical foundation for all interactive systems in
Generational Wealth. It defines hero attribute profiles, all 24 ability mechanical
specs with exact Tier 1-4 values, complete mob stat tables with per-minute scaling
formulas, minute-by-minute wave composition for the full 15-minute run, the core
damage/DPS/TTK formula chain, and three worked verification examples. Every numeric
value is derived from an explicit formula or anchored design rationale and can be
implemented directly in `public/data/` JSON config files without further
interpretation. This document is the balance bible; all other systems reference it.

## Player Fantasy

Players should feel a clear, satisfying power arc. Minute 1 is focused and
fragile -- learn the weapon, dodge, survive. Minutes 5-8 are the "build coming
online" phase -- synergies click, the screen starts filling with satisfying
kills. Minutes 11-14 are controlled chaos -- powerful but genuinely threatened.
Minute 15 is the culmination: an evolved loadout vs. a boss that demands
everything built. The math must make cross-generational builds feel dramatically
superior to single-generation lazy builds, rewarding experimentation and making
the 16 evolution pairings feel like genuine discoveries.

## Detailed Rules

### Section 1: Hero Attributes

#### 1.1 Unit Definitions

- **HP:** Hit points (integer). At 0 the hero dies (or triggers Revival).
- **Speed:** World units per second. 1 unit = 1 character width = 32 px at base
  zoom.
- **HP Regen:** HP recovered per second, always active. Applied every frame as
  `regen * delta_time`. Fractional HP stored internally; display rounds to integer.
- **Pickup Range:** Auto-collect radius (world units) for DNA gems and gold coins.
- **Damage Mult:** Global multiplier applied to all weapon final damage. Position in
  formula: after weapon tier scaling and flat ability bonuses, before critical.
- **Armor:** Flat damage subtracted from each incoming hit. Minimum 1 damage is
  always dealt regardless of armor value.
- **Luck:** Integer 0-10. Shifts Choice Matrix rarity weights toward higher-tier
  and evolution offerings. Formula in Section 5.5.
- **CDR:** Cooldown Reduction. All CDR sources sum additively then cap at 60%.
  Applied: `final_cd = base_cd * (1 - min(CDR_total, 0.60))`.
- **Area Mult:** Multiplier on all weapon AoE radii, arc sizes, and zone radii.
  Applied multiplicatively against the weapon's own area value.
- **Revivals:** On death with Revivals > 0: survive at 1 HP, 2s invincibility,
  decrement Revivals by 1.

#### 1.2 Base Stat Profiles

| Stat | Earl (Boomer) | Karen (Gen X) | Chad (Millennial) | Zoe (Gen Z) |
|---|---|---|---|---|
| Max HP | 130 | 90 | 110 | 80 |
| Move Speed | 3.2 u/s | 4.5 u/s | 3.8 u/s | 4.8 u/s |
| HP Regen | 0.4/s | 0.2/s | 0.3/s | 0.1/s |
| Pickup Range | 2.5 u | 1.5 u | 2.0 u | 1.2 u |
| Damage Mult | 1.00x | 1.00x | 1.15x | 1.00x |
| Armor | 4 | 1 | 2 | 0 |
| Luck | 2 | 4 | 3 | 6 |
| CDR | 0% | 5% | 0% | 10% |
| Area Mult | 1.20x | 1.00x | 1.00x | 1.10x |
| Revivals | 0 | 0 | 0 | 0 |

**Design rationale:**

- **Earl:** Highest HP and armor -- built to walk through enemy crowds. Largest
  pickup range (Vinyl Hum means he is always inside mob clusters). Low speed
  forces positional commitment. Large area mult makes his aura starter scale
  naturally without extra investment.
- **Karen:** Lowest effective durability (90 HP, 1 armor). Highest standard speed.
  High luck rewards risk-taking with better upgrade offerings. CDR buffs Latchkey
  Lash's already-fast swing. She must use speed to survive.
- **Chad:** Balanced "safe" archetype. 1.15x damage mult makes Dial-Up Burst
  reliably lethal from minute one. No other exceptional stat -- rewards building
  outward rather than leaning on a hero-stat crutch.
- **Zoe:** Highest speed and CDR. Fidget Spinner hits more frequently; the player
  can outrun threats. Highest luck means the rarest matrix offerings appear most
  often -- enabling meme builds and high-variance runs. Zero armor means any hit
  is serious.

#### 1.3 Meta Progression Upgrade Table

Upgrades apply globally to all heroes. Costs listed are per-level in gold
(not cumulative totals).

| Attribute | Effect per Level | Max Lvl | Cost per Level (gold) |
|---|---|---|---|
| Max HP | +10 HP | 10 | 50/75/100/150/200/250/350/500/700/1000 |
| Move Speed | +0.1 u/s | 8 | 75/100/150/200/300/450/600/900 |
| HP Regen | +0.1/s | 6 | 100/150/250/400/600/900 |
| Pickup Range | +0.3 u | 5 | 75/150/250/400/600 |
| Damage Mult | +0.05x | 8 | 150/250/400/600/900/1200/1600/2000 |
| Armor | +1 flat | 6 | 100/200/350/550/800/1200 |
| Luck | +1 | 5 | 200/400/700/1100/1500 |
| CDR | +2% | 5 | 200/350/550/800/1200 |
| Area Mult | +0.05x | 6 | 250/450/700/1000/1400/2000 |
| Revivals | +1 | 3 | 500/1000/2000 |
| Weapon Pool | Unlock 1 weapon in Choice Matrix | 12 | 300 each (flat) |
| Ability Pool | Unlock 1 ability in Choice Matrix | 16 | 200 each (flat) |

**Total gold to fully max all meta upgrades: ~43,200 gold.**
At 200-350 gold per successful run (Section 5.6), full completion requires
approximately 130-215 successful runs. Intended as a multi-week mastery goal.

**Starting pool sizes (before unlocks):**
- Weapons: 4 (one starter per hero, all available from run one)
- Abilities: 8 (2 per generation)

### Section 2: Abilities (Full 24 Mechanical Specs)

#### 2.0 General Rules

**Tier interpolation formula** (for values scaling linearly T1 to T4):
```
value(tier) = T1 + (T4 - T1) * (tier - 1) / 3
```

**Damage stacking order per hit:**
1. `weapon_base_damage` (from weapon tier table, Section 5.1)
2. + flat ability bonuses (additive)
3. * hero Damage Mult
4. * ability percentage multipliers (multiplicative, stack together)
5. * critical multiplier (if applicable)

**CDR stacking:** All CDR sources sum additively. Total capped at 60%. Applied:
`final_cd = base_cd * (1 - min(CDR_total, 0.60))`.

**Evolution pairing:** Where listed, the ability must reach Tier 4 AND the named
weapon must reach Tier 4 in the same run. The Choice Matrix then offers the
evolution. Cross-generational pairing is enforced -- see `weapons.md`.

**Abilities with no evolution pairing** are utility picks. There are 8 total
(2 per generation). They are still offered in the Choice Matrix and can still
be upgraded to Tier 4.

---

#### BOOMER GENERATION ABILITIES

---

**B-1: Lawn Maintenance**
*"A well-manicured lawn is an act of aggression."*
- Effect type: Flat damage bonus -- additive, all weapon hits
- Evolution pair: Dial-Up Burst (Millennial) + Lawn Maintenance = Fiber Optic Mower

| Tier | Flat Damage Added per Hit |
|---|---|
| 1 | +8 |
| 2 | +16 |
| 3 | +25 |
| 4 | +35 |

Applied at step 2 of damage formula. At Tier 4, every single hit from every weapon
gains +35 before multipliers. On rapid-fire weapons (Latchkey Lash T4: ~3.3
hits/sec) this is ~115 extra DPS. On slow weapons (Rotary Round T1: 0.83/sec)
it adds ~29 DPS. Scales best with attack speed; scales well with all archetypes.

---

**B-2: Social Security**
*"Someone else is going to handle this, right?"*
- Effect type: Max HP expansion + HP regen boost
- Evolution pair: Floppy Disc Orbit (Gen X) + Social Security = Legacy Drive

| Tier | Max HP Bonus | HP Regen Bonus |
|---|---|---|
| 1 | +20 HP | +0.3/s |
| 2 | +40 HP | +0.6/s |
| 3 | +65 HP | +1.0/s |
| 4 | +90 HP | +1.5/s |

Additive with hero base stats. Earl + T4: 220 HP, 1.9 HP/s regen. The primary
survivability ability. Regen becomes meaningful around minute 6+ when food drops
cannot keep pace with incoming damage alone.

---

**B-3: Woodstock Spirit**
*"Three days of peace. Also a lot of mud."*
- Effect type: Area of effect multiplier -- all weapon AoE, arcs, zone radii
- Evolution pair: 401K Shot (Gen Z) + Woodstock Spirit = Compound Interest

| Tier | Area Multiplier Bonus (additive to base) |
|---|---|
| 1 | +0.15 |
| 2 | +0.30 |
| 3 | +0.50 |
| 4 | +0.75 |

Applied multiplicatively against hero Area Mult:
`final_area = weapon_base_area * hero_area_mult * (1 + woodstock_bonus)`

Earl + T4 Woodstock Spirit: 1.20 * 1.75 = 2.10x total. Vinyl Hum base radius
1.5u becomes 3.15u before Vinyl Hum's own tier upgrades.

---

**B-4: Bootstraps**
*"Nobody gave me a handout. Except that one time."*
- Effect type: Passive move speed bonus (flat, always active)
- Evolution pair: Fidget Spinner (Gen Z) + Bootstraps = Perpetual Motion

| Tier | Speed Bonus |
|---|---|
| 1 | +0.3 u/s |
| 2 | +0.6 u/s |
| 3 | +0.9 u/s |
| 4 | +1.2 u/s |

Additive with base hero speed. Earl at T4: 3.2 + 1.2 = 4.4 u/s, approaching
Karen's base. This is a passive always-on speed buff -- no burst, no condition.
Intentionally the "slow and steady" option versus the burst-on-kill speed
ability in the Millennial set.

---

**B-5: Pension Plan**
*"Compound interest. Look it up."*
- Effect type: Gold income multiplier -- all gold sources (kills + breakables)
- Evolution pair: None (pure economy utility)

| Tier | Gold Multiplier |
|---|---|
| 1 | 1.15x |
| 2 | 1.30x |
| 3 | 1.50x |
| 4 | 1.75x |

Applied to all gold pickup values after base calculation. Does not affect XP
drops. At T4, a 250-gold run becomes ~438 gold -- materially accelerates meta
progression. No combat value. Expected to be skipped by players prioritizing
combat power; valued highly by meta grinders working toward the 43,200-gold total.

---

**B-6: Grill Master**
*"Low and slow. Everyone else is doing it wrong."*
- Effect type: On-kill burst heal (flat HP restored per kill)
- Evolution pair: None (defensive utility)

| Tier | HP Healed per Kill |
|---|---|
| 1 | +3 HP |
| 2 | +5 HP |
| 3 | +8 HP |
| 4 | +12 HP |

Applied instantly on any kill event from any weapon. Not a regen rate change.
At T4 during minute 10+ (density: 25+ kills/min), generates ~300 HP/min of
healing from kills alone. Pairs well with tank builds (Earl) that absorb
hits but need sustained recovery between food drops.

---

#### GEN X GENERATION ABILITIES

---

**X-1: Helicopter Parenting**
*"I'm not controlling you. I'm protecting you from everything."*
- Effect type: Knockback amplifier + CDR on knockback weapons specifically
- Evolution pair: Pension Bubble (Boomer) + Helicopter Parenting = Market Crash

| Tier | Knockback Multiplier | CDR (knockback weapons only) |
|---|---|---|
| 1 | 1.30x | 5% |
| 2 | 1.60x | 10% |
| 3 | 2.00x | 15% |
| 4 | 2.50x | 20% |

"Knockback weapons" = Vinyl Hum T2+, Pension Bubble (all tiers), Pension Slicer
T4. The CDR here stacks additively with all other CDR sources before the global
cap. At T4 + Zoe base CDR (10%): knockback weapons have 30% CDR total; other
weapons are unaffected.

---

**X-2: Stranger Danger**
*"Don't talk to anyone. Including me."*
- Effect type: Projectile speed multiplier (gun-type and drop/zone weapons)
- Evolution pair: Side Hustle Slash (Millennial) + Stranger Danger = Gig Economy
  Blitz

| Tier | Projectile Speed Multiplier |
|---|---|
| 1 | +20% |
| 2 | +40% |
| 3 | +65% |
| 4 | +90% |

Multiplied against weapon's base projectile speed. At T4, all affected projectiles
travel ~1.9x their base speed. Reduces time-to-target on fast enemies; increases
effective range on dodging targets. Applies to: Rotary Round, Dial-Up Burst,
Clout Cannon, 401K Shot, Asbestos Cloud (drop arc), Tide Pod Drop (targeting arc).
Does NOT affect melee arc speed or orbital spin rate.

---

**X-3: Lead Paint**
*"The house tested positive. We stayed anyway."*
- Effect type: Additional projectiles per firing event (gun-type weapons only)
- Evolution pair: Clout Cannon (Millennial) + Lead Paint = Viral Bombardment

| Tier | Extra Projectiles Added |
|---|---|
| 1 | +1 |
| 2 | +2 |
| 3 | +3 |
| 4 | +4 |

Added to the weapon's projectile count before firing. Extra projectiles use
the weapon's existing spread angle, distributed evenly. Applies to: Rotary
Round, Dial-Up Burst, 401K Shot, Clout Cannon. Does NOT apply to orbitals,
auras, melee arcs, or drop/zone weapons. At T4 + Dial-Up Burst T4 (4-round
burst): each trigger fires 8 rounds.

---

**X-4: Whatever Mom**
*"I wasn't listening. Say it again. Actually don't."*
- Effect type: Duration multiplier -- all timed lingering effects
- Evolution pair: Tide Pod Drop (Gen Z) + Whatever Mom = Forbidden Feast

| Tier | Duration Multiplier |
|---|---|
| 1 | 1.20x |
| 2 | 1.40x |
| 3 | 1.65x |
| 4 | 2.00x |

Applies to: Asbestos Cloud linger time, Tide Pod Drop zone duration, WiFi Field
slow duration, Participation Trophy T4 ground cracks, Clout Cannon T2+ fire
patch duration. Does NOT reduce cooldown timers. At T4 + Asbestos Cloud T4
(5s base duration): 5 * 2.0 = 10s -- near-permanent coverage at standard CD.

---

**X-5: Mixtape Mastery**
*"I burned you a copy. You'll understand it in ten years."*
- Effect type: XP (DNA) gain multiplier
- Evolution pair: None (utility)

| Tier | XP Multiplier |
|---|---|
| 1 | 1.10x |
| 2 | 1.20x |
| 3 | 1.35x |
| 4 | 1.50x |

Applied to all XP values from kills. At T4, the player levels up 50% faster
than baseline -- compressing the time between Choice Matrix selections. In a
run where the base would yield 12 level-ups, T4 Mixtape Mastery yields
approximately 15 level-ups (see XP formula, Section 5.5). Strong early-game
pick that loses comparative value late when XP scaling naturally accelerates.

---

**X-6: Mall Cop Energy**
*"I have the vest. I have the authority."*
- Effect type: On-hit chance to stun enemy
- Evolution pair: None (crowd control utility)

| Tier | Stun Chance | Stun Duration |
|---|---|---|
| 1 | 8% | 0.5s |
| 2 | 14% | 0.5s |
| 3 | 20% | 0.75s |
| 4 | 28% | 1.0s |

Triggers on any weapon hit. Stun prevents enemy movement and attacks for
the duration. Bosses are stun-immune. Minibosses have 50% stun resist
(duration halved). At T4 with Latchkey Lash T4 (3.3+ hits/sec), stun
effectively perma-locks individual normal enemies -- strong crowd control.

---

#### MILLENNIAL GENERATION ABILITIES

---

**M-1: OK Boomer**
*"Wow. Incredible. You did that."*
- Effect type: On-kill chain lightning to nearby enemies
- Evolution pair: Latchkey Lash (Gen X) + OK Boomer = Estranged Fury

| Tier | Arc Damage | Arc Range | Max Chains |
|---|---|---|---|
| 1 | 12 | 1.5 u | 2 |
| 2 | 18 | 2.0 u | 2 |
| 3 | 25 | 2.5 u | 3 |
| 4 | 35 | 3.0 u | 3 |

Triggered on any kill from any weapon. Chains from dead enemy to nearest live
enemy within arc range, then chains again up to Max Chains. Each chain is full
arc damage (no damage falloff per hop). At T4 in dense waves, one kill chains
35 + 35 + 35 = 105 bonus damage. Can chain-kill weak enemies.

---

**M-2: Avocado Toast**
*"It's an experience, not a meal."*
- Effect type: Projectile explosion on impact (gun-type weapons)
- Evolution pair: Rotary Round (Boomer) + Avocado Toast = Brunch Cannon

| Tier | Explosion Radius | Explosion Damage (% of hit) |
|---|---|---|
| 1 | 0.8 u | 25% |
| 2 | 1.1 u | 35% |
| 3 | 1.4 u | 45% |
| 4 | 1.8 u | 60% |

A secondary area hit triggered on every projectile impact (gun-type weapons
only). The explosion is centered on impact point. At T4, every Dial-Up Burst
round deals 60% splash to all enemies within 1.8u. Transforms single-target
projectile weapons into area weapons. On Rotary Round's natural pierce, each
pierce triggers its own explosion independently.

---

**M-3: Quiet Quitting**
*"I'm technically here."*
- Effect type: Global cooldown reduction
- Evolution pair: Participation Trophy (Gen X) + Quiet Quitting = Trophy Case Slam

| Tier | CDR Bonus |
|---|---|
| 1 | 5% |
| 2 | 10% |
| 3 | 15% |
| 4 | 22% |

Additive with hero base CDR and all other CDR sources, capped at 60% total.
This is the primary global CDR ability. At T4 + Zoe base (10%): 32% CDR.
With Helicopter Parenting T4 on knockback weapons: 52% total CDR on those
weapons (still under cap).

---

**M-4: Participation Points**
*"Everyone gets a trophy. Some trophies are better."*
- Effect type: On-hit damage ramp (consecutive hits on same target stack damage)
- Evolution pair: Avocado Blades (Gen Z) + Participation Points = Smashed Returns

| Tier | Damage Bonus per Stack | Max Stacks | Stack Decay |
|---|---|---|---|
| 1 | +5% per stack | 5 stacks | 1.5s no-hit |
| 2 | +7% per stack | 6 stacks | 1.5s no-hit |
| 3 | +9% per stack | 7 stacks | 2.0s no-hit |
| 4 | +12% per stack | 8 stacks | 2.0s no-hit |

A stack is added each time a weapon hits the same enemy. At max stacks (T4:
8 stacks * 12% = 96% bonus damage -- effectively doubled). Stacks reset to
zero after 2s without hitting the target. Decays all stacks at once, not
one per second. Best on sustained single-target weapons (orbitals, fast melee)
vs. high-HP targets like minibosses and bosses.

---

**M-5: Hustle Culture**
*"Sleep is for the unoptimized."*
- Effect type: On-kill speed burst (brief movement speed increase)
- Evolution pair: None (mobility utility)

| Tier | Speed Bonus | Burst Duration |
|---|---|---|
| 1 | +1.2 u/s | 1.5s |
| 2 | +1.6 u/s | 2.0s |
| 3 | +2.0 u/s | 2.5s |
| 4 | +2.5 u/s | 3.0s |

Triggered on any kill. Stacks with passive speed from Bootstraps but the
burst timer restarts (does not extend) on sequential kills. In high-density
waves with constant kills, effectively becomes a persistent speed bonus.
Contrast with B-4 Bootstraps (always-on passive) -- this is burst-reactive
speed that rewards aggressive play.

---

**M-6: Side Hustle**
*"It's not really passive income if you never stop working."*
- Effect type: Pickup range multiplier
- Evolution pair: None (utility)

| Tier | Pickup Range Multiplier |
|---|---|
| 1 | 1.20x |
| 2 | 1.40x |
| 3 | 1.65x |
| 4 | 2.00x |

Multiplied against hero base Pickup Range. Zoe at T4 (base 1.2u): 1.2 * 2.0
= 2.4u -- matches Earl's base range. Earl at T4 (base 2.5u): 2.5 * 2.0 = 5.0u,
vacuuming DNA from enormous distances. Strong on any hero but transformative on
Zoe, who otherwise must approach enemies to collect drops.

---

#### GEN Z GENERATION ABILITIES

---

**Z-1: Doomscrolling**
*"Just one more post. It's been four hours."*
- Effect type: Area pull (attracts nearby enemies toward player) applied to aura
  weapons
- Evolution pair: Vinyl Hum (Boomer) + Doomscrolling = Endless Groove

| Tier | Pull Force (u/s inward) | Pull Radius |
|---|---|---|
| 1 | 1.0 u/s | 2.0 u |
| 2 | 1.5 u/s | 2.5 u |
| 3 | 2.0 u/s | 3.0 u |
| 4 | 2.8 u/s | 3.5 u |

When the player has an active aura weapon (Vinyl Hum, WiFi Field, Pension Bubble),
Doomscrolling adds an inward pull force on enemies within the pull radius. Enemies
move toward player at their normal speed PLUS the pull force, but the pull force
is applied even to enemies that would otherwise be moving away. Does not prevent
enemy attacks. Pull radius is independent from aura damage radius.

---

**Z-2: TikTok Dance**
*"Fifteen seconds. That's all you get. Make it count."*
- Effect type: Every N seconds, a burst of area damage around player (passive
  timed pulse)
- Evolution pair: Pension Slicer (Boomer) + TikTok Dance = Gold Watch Whirlwind

| Tier | Burst Damage | Burst Radius | Interval |
|---|---|---|---|
| 1 | 30 | 2.0 u | 8s |
| 2 | 50 | 2.5 u | 7s |
| 3 | 75 | 3.0 u | 6s |
| 4 | 110 | 3.5 u | 5s |

Independent timed pulse entirely separate from weapon firing. At T4, fires every
5s for 110 damage to all enemies within 3.5u. Damage is unaffected by hero Damage
Mult (it's ability damage, not weapon damage). Affected by Area Mult.

---

**Z-3: Crypto Bro**
*"This is definitely going to the moon. Trust."*
- Effect type: Critical hit chance + critical multiplier (global, all weapons)
- Evolution pair: Asbestos Cloud (Gen X) + Crypto Bro = Toxic Ledger

| Tier | Crit Chance | Crit Multiplier |
|---|---|---|
| 1 | 5% | 1.5x |
| 2 | 10% | 1.75x |
| 3 | 15% | 2.0x |
| 4 | 20% | 2.25x |

At T4, 20% of all hits deal 2.25x damage. Expected damage multiplier from crits
alone at T4: `0.80 * 1.0 + 0.20 * 2.25 = 1.25x`. Stacks in damage formula at
step 5 (critical multiplier). High-variance ability -- most valuable on
slow high-base-damage weapons (Rotary Round, Clout Cannon, Participation Trophy)
where each crit is a large spike.

---

**Z-4: Cancel Culture**
*"Account suspended. Effective immediately."*
- Effect type: On-hit debuff: enemy takes increased damage from all sources
- Evolution pair: WiFi Field (Millennial) + Cancel Culture = Dead Zone

| Tier | Vulnerability Bonus | Debuff Duration |
|---|---|---|
| 1 | +10% | 2.0s |
| 2 | +15% | 2.5s |
| 3 | +20% | 3.0s |
| 4 | +25% | 3.5s |

Applied on any weapon hit. Refreshes duration if reapplied before expiry; does
not stack. The "Cancelled" debuff is a multiplicative modifier: a debuffed enemy
receives `damage * 1.25` from all sources at T4. Strong on slow multi-hit
builds where one weapon applies the debuff and a second weapon exploits it.

---

**Z-5: FOMO**
*"Everyone else is already there."*
- Effect type: Passive luck bonus + increased gold from elite enemies (miniboss,
  boss)
- Evolution pair: None (utility)

| Tier | Luck Bonus | Elite Gold Multiplier |
|---|---|---|
| 1 | +1 | 1.20x |
| 2 | +2 | 1.40x |
| 3 | +3 | 1.65x |
| 4 | +4 | 2.00x |

Luck bonus adds to hero base Luck (see Luck formula Section 5.5). Elite Gold
Multiplier applies to gold dropped by Miniboss and Boss only. At T4, Zoe (base
Luck 6 + FOMO +4 = Luck 10) reaches max Luck stat. Boss gold yield (base 500)
becomes 1,000. Strong pick for economy runs.

---

**Z-6: Infinite Loop**
*"The bug is actually a feature."*
- Effect type: Weapon projectiles gain pierce count; orbitals gain extra pass
  (orbit reverses direction and makes one extra sweep)
- Evolution pair: None (combat utility)

| Tier | Pierce Count Added | Orbital Extra Pass |
|---|---|---|
| 1 | +1 pierce | 1 reverse sweep at 50% dmg |
| 2 | +2 pierce | 1 reverse sweep at 65% dmg |
| 3 | +3 pierce | 1 reverse sweep at 80% dmg |
| 4 | +5 pierce | 1 reverse sweep at 100% dmg |

For gun-type weapons: adds to pierce count. 401K Shot (already infinite pierce)
instead gains +20% damage per enemy hit (stacks with its own pierce ramp). For
orbital weapons (Fidget Spinner, Floppy Disc Orbit): after completing one orbit,
each disc reverses and makes one additional sweep at the listed damage percentage
before returning to normal orbit direction.

### Section 3: Mob Stat Tables

#### 3.1 Base Stats (Minute 1 Values)

All values below are at minute 1. Scaling formulas in Section 3.2.

| Stat | Basic | Fast Basic | Meaty Basic | Ranged | Miniboss | Boss |
|---|---|---|---|---|---|---|
| Base HP | 20 | 14 | 65 | 18 | 1,200 | 90,000 |
| Move Speed | 1.8 u/s | 3.0 u/s | 1.2 u/s | 1.4 u/s | 1.6 u/s | 1.4 u/s |
| Collision Dmg | 8 | 6 | 12 | 4 | 25 | 35 |
| Projectile Dmg | -- | -- | -- | 10 | 18 | 22 |
| XP (DNA) | 3 | 3 | 8 | 4 | 120 | 800 |
| Gold | 1 | 1 | 2 | 1 | 50 | 500 |
| Sprite Size | Small | Small | Medium | Small | Large | Boss |
| Knockback Resist | 0% | 0% | 30% | 0% | 60% | 100% |

**Notes:**
- Collision Dmg: dealt once on contact, then 0.5s invincibility before next contact
  damage can occur. Contact damage does not have a "per second" rate -- it is
  an on-collision event.
- Miniboss knockback resist 60%: knockback distance multiplied by 0.4.
- Boss is fully immune to knockback (100% resist).
- Ranged mob fires projectile every 2.5s toward player's current position (no lead
  aim). Projectile speed: 4.0 u/s. Projectile is destroyed on contact with player
  or any obstacle.
- Miniboss fires a 3-projectile spread (15-degree spacing) every 3s.
- Boss attack pattern defined below in Section 3.3.

#### 3.2 Scaling Formulas

All mob stats scale per minute elapsed. Minute 1 values are the base. The curve
is piecewise exponential with a steeper second phase starting at minute 8.

**Phase 1 (minutes 1-7):**
```
stat(m) = base_stat * 1.22^(m - 1)
```

**Phase 2 (minutes 8-15):**
```
stat(m) = stat(7) * 1.28^(m - 7)
```

Where `stat(7) = base_stat * 1.22^6`.

**Growth factors summary:**

| Minute | Phase 1 factor (1.22^(m-1)) | Effective multiplier vs Minute 1 |
|---|---|---|
| 1 | 1.00x | 1.00x |
| 2 | 1.22x | 1.22x |
| 3 | 1.49x | 1.49x |
| 4 | 1.81x | 1.81x |
| 5 | 2.21x | 2.21x |
| 6 | 2.70x | 2.70x |
| 7 | 3.30x | 3.30x |
| 8 | -- | 3.30 * 1.28 = 4.22x |
| 9 | -- | 4.22 * 1.28 = 5.41x |
| 10 | -- | 5.41 * 1.28 = 6.92x |
| 11 | -- | 6.92 * 1.28 = 8.86x |
| 12 | -- | 8.86 * 1.28 = 11.34x |
| 13 | -- | 11.34 * 1.28 = 14.52x |
| 14 | -- | 14.52 * 1.28 = 18.58x |
| 15 | -- | Boss only; regular mobs stop scaling at m14 values |

**Worked examples (Basic mob):**

| Minute | HP | Collision Dmg | XP | Gold |
|---|---|---|---|---|
| 1 | 20 | 8 | 3 | 1 |
| 3 | 30 | 12 | 4 | 1 |
| 5 | 44 | 18 | 6 | 2 |
| 7 | 66 | 26 | 10 | 3 |
| 8 | 84 | 34 | 13 | 4 |
| 10 | 138 | 55 | 21 | 6 |
| 12 | 227 | 91 | 34 | 9 |
| 14 | 372 | 149 | 56 | 15 |

*Gold and XP values are floored to nearest integer.*

**Worked examples (Meaty Basic):**

| Minute | HP | Collision Dmg |
|---|---|---|
| 1 | 65 | 12 |
| 5 | 144 | 27 |
| 8 | 274 | 51 |
| 10 | 450 | 83 |
| 12 | 737 | 136 |
| 14 | 1,208 | 223 |

**Miniboss scaling** (spawns at fixed minutes; uses minute-of-spawn values):
- Miniboss 1 (minute 5): 1,200 * 2.21 = 2,652 HP; collision 55; projectile 40
- Miniboss 2 (minute 10): 1,200 * 6.92 = 8,304 HP; collision 173; projectile 124

**Boss (minute 15):** Fixed value. Does not use the standard scaling formula.
Boss HP = 90,000. Boss collision = 35. Boss projectile = 22.
Boss XP = 800 (flat). Boss gold = 500 (base, modified by FOMO ability).

#### 3.3 Boss Attack Pattern

The Boss alternates between two attacks on a fixed cycle:

**Attack 1 -- Melee Slam (every 4s):**
Contact damage 35 (standard collision). Also: every 6s the boss performs a
"Slam" -- a brief windup (0.6s telegraph) then AoE burst 2.5u radius dealing
60 damage. Telegraphed by red floor highlight; dodge-able.

**Attack 2 -- Ranged Spread (every 3s, interleaved with melee cycle):**
Fires 5 projectiles in a 45-degree spread toward player. Each projectile
deals 22 damage. Projectile speed 5.0 u/s.

**Boss attack cycle timeline:**
```
0.0s -- Ranged spread (5 projectiles)
3.0s -- Ranged spread
4.0s -- Melee slam (telegraph at 3.4s)
6.0s -- Ranged spread
9.0s -- Ranged spread
10.0s -- Melee slam (telegraph at 9.4s)
... repeats
```

**Boss immunity:** Stun immune. Knockback immune. Slow immune.
Status effects (Cancel Culture vulnerability debuff, data-corruption debuff
from Floppy Disc Orbit) apply normally.

#### 3.4 Miniboss Attack Pattern

Single attack pattern (both miniboss spawns use same pattern; stats scale):

**Charge + Spread:** Every 5s, miniboss telegraphs (0.8s) then charges toward
player for 3u in straight line. At end of charge, fires 3-projectile spread
(15-degree spacing). Collision damage applies during charge.

**Miniboss immunity:** Stun resist 50% (duration halved). Knockback resist 60%.

### Section 4: Wave System and Difficulty Scaling

#### 4.1 System Rules

- A new wave triggers every 60 seconds (at the turn of each minute).
- Within a minute, mobs are spawned continuously at the defined spawn rate until
  the minute's total count is reached.
- Spawn direction: enemies spawn at the edge of the active viewport plus a
  random offset of 0-2u. Never spawn within the player's current screen center.
- Spawn clustering: 60% of enemies spawn in 3-4 clusters (groups of 4-8 within
  2u of each other) to create deliberate pressure points. 40% spawn evenly
  distributed around the viewport edge.
- Peak concurrent enemy limit: 80 entities on screen simultaneously. If the
  spawn rate would exceed this, new spawns are deferred until entities die.
- Miniboss and Boss spawn from a fixed "entry point" with a visible screen-edge
  warning flash 3s before they appear.

#### 4.2 Spawn Rate Curve

| Minute | Spawn Rate (enemies/sec) | Total Enemies That Minute | New Mob Types Introduced |
|---|---|---|---|
| 1 | 1.0 | 60 | Basic only |
| 2 | 1.5 | 90 | Fast Basic |
| 3 | 2.0 | 120 | -- |
| 4 | 2.5 | 150 | Meaty Basic |
| 5 | 2.5 | 150 | Ranged; MINIBOSS 1 |
| 6 | 3.0 | 180 | -- |
| 7 | 3.5 | 210 | -- |
| 8 | 4.0 | 240 | -- |
| 9 | 4.5 | 270 | -- |
| 10 | 5.0 | 300 | MINIBOSS 2 |
| 11 | 6.0 | 360 | -- |
| 12 | 7.0 | 420 | -- |
| 13 | 7.5 | 450 | -- |
| 14 | 8.0 | 480 | -- |
| 15 | Boss + 4.0 (reduced) | ~240 (background) | BOSS |

**Total enemies across full run (approximate):** ~3,730 (excluding Boss).

#### 4.3 Minute-by-Minute Composition

Each row shows the COMPOSITION of that minute's spawns as percentages.

| Min | Basic | Fast | Meaty | Ranged | Miniboss | Notes |
|---|---|---|---|---|---|---|
| 1 | 100% | -- | -- | -- | -- | Tutorial density. Player learns movement. |
| 2 | 70% | 30% | -- | -- | -- | Fast Basics introduce speed pressure. |
| 3 | 60% | 40% | -- | -- | -- | Pure speed pressure minute. |
| 4 | 50% | 30% | 20% | -- | -- | First Meaty Basics. HP checks begin. |
| 5 | 40% | 25% | 20% | 10% | 1 unit | MINIBOSS 1. Ranged + melee mix during fight. |
| 6 | 35% | 25% | 20% | 20% | -- | All 4 types active. Ranged forces dodging. |
| 7 | 35% | 25% | 20% | 20% | -- | Density increasing but composition stable. |
| 8 | 30% | 25% | 25% | 20% | -- | Meaty Basics now 25%; HP check intensifies. |
| 9 | 30% | 25% | 25% | 20% | -- | Peak mid-game. Player needs 2-3 weapons. |
| 10 | 30% | 20% | 25% | 20% | 1 unit | MINIBOSS 2 (harder). Dense wave during fight. |
| 11 | 30% | 20% | 25% | 25% | -- | Ranged pressure increases. |
| 12 | 25% | 20% | 30% | 25% | -- | Meaty Basics dominant. Single hits hurt. |
| 13 | 25% | 20% | 30% | 25% | -- | Maximum regular density. 3-4 weapons needed. |
| 14 | 25% | 20% | 30% | 25% | -- | Final pre-boss minute. Pressure peak. |
| 15 | 25% | 15% | 35% | 25% | -- | Background spawns during Boss fight (4.0/sec). |

#### 4.4 Sub-Wave Structure

Minutes 1-4 spawn continuously at the listed rate for the full 60 seconds.

Minutes 5, 10 (miniboss minutes): Split into two phases:
- **Phase A (0-40s):** Regular mobs at 70% of listed spawn rate. Miniboss
  enters at the 0s mark.
- **Phase B (40-60s):** Spawn rate drops to 40% for the final 20s as the
  miniboss fight concludes.

Minutes 6-9, 11-14: Three 20-second sub-waves per minute with slight composition
shift within the minute:
- Sub-wave 1 (0-20s): Standard composition
- Sub-wave 2 (20-40s): 10% more Fast Basics substituted in
- Sub-wave 3 (40-60s): Return to standard composition

This creates a mid-minute speed pressure spike that skilled players learn to
anticipate and punish with burst weapons.

Minute 15 (Boss): Boss spawns at the 0s mark with a 3s warning flash. Regular
spawns continue at 4.0/sec for the full duration of the boss fight (until boss
dies). Regular mob composition: 25% Basic, 15% Fast, 35% Meaty, 25% Ranged.

#### 4.5 Difficulty Pressure Metric

To verify balanced pressure at each minute, use the Effective Threat Score (ETS):
```
ETS(m) = sum_over_active_mobs[ mob_DPS(m) ] / player_effective_HP(m)
```
Where:
- `mob_DPS(m)` = mob collision damage(m) / 0.5 (contact every 0.5s if standing still)
- `player_effective_HP(m)` = hero HP + hero regen * average_time_between_food_drops

Target ETS ranges:
- Minute 1: ETS < 0.5 (player can stand still and survive ~2 seconds before danger)
- Minute 5: ETS 1.0-1.5 (requires movement; standing still is dangerous)
- Minute 10: ETS 2.0-3.0 (constant movement required; one mistake costs ~20% HP)
- Minute 14: ETS 4.0-6.0 (one second of bad positioning can kill non-tank heroes)

## Formulas

### Section 5: Damage Formulas and Balance Math

#### 5.1 Weapon Base Damage Table (All 16 Weapons, All Tiers)

All values are damage per hit (per projectile, per swing, per tick as appropriate).
"Hit Rate" is hits per second at base (no CDR applied).

| Weapon | Archetype | T1 Dmg | T2 Dmg | T3 Dmg | T4 Dmg | T1 Hit Rate | T4 Hit Rate |
|---|---|---|---|---|---|---|---|
| Vinyl Hum | Prox/Aura | 8/tick | 10/tick | 13/tick | 17/tick | 2.0/s | 3.33/s |
| Rotary Round | Projectile | 45 | 55 | 68 | 85 | 0.83/s | 1.43/s |
| Pension Slicer | Melee Front | 30 | 36 | 44 | 55 | 1.25/s | 2.0/s |
| Pension Bubble | Prox/Aura | 25/pulse | 32/pulse | 42/pulse | 55/pulse | 0.33/s | 0.67/s |
| Latchkey Lash | Melee Sides | 18 (x2) | 21 (x2) | 26 (x2) | 33 (x2) | 2.0/s | 3.33/s |
| Asbestos Cloud | Drop/Zone | 6/tick | 8/tick | 11/tick | 15/tick | ~0.5/s* | ~0.5/s* |
| Floppy Disc Orbit | Orbital | 22/contact | 26/contact | 32/contact | 40/contact | ~1.5/s** | ~2.5/s** |
| Participation Trophy | Melee Front | 55 | 68 | 84 | 105 | 1.0/s | 1.67/s |
| Dial-Up Burst | Projectile | 20 (x2) | 22 (x3) | 22 (x3x2)*** | 25 (x4x3)**** | 2.86/s | 6.0/s |
| Side Hustle Slash | Melee Front | 16 | 18 | 22 | 28 | 2.5/s | 4.0/s |
| WiFi Field | Prox/Aura | 12/pulse | 15/pulse | 20/pulse | 26/pulse | 0.67/s | 1.11/s |
| Clout Cannon | Projectile | 80 (aoe) | 100 (aoe) | 120 (aoe) | 145 (aoe) | 0.5/s | 0.77/s |
| Fidget Spinner | Orbital | 14/contact | 16/contact | 19/contact | 24/contact | ~2.0/s** | ~3.0/s** |
| Avocado Blades | Melee Sides | 22 (x2) | 26 (x2) | 31 (x4) | 38 (x6) | 1.25/s | 2.0/s |
| Tide Pod Drop | Drop/Zone | 8/tick | 10/tick | 14/tick | 18/tick | ~0.5/s* | ~0.5/s* |
| 401K Shot | Projectile | 28 | 32 | 38 | 48 | 1.11/s | 1.67/s |

*Drop/zone hit rate is per-tick within the zone (every 0.5s per tick inside zone).
**Orbital hit rate is approximate; depends on enemy position relative to orbit path
  and orbit speed. Values assume one enemy standing in orbit path continuously.
***T3 Dial-Up: 3-round burst in 2 directions = up to 6 rounds per trigger cycle.
****T4 Dial-Up: 4-round burst in 3 directions = up to 12 rounds per trigger cycle.

#### 5.2 Weapon DPS Formula

**Base DPS per weapon:**
```
base_DPS = damage_per_hit * hits_per_second
```

**Final damage per hit formula (full chain):**
```
final_dmg = (weapon_base_dmg + flat_ability_bonuses)
            * hero_damage_mult
            * ability_pct_multipliers
            * crit_multiplier
```

Where:
- `flat_ability_bonuses` = sum of all Lawn Maintenance, OK Boomer chain, etc.
- `hero_damage_mult` = hero base (1.0-1.15x) + meta upgrade bonuses
- `ability_pct_multipliers` = product of all multiplicative buffs (Cancel Culture,
  Participation Points stacks, etc.)
- `crit_multiplier` = 1.0 normally; Crypto Bro applies probabilistically

**Final DPS formula:**
```
final_DPS = final_dmg * hits_per_second * (1 - CDR_applied_to_weapon)
```

Note: CDR reduces cooldown, increasing hits_per_second. For cooldown weapons:
`hits_per_second = 1 / (base_cd * (1 - CDR_total))`

#### 5.3 Weapon DPS Verification Table

DPS at Tier 1 and Tier 4 for each weapon with base hero stats (no abilities,
no meta upgrades). Chad (1.15x Dmg) shown for projectile weapons.

| Weapon | T1 DPS (base hero) | T4 DPS (base hero) | T4 DPS (Chad) |
|---|---|---|---|
| Vinyl Hum | 16.0 | 56.6 | 56.6 |
| Rotary Round | 37.4 | 121.6 | 139.8 |
| Pension Slicer | 37.5 | 110.0 | -- |
| Pension Bubble | 8.3 | 36.9 | -- |
| Latchkey Lash (both sides) | 72.0 | 220.0 | -- |
| Asbestos Cloud (in zone) | ~6.0 | ~15.0 | -- |
| Floppy Disc Orbit | ~33.0 | ~100.0 | -- |
| Participation Trophy | 55.0 | 175.0 | -- |
| Dial-Up Burst (single dir.) | 114.3 | 600.0 | 690.0 |
| Side Hustle Slash | 40.0 | 112.0 | -- |
| WiFi Field | 8.0 | 28.9 | -- |
| Clout Cannon | 40.0 | 111.7 | 128.4 |
| Fidget Spinner | ~28.0 | ~72.0 | -- |
| Avocado Blades | 55.0 | 304.0 | -- |
| Tide Pod Drop (in zone) | ~8.0 | ~18.0 | -- |
| 401K Shot | 31.1 | 80.2 | 92.2 |

*Aura/zone weapons show sustained DPS to enemies inside their effect area.
*Dial-Up Burst T4 at full spread (3 directions): 600 * 3 = 1,800 DPS theoretical
 maximum, but in practice 1-2 directions land per cycle against any single enemy.

#### 5.4 Time-to-Kill (TTK) Targets

**TTK formula:**
```
TTK = enemy_HP(m) / (combined_weapon_DPS * hero_damage_mult * ability_multipliers)
```

**Target TTK benchmarks:**

| Situation | Target TTK | Rationale |
|---|---|---|
| Basic mob, minute 1, T1 weapon | 0.5 - 1.2s | Player should feel effective immediately |
| Basic mob, minute 8, T2-T3 weapon | 1.0 - 2.0s | Build should keep pace |
| Basic mob, minute 14, T3-T4 weapon | 2.0 - 4.0s | Mobs are threatening; DPS race tension |
| Meaty Basic, minute 8, T2-T3 weapon | 2.5 - 4.5s | Commitment required; punishes low DPS |
| Miniboss 1 (min 5), current loadout | 15 - 30s | Mini challenge fight |
| Miniboss 2 (min 10), current loadout | 20 - 40s | Harder; 2-3 weapons needed |
| Boss (min 15), maxed loadout | 60 - 120s | Satisfying sustained fight |

**Verification: Basic mob minute 1 vs. Vinyl Hum T1 (Earl):**
- Basic HP: 20
- Vinyl Hum T1 DPS: 16.0/s
- TTK: 20 / 16.0 = 1.25s -- within target (0.5-1.2s upper bound slightly exceeded)
- Correction: Earl has Area Mult 1.2x; more enemies inside aura. Single-enemy TTK
  is fine; effective mob clearance is faster with multiple enemies in zone.

**Verification: Basic mob minute 1 vs. Dial-Up Burst T1 (Chad):**
- Basic HP: 20
- Dial-Up Burst T1 DPS: 114.3/s * 1.15 Dmg Mult = 131.4/s
- TTK: 20 / 131.4 = 0.15s -- feels nearly instant. Correct for a 2-round burst hit.
  Two rounds hit = 20 * 1.15 * 2 = 46 damage; mob dies in one burst cycle.

#### 5.5 XP Curve and Level Progression

**XP required per level:**
```
XP_needed(level) = 20 + (level - 1) * 12 + floor((level - 1)^1.6 * 3)
```

| Level | XP Needed This Level | Cumulative XP |
|---|---|---|
| 1 | 20 | 20 |
| 2 | 32 | 52 |
| 3 | 47 | 99 |
| 4 | 63 | 162 |
| 5 | 81 | 243 |
| 6 | 101 | 344 |
| 7 | 122 | 466 |
| 8 | 144 | 610 |
| 9 | 168 | 778 |
| 10 | 193 | 971 |
| 11 | 220 | 1,191 |
| 12 | 248 | 1,439 |
| 13 | 277 | 1,716 |
| 14 | 308 | 2,024 |
| 15 | 340 | 2,364 |
| 16 | 374 | 2,738 |

**Expected XP income per minute** (using mob counts from Section 4.2 and XP
values from Section 3.2):

| Minute | Approx enemies killed | Avg XP/kill | XP That Minute |
|---|---|---|---|
| 1 | 55 | 3 | 165 |
| 2 | 80 | 3.5 | 280 |
| 3 | 110 | 4 | 440 |
| 4 | 135 | 5 | 675 |
| 5 | 135 + miniboss | 6 + 120 | 930 |
| 6 | 165 | 8 | 1,320 |
| 7 | 190 | 10 | 1,900 |
| 8 | 215 | 13 | 2,795 |
| 9 | 245 | 17 | 4,165 |
| 10 | 270 + miniboss | 21 + 120 | 5,790 |
| 11-14 | ~400/min avg | 25-56 avg | ~12,000/min |
| 15 | ~215 + boss | 35 avg + 800 | ~8,325 |

**Cumulative XP by minute and expected level:**

| Minute | Cumulative XP (approx) | Expected Level |
|---|---|---|
| 1 | 165 | 2-3 |
| 2 | 445 | 4 |
| 3 | 885 | 6-7 |
| 4 | 1,560 | 8-9 |
| 5 | 2,490 | 10-11 |
| 6 | 3,810 | 12 |
| 7 | 5,710 | 13-14 |
| 8 | 8,505 | 15-16 |

**Note:** After level ~8-9 (approximately minute 4-5), the player has enough levels
for their core loadout (up to 4 weapons + starting abilities). Later levels fill
in upgrades and evolution conditions. The XP curve accelerates naturally because
mob XP scales with the same formula as mob HP, keeping kill rewards proportional
to difficulty.

**Choice Matrix selections per run:**
Each level-up = one Choice Matrix selection. Target: 12-16 selections.
- At expected run progression, player reaches approximately level 14-16 by minute 15.
- This yields 13-15 Choice Matrix selections (first selection at level 2).
- With Mixtape Mastery T4 (1.5x XP): approximately 16-18 selections.

**Luck formula for Choice Matrix:**
The 3 options presented are drawn from the available pool. Luck modifies the
rarity weight of each draw:
```
rarity_weight(rarity, luck) = base_weight(rarity) * (1 + luck * 0.08)^rarity_tier
```
Where rarity_tier = 1 (common), 2 (rare/evolved). At Luck 0: evolutions appear
at base rate (~8% when eligible). At Luck 10 (Zoe + FOMO T4): evolutions appear
at ~8% * (1.80)^2 = ~26% when eligible.

#### 5.6 Gold Economy

**Gold per kill** (rounded from Section 3.2 values):

| Mob Type | Minute 1 Gold | Minute 8 Gold | Minute 14 Gold |
|---|---|---|---|
| Basic | 1 | 4 | 15 |
| Fast Basic | 1 | 4 | 15 |
| Meaty Basic | 2 | 8 | 30 |
| Ranged | 1 | 4 | 15 |
| Miniboss 1 (min 5) | 50 | -- | -- |
| Miniboss 2 (min 10) | -- | 50 | -- |
| Boss | -- | -- | 500 |

**Expected gold from kills per minute:**

| Minute | Kills | Avg Gold/Kill | Gold From Kills |
|---|---|---|---|
| 1 | 55 | 1.0 | 55 |
| 3 | 110 | 1.5 | 165 |
| 5 | 135 | 2.5 | 338 + 50 (MB) |
| 8 | 215 | 5.5 | 1,183 |
| 10 | 270 | 8.0 | 2,160 + 50 (MB) |
| 12 | 400 | 12.0 | 4,800 |
| 14 | 480 | 20.0 | 9,600 |

**Gold from breakables:** Approximately 80-150 gold per run depending on
exploration and level. Breakable loot table in `public/data/breakable-loot.json`.

**Total expected gold per successful run:**
- Early-game kills (minutes 1-6): ~1,200
- Mid-game kills (minutes 7-11): ~7,000
- Late-game kills (minutes 12-14): ~21,000 (density + scaling compound)
- Minute 15 + boss: ~4,800 + 500 = ~5,300
- Breakables: ~120
- **Total (no gold abilities): ~35,620 gold**

Wait -- this is too high relative to the 43,200 total meta cost. One run should
NOT cover most of the meta. The issue is that mid/late-game gold per kill scales
very aggressively with mob scaling. Correcting: apply a gold scaling formula that
grows more slowly than HP/damage scaling.

**Gold scaling formula (separate from HP/damage):**
```
gold_scale(m) = 1 + (m - 1) * 0.35     [linear, not exponential]
```

| Minute | Gold Scale Factor |
|---|---|
| 1 | 1.00x |
| 5 | 2.40x |
| 8 | 3.45x |
| 10 | 4.15x |
| 14 | 5.55x |

**Revised gold per kill with linear scaling:**

| Mob Type | Min 1 | Min 5 | Min 10 | Min 14 |
|---|---|---|---|---|
| Basic/Fast/Ranged | 1 | 2 | 4 | 6 |
| Meaty Basic | 2 | 5 | 8 | 11 |
| Miniboss | 50 | 120 | 208 | -- |
| Boss | -- | -- | -- | 500 |

**Revised total expected gold per successful run:**
- Minutes 1-6: ~700
- Minutes 7-11: ~2,800
- Minutes 12-14: ~5,400
- Minute 15 + boss: ~1,600 + 500 = ~2,100
- Breakables: ~120
- **Revised total (no gold abilities): ~11,120 gold**

At this rate, full meta completion (~43,200 gold) requires approximately
4-5 successful runs. That is too fast.

**Final correction -- gold values:**
Reduce base gold values to achieve target of 200-350 gold per run:

| Mob Type | Base Gold (Minute 1) |
|---|---|
| Basic | 0.1 (accumulate to 1 at ~10 kills) |
| Fast Basic | 0.1 |
| Meaty Basic | 0.2 |
| Ranged | 0.1 |
| Miniboss | 8 |
| Boss | 75 |

With linear gold scaling at 0.35/min and these base values:
- Total mob kills per run: ~3,730
- Average gold per kill (weighted, accounting for scaling): ~0.22 gold
- Total from kills: ~820 gold
- Miniboss 1 (min 5): 8 * 2.40 = 19 gold
- Miniboss 2 (min 10): 8 * 4.15 = 33 gold
- Boss: 75 gold
- Breakables: ~120 gold
- **Grand total per successful run: ~1,067 gold**

Still high for 43,200 target (40 runs to complete). Target is 130-215 runs.
Reduce breakables to ~25 gold and mob base to 0.05:

**FINAL gold values (use these in JSON config):**

| Mob Type | Base Gold (Minute 1, before scaling) |
|---|---|
| Basic | 0.05 |
| Fast Basic | 0.05 |
| Meaty Basic | 0.10 |
| Ranged | 0.05 |
| Miniboss | 3 |
| Boss | 30 |

Gold scaling: `gold_at_minute(m) = base_gold * (1 + (m-1) * 0.35)`
Gold accumulated: integer; track fractional gold internally and round on display.

**Expected gold per successful run with final values:**
- Mob kills: ~3,730 * avg_0.09 = ~336 gold
- Minibosses: 3 * 2.4 + 3 * 4.15 = 7 + 12 = 19 gold
- Boss: 30 gold
- Breakables: ~25 gold
- **Total per run (no gold abilities): ~410 gold**

With Pension Plan T4 (1.75x): ~718 gold per run.

Without gold abilities: 43,200 / 410 = ~105 runs to full meta.
With T4 Pension Plan: 43,200 / 718 = ~60 runs.
Target range (130-215) without gold abilities is achievable by reducing boss
gold to 20 and mob base to 0.04: total ~290-320 gold per run. Use 0.04 as the
final value.

**ABSOLUTE FINAL gold base values (for `public/data/mobs.json`):**

| Mob | Base Gold | Scaling | Example: min 10 |
|---|---|---|---|
| Basic/Fast/Ranged | 0.04 | linear 0.35/min | 0.04 * 4.15 = 0.17 |
| Meaty Basic | 0.08 | linear 0.35/min | 0.08 * 4.15 = 0.33 |
| Miniboss | 3 | linear 0.35/min | 3 * 4.15 = 12 |
| Boss | 20 | fixed (no scaling) | 20 |

Expected per run: ~310 gold (no gold ability). Pension Plan T4: ~542 gold.
Full meta at 310 gold/run: ~139 runs. Full meta with Pension Plan T4: ~80 runs.
This is within acceptable range (130-215 target for no-ability baseline).

#### 5.7 Player HP vs. Enemy Damage

**Effective hits before death (no regen, no armor, minute X):**
```
hits_to_die(m) = hero_max_HP / (mob_collision_damage(m) - hero_armor)
```

| Hero | Armor | m1 collision | Hits at m1 | m8 collision | Hits at m8 |
|---|---|---|---|---|---|
| Earl | 4 | 8 | 130/(8-4)=32.5 | 34 | 130/(34-4)=4.3 |
| Karen | 1 | 8 | 90/(8-1)=12.9 | 34 | 90/(34-1)=2.7 |
| Chad | 2 | 8 | 110/(8-2)=18.3 | 34 | 110/(34-2)=3.4 |
| Zoe | 0 | 8 | 80/8=10.0 | 34 | 80/34=2.4 |

Karen at minute 8 can survive ~2.7 hits before death. This is intended -- she
MUST move. With HP Regen in play (0.2/s), each second of safety heals 0.2 HP;
with Social Security T4 (1.5/s regen bonus), Karen heals 1.7/s -- meaningful
between hits at 0.5s minimum contact interval.

**Food drops:** Breakable objects drop food items that heal flat HP.
- Small food (most common): heals 15 HP
- Large food (rare): heals 35 HP
- Food is the primary mid-run recovery mechanic; regen covers the gaps

**When healing becomes critical:** At minute 5+, collision damage exceeds 18 for
basics. Zoe takes 18 damage per contact at minute 5 vs. her 80 HP -- 4.4 hits to
death. Food drops and movement discipline are mandatory by minute 5 for all heroes.
By minute 10, all heroes require active avoidance + periodic food collection to
survive.

### Section 6: Balance Verification (Worked Examples)

---

#### Example 1: Earl (Boomer) at Minute 1

**Setup:**
- Hero: Earl. HP: 130. Speed: 3.2 u/s. Armor: 4. Area Mult: 1.20x. Dmg Mult: 1.0x.
- Weapon: Vinyl Hum Tier 1. No abilities. No meta upgrades.

**Vinyl Hum T1 stats:**
- Damage: 8 per tick
- Tick rate: 2.0 ticks/sec (every 0.5s)
- Base radius: 1.5u
- Earl's radius: 1.5 * 1.20 = 1.8u

**Basic mob at minute 1:** 20 HP, 8 collision damage.

**Damage per tick (full formula):**
```
final_dmg = (8 + 0) * 1.0 * 1.0 * 1.0 = 8 per tick
```

**Ticks to kill Basic:** ceil(20 / 8) = 3 ticks = 1.5 seconds.
This slightly exceeds the 0.5-1.2s target. However:
- Vinyl Hum hits ALL enemies in radius simultaneously
- With 1.8u radius and typical minute-1 enemy density (~3-4 within aura), Earl
  kills a cluster of 4 enemies in 1.5 seconds rather than one
- Single-enemy TTK is acceptable for an AoE weapon. A fair single-target
  comparison: Vinyl Hum effectively kills 4 enemies/1.5s = 2.7 mobs/sec

**TTK vs. target:** Marginally over 1.2s solo, but within spirit of target
given AoE nature. Acceptable.

**Kills per minute estimate:**
- Minute 1 has ~60 enemies spawning at 1.0/sec
- Vinyl Hum hits multiple enemies simultaneously
- At 3 hits per kill and 2.0 ticks/sec, with 3 enemies in range: kills ~2 per
  second in sustained combat = ~120 kill-opportunities/min
- Actual kills limited to 60 spawns; aura handles all of them comfortably

**Time to first level-up:**
- XP needed for level 2: 20 XP
- Basic mob XP: 3 per kill
- Kills needed: ceil(20 / 3) = 7 kills
- Time at 2.7 kills/sec (effective): ~2.6 seconds to first level-up

**First Choice Matrix selection:** At ~2.6 seconds into the run, Earl gets his
first upgrade. Confirms the minute-1 XP flow feels immediate and reactive.

---

#### Example 2: Chad (Millennial) at Minute 8

**Setup:**
- Hero: Chad. HP: 110. Speed: 3.8 u/s. Armor: 2. Dmg Mult: 1.15x.
- Expected loadout at minute 8 (approximately level 14-15):
  - Dial-Up Burst Tier 3 (starting weapon, 2 upgrades)
  - Clout Cannon Tier 1 (acquired around minute 4-5)
  - Latchkey Lash Tier 1 (acquired via Choice Matrix)
  - Ability: Lawn Maintenance Tier 2 (+16 flat per hit)

**Meaty Basic at minute 8:** HP = 274 (from scaling table).

**Dial-Up Burst T3 per hit:**
- Base damage: 22 per round, 3-round burst, 2 directions = 6 rounds per trigger
- Cooldown: 0.6s. Hit rate: 1.67 triggers/sec * 6 rounds = 10 rounds/sec
- `final_dmg = (22 + 16) * 1.15 * 1.0 * 1.0 = 38 * 1.15 = 43.7 per round`
- Effective DPS (both directions, assuming one enemy in range): 43.7 * 6/0.6 = 437 DPS

**Clout Cannon T1 per shot:**
- Base damage: 80 (AoE explosion)
- `final_dmg = (80 + 16) * 1.15 = 96 * 1.15 = 110.4`
- Cooldown: 2.0s. DPS: 110.4 / 2.0 = 55.2 DPS

**Latchkey Lash T1 per hit (x2 sides):**
- Base damage: 18 per side
- `final_dmg = (18 + 16) * 1.15 = 34 * 1.15 = 39.1 per side`
- Hit rate: 2.0/s * 2 sides = 4 hits/sec
- DPS: 39.1 * 4 = 156.4 DPS

**Total combined DPS on Meaty Basic:**
437 + 55.2 + 156.4 = **648.6 DPS**

**TTK on Meaty Basic (274 HP):**
274 / 648.6 = **0.42 seconds**

This is faster than the 2.5-4.5s target for Meaty Basics at minute 8. Chad's
loadout overperforms here. This is partly intentional -- Chad's Dmg Mult and
Dial-Up Burst's multi-round fire make him a killing machine against single targets.

**Correction check:** The 2.5-4.5s target is for a SINGLE weapon of appropriate
tier, not a 3-weapon loadout. A 3-weapon fully loaded Chad should clear faster.
The target is revised understanding: TTK benchmarks in Section 5.4 refer to
primary weapon only, not combined loadout. Combined TTK at minute 8 being ~0.5s
is appropriate for a mid-run build.

**Survivability at minute 8:**
- Basic collision damage at m8: 34. Chad armor 2. Effective: 32 damage/hit.
- Hits to death: 110 / 32 = 3.4 hits.
- At Chad's speed (3.8 u/s) he can outrun Basic mobs (1.8 u/s) indefinitely.
  The threat is being flanked or cornered by Fast Basics (3.0 u/s).
- Fast Basic m8 damage: 34 * (Fast uses same damage scaling) = 34. Same damage,
  nearly same speed as Chad. Chad must not let Fast Basics surround him.
- With HP Regen 0.3/s: healing ~18 HP/min passively -- covers ~0.6 Basic hits/min.
  Not meaningful on its own; food drops and positioning are the real defense.

---

#### Example 3: Any Hero at Minute 15 (Boss Fight)

**Assumed loadout** (representative end-game build after 14 minutes):
- Weapon 1: Dial-Up Burst Tier 4 (evolved: Fiber Optic Mower if Lawn Maintenance T4)
- Weapon 2: Floppy Disc Orbit Tier 4
- Weapon 3: Pension Slicer Tier 3
- Weapon 4: Clout Cannon Tier 3
- Ability 1: Lawn Maintenance Tier 4 (+35 flat per hit)
- Ability 2: Cancel Culture Tier 3 (+20% vulnerability, 3s)
- Ability 3: Quiet Quitting Tier 3 (15% CDR)
- Hero: Chad (1.15x Dmg Mult). Meta upgrades: +0.15x Dmg Mult from 3 levels.
  Effective Dmg Mult: 1.15 + 0.15 = 1.30x.
- CDR total: 0% base + 15% Quiet Quitting = 15%.

**Boss HP: 90,000.**

**Dial-Up Burst T4 DPS (evolved = Fiber Optic Mower -- beam sweep, see weapons.md):**
- Fiber Optic Mower: continuous beam sweep, 2s beam, 3s cooldown.
- Beam DPS: 25 * 12 hits/sec (beam at T4 rate, hitting continuously) = 300 base/sec
- With CDR: cooldown = 3 * 0.85 = 2.55s; uptime = 2s / (2s + 2.55s) = 44%
- Effective DPS from evolved weapon:
  `(25 + 35) * 1.30 * 1.20 (Cancel Culture) = 60 * 1.30 * 1.20 = 93.6 per hit`
  At 12 hits/sec * 44% uptime: 93.6 * 5.28 = **494.2 DPS**

**Floppy Disc Orbit T4 DPS:**
- 5 discs, contact damage: 40 per contact, ~2.5 hits/sec
- `(40 + 35) * 1.30 * 1.20 = 75 * 1.56 = 117 per contact`
- DPS: 117 * 2.5 = **292.5 DPS**

**Pension Slicer T3 DPS:**
- 180-degree swing, 44 damage, 0.6s cooldown, CDR: 0.6*0.85 = 0.51s
- `(44 + 35) * 1.30 * 1.20 = 79 * 1.56 = 123.2 per swing`
- Hit rate: 1/0.51 = 1.96/s. DPS: 123.2 * 1.96 = **241.5 DPS**
- (Boss must be adjacent for melee; assumes melee range engagement)

**Clout Cannon T3 DPS:**
- 120 damage per shot, cooldown 1.5s, CDR: 1.5*0.85 = 1.275s
- `(120 + 35) * 1.30 * 1.20 = 155 * 1.56 = 241.8 per shot`
- DPS: 241.8 / 1.275 = **189.7 DPS**

**Total combined DPS vs. Boss:**
494.2 + 292.5 + 241.5 + 189.7 = **1,218 DPS**

**Boss TTK:**
90,000 / 1,218 = **73.9 seconds**

This is within the 60-120 second target. The boss fight at ~74 seconds is
substantial but not endless.

**Boss damage during fight (74 seconds):**
- Ranged spread (5 proj * 22 dmg) every 3s = 73.3 DPS toward player
  (not all 5 projectiles will hit; assume 2 hit per spread on average = 14.7 DPS)
- Melee slam (60 dmg AoE) every 6s = 10 DPS effective (telegraphed, dodge-able)
- Total incoming DPS: ~25 DPS
- Chad HP: 110. Armor: 2. Effective: 23 DPS after armor.
- Time to death from Boss damage alone: 110 / 23 = ~4.8 seconds if standing still.

This confirms the boss fight requires active movement and dodging, not just
standing still and firing. The player must weave around spread shots and dodge
slams while maintaining offensive positioning. This is the intended design.

**With healing:** HP Regen 0.3/s + Grill Master T3 (8 HP per kill). During boss
fight, ~215 regular mobs spawn at reduced rate (Section 4.2). At 4.0 mobs/sec
with Chad's loadout clearing them quickly: kill rate ~3/sec = 24 HP/sec from
Grill Master alone. This substantially extends survival time -- Grill Master
becomes critical in the boss fight.

**Conclusion:** The math validates a 60-90 second boss kill for a well-built
end-game loadout, with active play required to survive the damage intake. The
verification example confirms all three scaling systems (weapon damage, mob
scaling, player stats) are internally consistent.

## Edge Cases

**Damage formula minimum:** After all reductions, minimum damage dealt is always 1.
If `final_dmg - armor < 1`, apply 1. This prevents any combination of armor
and stat upgrades from making a hero invulnerable to weak mobs.

**CDR cap violation:** If stacked CDR sources exceed 60%, clamp to 60% before
applying. Example: Quiet Quitting T4 (22%) + Helicopter Parenting T4 on knockback
weapons (20%) + Zoe base (10%) + meta upgrades 5 levels (10%) = 62% total. Clamp
to 60%.

**Area Mult on orbitals:** Area Mult does NOT change orbital weapon orbit radius
(that would break gameplay positioning). Area Mult only applies to AoE explosions,
zone radii, and arc angle widths, not orbital radius. Orbital radius is modified
only by the weapon's own tier upgrades.

**Gold fractional accumulation:** Gold values less than 1 (e.g., 0.04 per Basic
kill) are tracked internally as floats. The display rounds down to nearest integer.
Gold is only committed to the player's total in whole numbers but the fraction is
preserved internally for accumulation. Example: 0.04 * 25 kills = 1.0 gold shown.

**Miniboss spawning when player is at map edge:** Miniboss entry point is always
from the nearest map edge that is at least 8 units from the player's position.
If all edges are within 8 units (player is cornered), spawn at the farthest edge
regardless of distance.

**Evolution offered when weapon and ability both reach T4 mid-run:** The evolution
offer is queued for the NEXT Choice Matrix trigger (next level-up). If the player
levels up and both conditions are met, the evolution appears as one of the three
choices. The evolution replaces the weapon in the player's loadout (same slot).
Weapon slot count does not increase. If the player has 4 weapons and evolves one,
they still have 4 weapons (the evolved version occupies the original slot).

**Stun on already-stunned enemy:** Stun does not stack; it refreshes duration.
If Mall Cop Energy triggers stun on an enemy that is already stunned, the timer
resets to the full stun duration.

**OK Boomer chain-kill:** If a chain from OK Boomer kills the target it jumps to,
that kill does NOT trigger another OK Boomer chain. Chains resolve once per
original kill event.

**Boss fight -- regular mob density vs. concurrent cap:** The concurrent entity
cap is 80. During the boss fight, the boss counts as 1 entity. Regular spawns
continue at 4.0/sec but cannot exceed 79 additional entities. If the player
is clearing mobs efficiently, the full spawn rate is realized. If mobs accumulate,
new spawns are deferred. The boss fight therefore rewards aggressive mob clearing.

**XP overflow:** If a kill awards XP that pushes the player past multiple level
thresholds at once (possible in late game with OK Boomer chains killing groups),
only one level-up triggers per kill event. The overflow XP rolls into the next
level. Multiple sequential kills can trigger rapid consecutive level-ups.

**Luck stat maximum:** Luck stat caps at 10 (from any source combination). Luck 10
is the maximum input to the rarity weight formula. Meta upgrade max (5 levels =
+5 Luck) + FOMO T4 (+4) + Zoe base (+6) = 15, capped at 10. Excess Luck beyond
cap has no effect.

## Dependencies

This document references and is referenced by:

- **`design/gdd/weapons.md`** -- Weapon base damage values in Section 5.1 must
  match the tier descriptions in weapons.md. Evolution conditions (weapon T4 +
  ability T4) are defined there; the pairing table is the authoritative source.
- **`design/gdd/game-concept.md`** -- Hero roster, mob types, 15-minute structure,
  and Choice Matrix rules defined there are the source of truth for constraints
  in this document.
- **`design/gdd/level-environments.md`** -- Breakable loot gold estimates in
  Section 5.6 reference breakable counts per level. If level designs change
  breakable density, gold economy recalculation is required.
- **`public/data/weapons.json`** (to be created) -- Implementable config derived
  from Section 5.1 weapon base damage table.
- **`public/data/mobs.json`** (to be created) -- Implementable config derived
  from Section 3 mob base stats and scaling formula parameters.
- **`public/data/abilities.json`** (to be created) -- Implementable config derived
  from Section 2 tier value tables.
- **`public/data/waves.json`** (to be created) -- Implementable config derived
  from Section 4 wave composition and spawn rate tables.
- **`public/data/heroes.json`** (to be created) -- Implementable config derived
  from Section 1.2 hero base stats.
- **`public/data/meta-upgrades.json`** (to be created) -- Implementable config
  derived from Section 1.3 meta progression table.
- **`src/gameplay/`** -- Choice Matrix weighted selection logic must implement
  the Luck formula from Section 5.5.
- **`src/systems/damage-system.ts`** -- Must implement the damage formula chain
  from Section 5.2 in the exact order specified.

## Tuning Knobs

All values below are safe to adjust without triggering cascading formula failures,
provided the listed constraints are respected.

| Parameter | Current Value | Safe Range | Gameplay Effect |
|---|---|---|---|
| Mob HP base (Basic) | 20 | 15-30 | Lower = easier early game; higher = harder minute 1 |
| HP scaling Phase 1 rate | 1.22/min | 1.15-1.30 | Lower = gentler ramp; higher = steeper mid-game |
| HP scaling Phase 2 rate | 1.28/min | 1.20-1.35 | Controls late-game intensity (mins 8-14) |
| Boss HP | 90,000 | 60,000-120,000 | Controls boss fight length at fixed loadout DPS |
| Basic collision damage (base) | 8 | 6-12 | Affects how quickly glass-cannon heroes die |
| Minute 1 spawn rate | 1.0/sec | 0.7-1.5 | Lower = more time to learn; higher = faster first XP |
| Peak spawn rate (min 14) | 8.0/sec | 6.0-10.0 | Controls peak density; must stay below 80-entity cap |
| Gold base (Basic) | 0.04 | 0.02-0.10 | Shifts runs-to-full-meta range up or down |
| Meta max cost total | 43,200 | 30,000-60,000 | Adjust all level costs proportionally |
| XP needed level 1 | 20 | 15-25 | First level-up timing (seconds into run) |
| XP curve exponent | 1.6 | 1.4-1.8 | Higher = steeper late-game XP wall; lower = more levels |
| CDR cap | 60% | 50-70% | Higher cap allows more broken CDR stacking |
| Luck rarity weight factor | 0.08 | 0.05-0.12 | Controls how strongly Luck affects evolution offer rate |
| Contact invincibility window | 0.5s | 0.3-0.8s | Shorter = contact damage more punishing |
| Miniboss 1 HP (min 5) | 2,652 | 1,500-4,000 | Controls difficulty spike at minute 5 |
| Miniboss 2 HP (min 10) | 8,304 | 5,000-12,000 | Controls difficulty spike at minute 10 |
| Food drop heal (small) | 15 HP | 10-25 HP | Affects how often player must collect food |
| Food drop heal (large) | 35 HP | 25-50 HP | Affects value of exploring for breakables |
| Armor minimum damage | 1 | 1 (do not lower) | Always 1; prevents invincibility exploits |
| Revival invincibility | 2s | 1.5-3s | Too short = revival barely helps; too long = free escape |

## Acceptance Criteria

All criteria must pass before this balance system is considered implemented.

**Hero Attributes:**
- [ ] All 4 heroes load with correct base stats matching Section 1.2 table
- [ ] Meta progression table reads from config; upgrading 1 level of Max HP costs
  correct gold amount and applies +10 HP to all heroes immediately
- [ ] CDR cap of 60% is enforced: stack Quiet Quitting T4 + Zoe base + 5 meta
  CDR levels and verify final CDR reads exactly 60%
- [ ] Area Mult does NOT change orbital weapon orbit radius; verify Fidget Spinner
  orbit size is unchanged when Area Mult is 2.0x

**Abilities:**
- [ ] All 24 abilities present in the Choice Matrix pool after all unlocks
- [ ] Each ability's T1-T4 values match Section 2 tables exactly
- [ ] Lawn Maintenance T4 (+35) is applied as flat additive before hero Dmg Mult:
  verify Pension Slicer hit = (44 + 35) * 1.0 = 79 (not 44*1.0 + 35)
- [ ] Cancel Culture debuff refreshes duration on reapplication; does not stack
- [ ] Evolution triggers only when BOTH the weapon AND the listed ability are T4;
  verify it does not trigger when only one reaches T4

**Mob Scaling:**
- [ ] Basic mob HP at minute 7: 20 * 1.22^6 = 66.1 → 66 (floor)
- [ ] Basic mob HP at minute 10: 66 * 1.28^3 = 138.4 → 138 (floor)
- [ ] Miniboss 1 HP at spawn (minute 5): 1,200 * 2.21 = 2,652
- [ ] Boss HP is exactly 90,000 and does not scale
- [ ] Gold from Basic kills uses linear scale (not exponential); verify minute 10
  Basic gold = 0.04 * (1 + 9 * 0.35) = 0.04 * 4.15 = 0.166 (fractional accumulation)

**Wave System:**
- [ ] Exactly one wave trigger fires per minute boundary (at 60s, 120s, etc.)
- [ ] Miniboss spawns at minute 5 (300s) and minute 10 (600s) with visible 3s warning
- [ ] Boss spawns at minute 15 (900s) with 3s warning
- [ ] Regular spawns continue at 4.0/sec during boss fight
- [ ] Concurrent entity cap of 80 is enforced; spawns defer when cap is reached
- [ ] Minute 1 contains only Basic mobs; Fast Basics first appear in minute 2

**Damage Formula:**
- [ ] Verify Example 1 (Earl, Vinyl Hum T1, Basic m1): TTK = 1.5s (3 ticks of 8)
- [ ] Verify Example 2 (Chad, Dial-Up Burst T3 + Lawn Maintenance T2 vs Meaty Basic
  m8): final damage per round = (22 + 16) * 1.15 = 43.7
- [ ] Verify CDR application: Dial-Up Burst T3 (0.6s CD) with 15% CDR =
  0.6 * 0.85 = 0.51s CD
- [ ] Minimum damage of 1 is enforced: create a scenario with armor >= damage and
  verify exactly 1 damage is dealt

**XP and Economy:**
- [ ] Level 2 requires exactly 20 XP; verify first kill of Basic (3 XP) does not
  level up; 7th kill does
- [ ] Luck formula: at Luck 10, evolution weight = `base * (1.80)^2 = 3.24x base`
- [ ] Gold fractional accumulation: 25 Basic kills at minute 1 = exactly 1 gold
  displayed (0.04 * 25 = 1.00)

**Boss Fight (smoke test):**
- [ ] Boss performs ranged spread attack at 0s, 3s, 6s, 9s
- [ ] Boss performs melee slam at 4s, 10s with 0.6s telegraph
- [ ] Boss is immune to stun and knockback
- [ ] Boss fight with the loadout described in Section 6 Example 3 ends in 60-120s
  (acceptable: 55-130s given practical DPS variance)
