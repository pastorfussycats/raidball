# Weapons Design Document

## Overview

Generational Wealth features 16 weapons distributed across 4 generational heroes.
Every weapon maps to a **mechanical archetype first**, then receives generational
theming. Each hero starts with one unique weapon; the remaining 12 are unlockable
through the Choice Matrix. Weapons have 4 upgrade tiers and can evolve into
God-tier versions when paired with a maxed cross-generational ability.

## Player Fantasy

Build a loadout that combines melee, ranged, and defensive weapons from across
generations. Discover evolution pairings through experimentation. Feel the power
spike of a God-tier evolution after investing in a cross-generational build.

## Archetype Distribution

| Archetype | Category | Count | Weapons |
|---|---|---|---|
| Melee Front | Melee | 3 | Pension Slicer, Participation Trophy, Side Hustle Slash |
| Melee Sides | Melee | 2 | Latchkey Lash, Avocado Blades |
| Proximity/Aura | Defense | 3 | Vinyl Hum, WiFi Field, Pension Bubble |
| Projectile/Gun | Ranged | 4 | Rotary Round, Dial-Up Burst, Clout Cannon, 401K Shot |
| Drop/Zone | Ranged | 2 | Asbestos Cloud, Tide Pod Drop |
| Orbital | Defense | 2 | Floppy Disc Orbit, Fidget Spinner |

**Category Balance:** 5 Melee (31%) / 6 Ranged (38%) / 5 Defense (31%)

## Starter Weapons

| Hero | Starter | Archetype | Category | Playstyle |
|---|---|---|---|---|
| Earl (Boomer) | Vinyl Hum | Proximity/Aura | Defense | Passive farmer, newbie-friendly |
| Karen (Gen X) | Latchkey Lash | Melee Sides | Melee | Agile rogue, weave through mobs |
| Chad (Millennial) | Dial-Up Burst | Projectile/Gun | Ranged | Classic shooter, aim and kite |
| Zoe (Gen Z) | Fidget Spinner | Orbital | Defense | Aggressive orbit, dive into enemies |

Four distinct mechanical identities from minute one. No archetype overlap between starters.

---

## Detailed Rules

### Weapon 1: Vinyl Hum (Boomer) -- STARTER

- **Archetype:** Proximity/Aura
- **Category:** Defense
- **Behavior:** Emits a constant damage field in a circle around Earl. Radius starts
  small (~1.5 character widths). Damages all enemies within the field every 0.5s.
  Low per-tick damage. No directional input needed.
- **Upgrade Path:**
  - Tier 1: Base. Small radius, low damage, 0.5s tick rate.
  - Tier 2: Radius +30%. Tick rate to 0.4s. Adds slight knockback.
  - Tier 3: Radius +50% total. Tick rate 0.3s. Enemies in field slowed 15%.
  - Tier 4: Radius +75% total. Damage pulses ripple outward visually. Slow 25%.
    Small damage boost.
- **Visual:** Concentric vinyl record grooves ripple outward. Amber/brown sound waves.

### Weapon 2: Rotary Round (Boomer)

- **Archetype:** Projectile/Gun
- **Category:** Ranged
- **Behavior:** Fires a single slow-moving, hard-hitting projectile in facing direction.
  Low fire rate (1.2s cooldown), high per-hit damage, moderate projectile speed.
  Pierces 1 enemy at base.
- **Upgrade Path:**
  - Tier 1: Base. 1 projectile, 1 pierce, 1.2s cooldown.
  - Tier 2: Fire rate 1.0s. Projectile size +20%. Pierce +1.
  - Tier 3: Fire rate 0.8s. 2 projectiles in narrow spread (10 degrees). Pierce 3.
  - Tier 4: Fire rate 0.7s. 3 projectiles, 15-degree spread. Brief damage trail
    (0.3s linger). Pierce 4.
- **Visual:** Spinning rotary phone dial launches a heavy black disc trailing a
  coiled phone cord.

### Weapon 3: Pension Slicer (Boomer)

- **Archetype:** Melee Front
- **Category:** Melee
- **Behavior:** Swings wide arc in front (~120 degrees). Moderate damage, 0.8s between
  swings. Hits all enemies in arc. Short range (~1 character width).
- **Upgrade Path:**
  - Tier 1: Base. 120-degree frontal arc, 0.8s swing speed.
  - Tier 2: Arc 150 degrees. Swing speed 0.7s. Damage +15%.
  - Tier 3: Arc 180 degrees (full semicircle). Swing speed 0.6s. Every 3rd swing
    does double damage (critical rhythm).
  - Tier 4: Arc 220 degrees (slight rear coverage). Swing speed 0.5s. Critical every
    2nd swing. Enemies pushed back.
- **Visual:** Gold pocket watch on a chain, swung in an arc. Chain extends with
  upgrades. Tier 4: watch face cracks and glows.

### Weapon 4: Pension Bubble (Boomer)

- **Archetype:** Proximity/Aura
- **Category:** Defense
- **Behavior:** Pulsing defensive aura. Every 3s releases a burst damaging enemies in
  a medium ring with knockback. Lower DPS than Vinyl Hum but provides crowd control.
- **Upgrade Path:**
  - Tier 1: Base. Pulse every 3s, small knockback, medium ring.
  - Tier 2: Pulse every 2.5s. Knockback +30%. Ring radius +20%.
  - Tier 3: Pulse every 2s. Adds 1s slow field at pulse location. Knockback +50%.
  - Tier 4: Pulse every 1.5s. Enemies knocked back take bonus damage on next hit
    (vulnerability debuff, 2s). Ring radius +40% total.
- **Visual:** Translucent golden bubble expands outward like a financial safety net.
  Higher tiers flash dollar signs in the pulse ring.

### Weapon 5: Latchkey Lash (Gen X) -- STARTER

- **Archetype:** Melee Sides
- **Category:** Melee
- **Behavior:** Simultaneously strikes left and right. Two quick horizontal slashes,
  each ~60 degrees to either side. Fast (0.5s cooldown), lower per-hit damage than
  frontal melee. Does NOT hit directly in front or behind at base.
- **Upgrade Path:**
  - Tier 1: Base. Left+right 60-degree arcs, 0.5s speed.
  - Tier 2: Speed 0.4s. Arcs widen to 80 degrees. Damage +10%.
  - Tier 3: Speed 0.35s. Arcs 100 degrees (slight frontal overlap). Every hit has
    10% chance to drop a small XP gem.
  - Tier 4: Speed 0.3s. Arcs 120 degrees (near-360 coverage). 15% XP drop. Damage +25%.
- **Visual:** House key on a lanyard, swung like nunchucks. Lanyard extends and glows
  per tier. Tier 4: sparks fly from key.

### Weapon 6: Asbestos Cloud (Gen X)

- **Archetype:** Drop/Zone
- **Category:** Ranged
- **Behavior:** Drops a toxic cloud at player's current position. Lingers 3s, damages
  enemies who walk through. Player can keep moving after drop. 4s cooldown. Static.
- **Upgrade Path:**
  - Tier 1: Base. 1 cloud, 3s duration, 4s cooldown, small radius.
  - Tier 2: Duration 4s. Radius +25%. Cooldown 3.5s.
  - Tier 3: Drops 2 clouds (position + slightly behind). Duration 4.5s. Enemies
    in cloud slowed 20%.
  - Tier 4: 2 clouds, 5s duration. Radius +50% total. Slow 30%. Ramping DOT
    (longer in cloud = more damage).
- **Visual:** Greenish-grey particulate clouds with visible fibers. Retro-industrial.
  Higher tiers denser and more sickly.

### Weapon 7: Floppy Disc Orbit (Gen X)

- **Archetype:** Orbital
- **Category:** Defense
- **Behavior:** 2 floppy discs orbit at medium distance. Damage enemies on contact.
  Moderate orbit speed. Each disc hits independently.
- **Upgrade Path:**
  - Tier 1: Base. 2 discs, medium orbit, moderate speed.
  - Tier 2: 3 discs. Orbit speed +15%. Damage +10%.
  - Tier 3: 4 discs. Wider orbit. Each hit applies data-corruption debuff (enemy
    takes 10% more damage from all sources, 1.5s).
  - Tier 4: 5 discs. Speed +30% total. Debuff 15% for 2s. Afterimage trails damage.
- **Visual:** 3.5-inch floppy discs spinning in orbit. Pixelated energy trails at
  higher tiers. Tier 4: visible corrupted data static.

### Weapon 8: Participation Trophy (Gen X)

- **Archetype:** Melee Front
- **Category:** Melee
- **Behavior:** Slams trophy downward in front. Narrow frontal cone (~60 degrees) but
  high single-target damage. Slower (1.0s) but hits harder. Small shockwave on impact
  does reduced damage in tiny radius beyond hit point.
- **Upgrade Path:**
  - Tier 1: Base. 60-degree slam, 1.0s cooldown, small shockwave.
  - Tier 2: Cooldown 0.85s. Shockwave radius +30%. Shockwave damage 50% of main hit.
  - Tier 3: Cooldown 0.75s. Shockwave stuns 0.5s. Cone widens to 80 degrees.
  - Tier 4: Cooldown 0.6s. Every slam creates lingering ground crack (mini drop-zone,
    1.5s). Stun 0.75s. Cone 100 degrees.
- **Visual:** Cheap gold plastic trophy raised overhead and slammed. Confetti burst on
  impact. Higher tiers: trophy gets comically larger, confetti becomes metallic shrapnel.

### Weapon 9: Dial-Up Burst (Millennial) -- STARTER

- **Archetype:** Projectile/Gun
- **Category:** Ranged
- **Behavior:** Fires a 2-round burst forward in rapid succession. 0.7s cooldown between
  bursts, moderate damage per projectile, fast projectile speed. Travels straight until
  hitting enemy or leaving screen.
- **Upgrade Path:**
  - Tier 1: Base. 2-round burst, 0.7s cooldown.
  - Tier 2: 3-round burst. Cooldown 0.65s. Projectile speed +15%.
  - Tier 3: 3-round burst, fires in 2 directions (forward + nearest enemy auto-aim).
    Cooldown 0.6s.
  - Tier 4: 4-round burst, 3 directions (forward + two nearest). Cooldown 0.5s.
    Every 5th burst is a mega-shot that pierces all enemies in a line.
- **Visual:** Pixelated data packets firing in sequence. Faint dial-up screech on burst.
  Tier 4 mega-shot is a solid beam of connected data.

### Weapon 10: Side Hustle Slash (Millennial)

- **Archetype:** Melee Front
- **Category:** Melee
- **Behavior:** Rapid forward thrust/stab. Narrow cone (~45 degrees) but longer reach
  (~2 character widths). Very fast (0.4s cooldown), low per-hit damage. The precision
  archetype.
- **Upgrade Path:**
  - Tier 1: Base. Narrow thrust, 0.4s cooldown, 2-width reach.
  - Tier 2: Reach +20%. Every hit grants tiny speed boost (2%, stacks 5x, decays
    after 1s of not hitting).
  - Tier 3: Reach +35% total. Speed stacks to 8. Every 4th consecutive hit does
    double damage (combo system).
  - Tier 4: Reach +50% total. Speed stacks to 10. Combo every 3rd hit. Thrust
    pierces 2 enemies.
- **Visual:** Gig-economy phone screen thrust forward like a rapier. Shows delivery app.
  Higher tiers trail app notification icons.

### Weapon 11: WiFi Field (Millennial)

- **Archetype:** Proximity/Aura
- **Category:** Defense
- **Behavior:** WiFi signal waves in medium radius. Unlike Vinyl Hum (constant), WiFi
  Field pulses outward every 1.5s. Enemies closer take more damage (signal strength
  falloff). Edge enemies take reduced damage.
- **Upgrade Path:**
  - Tier 1: Base. Pulse every 1.5s. Damage falls off with distance.
  - Tier 2: Pulse every 1.3s. Radius +20%. Close-range damage +15%.
  - Tier 3: Pulse every 1.1s. Radius +35% total. Close-range enemies briefly frozen
    0.3s ("disconnected").
  - Tier 4: Pulse every 0.9s. Radius +50% total. Freeze 0.5s. Every 3rd pulse is
    "full bar" -- double damage at all ranges.
- **Visual:** WiFi signal arcs radiating outward. Higher tiers: more solid, crackle
  with blue-white energy.

### Weapon 12: Clout Cannon (Millennial)

- **Archetype:** Projectile/Gun
- **Category:** Ranged
- **Behavior:** Fires a single large, slow projectile that explodes on first enemy
  contact. Splash damage in radius. Long cooldown (2.0s), high burst. The rocket
  launcher archetype.
- **Upgrade Path:**
  - Tier 1: Base. 1 projectile, 2.0s cooldown, small explosion.
  - Tier 2: Explosion radius +30%. Cooldown 1.8s. Leaves 1s fire patch.
  - Tier 3: Explosion radius +50% total. Cooldown 1.5s. Fire patch 1.5s. Projectile
    speed +20%.
  - Tier 4: Cooldown 1.3s. 2 projectiles (forward + densest cluster). Fire patch 2s.
    Explosion applies "cancelled" debuff (enemies deal 20% less, 2s).
- **Visual:** Massive thumbs-up icon as projectile. Explosion bursts social media
  notification icons. Fire patch is glowing engagement metrics.

### Weapon 13: Fidget Spinner (Gen Z) -- STARTER

- **Archetype:** Orbital
- **Category:** Defense
- **Behavior:** 3 spinner arms orbit Zoe at close range. Fast spin. Damage on contact.
  Tight orbit (~1 character width). Lower per-hit than Floppy Disc but hits more
  frequently (3 arms + faster spin).
- **Upgrade Path:**
  - Tier 1: Base. 3 arms, close orbit, fast spin.
  - Tier 2: Orbit radius +20%. Spin speed +15%. Damage +10%.
  - Tier 3: 4 arms. Orbit +35% total. Arms fling small projectile tangentially
    every 2s (50% arm damage).
  - Tier 4: 5 arms. Orbit +50% total. Fling every 1.5s. Spin +30% total. Wind
    effect slows enemies within 1.5x orbit radius by 10%.
- **Visual:** Neon fidget spinner orbiting Zoe. Each arm distinct bright color. Higher
  tiers: rainbow trails, flung projectiles are spinning mini-spinners.

### Weapon 14: Avocado Blades (Gen Z)

- **Archetype:** Melee Sides
- **Category:** Melee
- **Behavior:** Two avocado halves fly outward left and right in boomerang pattern.
  Travel ~2 character widths out, then return. Damage on both trips. 0.8s cooldown.
  Wider reach than Latchkey Lash but slower with travel time.
- **Upgrade Path:**
  - Tier 1: Base. 2 boomerang blades, left+right, 0.8s cooldown.
  - Tier 2: Range +25%. Cooldown 0.7s. Blades spin faster (more hits during travel).
  - Tier 3: Range +40% total. Cooldown 0.6s. 4 blades total (left, right, upper-left,
    lower-right).
  - Tier 4: 6 blades (hexagonal). Range +50%. Cooldown 0.5s. Each blade leaves
    "toast trail" (30% damage to enemies crossing it).
- **Visual:** Halved avocados with pit as spinning blade edge. Bright green with brown
  pit. Tier 4: golden toast-colored particle trail.

### Weapon 15: Tide Pod Drop (Gen Z)

- **Archetype:** Drop/Zone
- **Category:** Ranged
- **Behavior:** Drops a colorful orb at a random nearby enemy's position (smart
  targeting, 4-unit radius). Detonates on impact creating swirling damage zone for 2.5s.
  3.5s cooldown. Unlike Asbestos Cloud, this actively targets clusters.
- **Upgrade Path:**
  - Tier 1: Base. 1 pod, random enemy target, 2.5s zone, 3.5s cooldown.
  - Tier 2: 2 pods (two targets). Duration 3s. Same cooldown (double output).
  - Tier 3: 2 pods. Duration 3.5s. Radius +25%. Ramping DOT. Vivid colors.
  - Tier 4: 3 pods. Duration 4s. Radius +40% total. Overlapping pods create
    "forbidden snack" mega-zone (+50% bonus damage). Cooldown 3s.
- **Visual:** Translucent swirling blue/orange/white pods. Bubbly iridescent damage
  field. Tier 4 overlaps: intense chromatic explosion.

### Weapon 16: 401K Shot (Gen Z)

- **Archetype:** Projectile/Gun
- **Category:** Ranged
- **Behavior:** Fires a piercing projectile that passes through ALL enemies in a line.
  Lower damage per hit but unlimited pierce. 0.9s fire rate. Narrow but travels full
  screen. Rewards lining up enemies.
- **Upgrade Path:**
  - Tier 1: Base. 1 projectile, infinite pierce, 0.9s cooldown.
  - Tier 2: Cooldown 0.8s. Width +30%. Each enemy pierced increases damage by 5%
    for next enemy.
  - Tier 3: Cooldown 0.7s. Width +50% total. Pierce ramp 8%. Fires 2 projectiles
    (forward + backward).
  - Tier 4: Cooldown 0.6s. 3 projectiles (forward, backward, densest cluster).
    Ramp 12%. Hitting 5+ enemies triggers burst AOE at travel end.
- **Visual:** Green financial ticker arrow (stock going up). Each enemy pierced adds
  dollar sign particle. Tier 4 explosion: burst of gold coins.

---

## Evolution Pairings

All evolutions require cross-generational pairing (weapon from one gen + ability
from a different gen). This forces build diversity and rewards experimentation.

| # | Weapon | Ability | Evolution Name | Effect |
|---|---|---|---|---|
| 1 | Vinyl Hum (Boomer) | Doomscrolling (Gen Z) | **Endless Groove** | Aura becomes vortex pulling enemies inward while damaging. Pull scales with radius. |
| 2 | Rotary Round (Boomer) | Avocado Toast (Mill) | **Brunch Cannon** | Projectiles explode into 6 toast shards scattering in a circle. Each shard: 40% base damage. |
| 3 | Pension Slicer (Boomer) | TikTok Dance (Gen Z) | **Gold Watch Whirlwind** | Frontal arc becomes continuous 360-degree spin. 2s spin every 5s, constant melee damage all directions. |
| 4 | Pension Bubble (Boomer) | Helicopter Parenting (Gen X) | **Market Crash** | Pulse knockback massively increased. Each pulse drops gold equal to 5% of damage dealt. Wall-slam bonus damage. |
| 5 | Latchkey Lash (Gen X) | OK Boomer (Mill) | **Estranged Fury** | Side strikes chain-lightning between enemies. Each hit arcs to 2 additional targets within 2 units. Arc: 60% damage. |
| 6 | Asbestos Cloud (Gen X) | Crypto Bro (Gen Z) | **Toxic Ledger** | Clouds now slow-home toward nearest enemy cluster. 8% chance per tick to drop bonus gold. |
| 7 | Floppy Disc Orbit (Gen X) | Social Security (Boomer) | **Legacy Drive** | Orbital discs doubled. Each hit heals player 2% of damage dealt. Orbit radius pulses rhythmically. |
| 8 | Participation Trophy (Gen X) | Quiet Quitting (Mill) | **Trophy Case Slam** | Each slam creates persistent ground trophy (5s) that fires weak projectiles at nearby enemies. Max 4 active. |
| 9 | Dial-Up Burst (Mill) | Lawn Maintenance (Boomer) | **Fiber Optic Mower** | Burst replaced by continuous beam sweeping left-to-right. 2s beam, 3s cooldown. Cuts through all enemies. |
| 10 | Side Hustle Slash (Mill) | Stranger Danger (Gen X) | **Gig Economy Blitz** | Every 3rd hit dashes player forward 3 units through enemies dealing damage. Brief invulnerability during dash. |
| 11 | WiFi Field (Mill) | Cancel Culture (Gen Z) | **Dead Zone** | Pulse debuffs enemies: "No Signal" disables special attacks (miniboss abilities) for 2s. Pulse damage +30%. |
| 12 | Clout Cannon (Mill) | Lead Paint (Gen X) | **Viral Bombardment** | Enemies killed by explosion fire mini-clout projectiles at nearest enemy. Chains up to 5 times. |
| 13 | Fidget Spinner (Gen Z) | Bootstraps (Boomer) | **Perpetual Motion** | Orbit speed doubled. Every full rotation generates expanding shockwave ring. Shockwave: 30% of orbital damage. |
| 14 | Avocado Blades (Gen Z) | Participation Points (Mill) | **Smashed Returns** | Boomerang blades bounce between enemies instead of returning. Up to 6 bounces. Damage +10% per bounce. |
| 15 | Tide Pod Drop (Gen Z) | Whatever Mom (Gen X) | **Forbidden Feast** | Zone radius doubled. Enemies killed in zone explode into mini-pods creating sub-zones (25% radius, 1s). Chain reaction. |
| 16 | 401K Shot (Gen Z) | Woodstock Spirit (Boomer) | **Compound Interest** | Pierce ramp increased to 25% per enemy. Projectile splits into 2 at every 3rd enemy. Splits inherit damage bonus. Exponential. |

## Cross-Gen Pairing Summary

- Boomer weapon + Gen Z ability: 2
- Boomer weapon + Millennial ability: 1
- Boomer weapon + Gen X ability: 1
- Gen X weapon + Millennial ability: 2
- Gen X weapon + Gen Z ability: 1
- Gen X weapon + Boomer ability: 1
- Millennial weapon + Boomer ability: 1
- Millennial weapon + Gen X ability: 2
- Millennial weapon + Gen Z ability: 1
- Gen Z weapon + Boomer ability: 2
- Gen Z weapon + Millennial ability: 1
- Gen Z weapon + Gen X ability: 1

Every evolution is cross-generational. No same-gen pairings exist.

---

## Formulas

All damage, cooldown, and scaling values above are tuning targets. Final values
will be defined in `public/data/weapons.json` and balanced via the economy
designer. The ratios and percentages listed here are the design intent.

## Edge Cases

- Player at max weapons (4) and offered a weapon they don't have: weapon is still
  offered but cannot be accepted. Choice Matrix should not offer weapons when all
  4 slots are filled unless an upgrade or evolution is available.
- Evolution offered when slots are full: evolution replaces the weapon being evolved
  (same slot), so this is always valid.
- Multiple proximity/aura weapons: damage stacks. Each runs its own tick/pulse
  timer independently.

## Dependencies

- Choice Matrix system (weighted selection logic)
- Object pooling (projectile recycling for gun-type weapons)
- Collision system (hit detection per archetype pattern)
- Ability system (for evolution pairing checks)

## Tuning Knobs

- All numerical values (damage, cooldown, radius, pierce count, etc.)
- Archetype-specific scaling curves
- Evolution trigger conditions
- Starting weapon assignment per hero

## Acceptance Criteria

- [ ] Each hero starts with their designated weapon and it functions correctly
- [ ] All 6 archetypes behave distinctly in gameplay
- [ ] Upgrade tiers 1-4 produce visible and mechanical improvements
- [ ] Evolution triggers correctly when weapon AND paired ability both reach Tier 4
- [ ] Cross-gen pairing requirement is enforced (no same-gen evolutions possible)
- [ ] All 16 weapons can be acquired and upgraded in a single run
- [ ] Category balance feels fair: melee, ranged, and defense builds all viable
