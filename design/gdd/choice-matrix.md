# Choice Matrix

> **Status**: In Design
> **Priority**: MVP | **Layer**: Progression
> **Last Updated**: 2026-03-23
> **File**: `src/gameplay/choice-matrix.ts`

## Overview

The Choice Matrix is the build-defining system. On every level-up, the game pauses
and presents 3 options. The player picks one. This is where the player's build
takes shape — what weapons they acquire, which abilities they invest in, and
whether they pursue evolution pairings. The weighting logic ensures meaningful
choices: new weapons are prioritized when slots are open, upgrades appear for
owned items, and evolutions appear when conditions are met. The Luck stat tilts
rarity toward better offerings.

## Player Fantasy

Every level-up should feel like a meaningful decision. "Do I take the new weapon
or upgrade my existing one? Do I take the ability that pairs with my weapon for
evolution, or the utility ability that helps me survive right now?" The best runs
are the ones where the Choice Matrix offered the perfect options at the perfect
time — and the player recognized the opportunity.

## Detailed Design

### Core Rules

1. Triggered by `onLevelUp` event from XP & Level System.
2. Game pauses immediately. Choice Matrix UI overlay appears.
3. Exactly 3 options are presented. Player must pick one (no skip, no reroll).
4. Options are drawn from the **available pool** using weighted random selection.
5. After selection, the upgrade is applied instantly and gameplay resumes.
6. The available pool grows as the player unlocks weapons/abilities via
   Meta Progression.

### Option Types

| Type | Description | When Offered |
|------|-------------|-------------|
| **New Weapon** | Acquire a weapon you don't have | Hero has < 4 weapons AND unlocked weapons exist in pool |
| **Weapon Upgrade** | Tier up a weapon you own (T1→T2, etc.) | Hero has a weapon below T4 |
| **New Ability** | Acquire an ability you don't have | Hero has < 4 abilities AND unlocked abilities exist in pool |
| **Ability Upgrade** | Tier up an ability you own | Hero has an ability below T4 |
| **Evolution** | Evolve a weapon (weapon T4 + paired ability T4) | Evolution conditions met |

### Selection Algorithm

The algorithm generates 3 options with no duplicates:

```
function generateOptions(hero, pool, luck):
    options = []
    candidates = buildCandidateList(hero, pool)
    weights = assignWeights(candidates, hero, luck)

    for i in range(3):
        selected = weightedRandomPick(candidates, weights)
        options.push(selected)
        candidates.remove(selected)
        // Also remove duplicates (can't offer same weapon twice)
        removeDuplicates(candidates, selected)

    return options
```

### Candidate Building

```
candidates = []

// Evolution candidates (highest priority — always included if eligible)
for each weapon in hero.weapons:
    if weapon.tier === 4:
        pairedAbility = findPairedAbility(weapon, hero.abilities)
        if pairedAbility && pairedAbility.tier === 4:
            candidates.push({ type: EVOLUTION, weapon, ability: pairedAbility })

// New weapon candidates
if hero.weaponCount < 4:
    for each weapon in pool.weapons:
        if !hero.hasWeapon(weapon) && weapon.unlocked:
            candidates.push({ type: NEW_WEAPON, weapon })

// Weapon upgrade candidates
for each weapon in hero.weapons:
    if weapon.tier < 4 && !weapon.evolved:
        candidates.push({ type: WEAPON_UPGRADE, weapon, toTier: weapon.tier + 1 })

// New ability candidates
if hero.abilityCount < 4:
    for each ability in pool.abilities:
        if !hero.hasAbility(ability) && ability.unlocked:
            candidates.push({ type: NEW_ABILITY, ability })

// Ability upgrade candidates
for each ability in hero.abilities:
    if ability.tier < 4:
        candidates.push({ type: ABILITY_UPGRADE, ability, toTier: ability.tier + 1 })
```

### Weight Assignment

Each candidate type has a base weight. Luck modifies evolution/rare weights.

| Candidate Type | Base Weight | Notes |
|---------------|-------------|-------|
| Evolution | 200 | Highest priority when available. Luck boosts further. |
| New Weapon | 100 | Prioritized when weapon slots are open. |
| Weapon Upgrade | 80 | Solid investment. |
| New Ability | 60 | Lower than weapons (abilities support weapons). |
| Ability Upgrade | 50 | Lowest base weight. |

**Luck modifier on evolutions:**
```
evolutionWeight = 200 * (1 + luck * 0.08)^2
```

At Luck 0: weight = 200
At Luck 5: weight = 200 * 1.40^2 = 392
At Luck 10: weight = 200 * 1.80^2 = 648

Higher luck dramatically increases the chance of seeing evolution options.

**Weapon slot modifier:**
```
if hero.weaponCount < 4:
    newWeaponWeight *= 1.5  // boost when slots are open
if hero.weaponCount >= 4:
    newWeaponWeight = 0     // can't offer new weapons when full
```

**Ability slot modifier:**
```
if hero.abilityCount < 4:
    newAbilityWeight *= 1.3
if hero.abilityCount >= 4:
    newAbilityWeight = 0
```

### Pool Sizes

**Starting pool (before unlocks):**
- Weapons: 4 (one starter per hero — all 4 starters available to all heroes)
- Abilities: 8 (2 per generation)

**Maximum pool (all unlocked):**
- Weapons: 16
- Abilities: 24

The Choice Matrix draws from whatever is currently unlocked. Unlocks happen via
Meta Progression (spending cash between runs).

### Option Presentation Order

The 3 options are sorted for display:
1. Evolutions first (gold border, prominent)
2. New weapons second (weapon icon)
3. Upgrades third (tier-up arrow icon)
4. New abilities / ability upgrades last

### Selection Effects

When the player picks an option:

| Type | Effect |
|------|--------|
| New Weapon | Add weapon to next empty slot. Initialize at T1. Starts firing immediately on resume. |
| Weapon Upgrade | Increment tier. Recalculate stats from config. Visual: weapon icon glows. |
| New Ability | Add ability to next empty slot. Initialize at T1. Effect applies immediately. |
| Ability Upgrade | Increment tier. Recalculate values. Effect updates immediately. |
| Evolution | Transform weapon in slot. Paired ability consumed into evolution. Visual: dramatic evolution animation (1.5s before resume). |

### Evolution Animation

When an evolution is selected, before resuming gameplay:
1. Choice Matrix UI dismisses
2. Evolution cinematic plays (1.5s):
   - Weapon and ability icons merge on screen
   - Flash of light
   - Evolved weapon icon appears with its name
   - Screen shake (heavy)
   - Announcer host reacts ("YOU DID THE THING!")
3. Gameplay resumes with evolved weapon active

### States and Transitions

| State | Description |
|-------|-------------|
| **INACTIVE** | Normal gameplay. No Choice Matrix visible. |
| **GENERATING** | Level-up triggered. Building candidate list and options. (~1 frame) |
| **PRESENTING** | Overlay visible. 3 options shown. Waiting for player selection. |
| **APPLYING** | Selection made. Applying effect. For evolutions: playing animation. |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **XP & Level** | Inbound | onLevelUp event triggers generation |
| **Hero System** | Bidirectional | Reads weapon/ability slots; writes new acquisitions/upgrades |
| **Weapon System** | Outbound | New weapon initialization, tier upgrade, evolution transform |
| **Ability System** | Outbound | New ability initialization, tier upgrade |
| **Evolution System** | Outbound | Evolution trigger and transform |
| **Scene Manager** | Outbound | Pause on present, resume on apply |
| **Input System** | Outbound | Context switch to UI mode during presentation |
| **Announcer Host** | Outbound | Evolution announcement trigger |
| **Config Loader** | Inbound | Pool definitions, weight parameters |
| **Meta Progression** | Inbound | Reads unlock state for pool availability |
| **Save System** | Inbound | Reads which weapons/abilities are unlocked |

## Formulas

### XP-to-Level (referenced from XP & Level System)

```
xpNeeded(L) = 20 + (L - 1) * 12 + floor((L - 1)^1.6 * 3)
```

### Luck-Modified Evolution Weight

```
evolutionWeight = baseWeight * (1 + luck * 0.08)^2
```

### Weighted Random Selection

```
totalWeight = sum(all candidate weights)
roll = random(0, totalWeight)
cumulative = 0
for each candidate:
    cumulative += candidate.weight
    if roll < cumulative:
        return candidate
```

### Expected Options per Run

```
totalLevelUps ≈ 14 (no XP abilities)
choiceMatrixSelections = totalLevelUps - 1  // first selection at level 2
≈ 13 selections
```

### Expected Build at End of Run

With 13 selections, typical build:
- 4 weapons (4 selections for new weapons)
- 1-2 weapons at T3-T4 (3-4 upgrade selections)
- 3 abilities (3 new ability selections)
- 1 ability at T2-T3 (1-2 upgrade selections)
- 0-1 evolution (requires specific investment: ~6 selections into one weapon + one ability)

## Edge Cases

**Fewer than 3 candidates available:** If the pool is so small that fewer than 3
unique options exist (very early game with minimal unlocks), present as many as
available (1 or 2). This should only occur in the first few runs with the
starting pool of 4 weapons + 8 abilities.

**All weapons at T4, all abilities at T4, no evolutions eligible:** Present
remaining non-T4 items or utility upgrades. If literally everything is maxed
(extremely unlikely in a 15-minute run), present "skip" as an option. This is
a theoretical edge case — in practice, 13 selections cannot max everything.

**Evolution eligible but not offered:** Evolutions have the highest weight but
are still random. It's possible (though unlikely at high Luck) to not see an
evolution offer for 1-2 level-ups after becoming eligible. This creates tension
and makes the evolution feel more exciting when it finally appears.

**Player takes too long to choose:** No timer. The game remains paused. This is
a strategic decision point — players should take their time. (Future: optional
timer for competitive/speedrun modes.)

**Multiple evolutions eligible simultaneously:** Both are added to the candidate
list with full weight. The player might see 2 evolutions + 1 other option. They
can only pick one per level-up. The other remains available for the next level-up.

**Level-up during evolution animation:** Not possible. Evolution animation plays
BEFORE gameplay resumes. XP cannot be gained during the animation.

**Weapon slot full + only weapon upgrades available:** Valid. All 3 options will be
from the weapon upgrade, ability, or ability upgrade pools. No new weapons offered
when slots are full.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| XP & Level | Level-up trigger |
| Hero System | Current weapon/ability slots and tiers |
| Meta Progression / Save | Unlocked pool state |
| Config Loader | Weight params, pool definitions |

### Downstream

| System | What it needs |
|--------|-------------|
| Weapon System | New weapon / upgrade / evolution commands |
| Ability System | New ability / upgrade commands |
| Scene Manager | Pause/resume triggers |
| Choice Matrix UI | Option data for display |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| Evolution base weight | 200 | 100-500 | How often evolutions appear when eligible |
| New weapon base weight | 100 | 50-200 | How often new weapons are offered |
| Weapon upgrade weight | 80 | 40-150 | How often upgrades appear |
| New ability weight | 60 | 30-120 | How often abilities are offered |
| Ability upgrade weight | 50 | 25-100 | How often ability upgrades appear |
| Luck evolution exponent | 2 | 1-3 | How strongly Luck affects evolution appearance |
| Luck factor per point | 0.08 | 0.04-0.15 | Luck scaling rate |
| Weapon slot bonus | 1.5x | 1.0-2.0x | Boost for new weapons when slots open |
| Number of options | 3 | 2-4 | More options = more choice paralysis but more agency |

## Acceptance Criteria

- [ ] Exactly 3 options presented on each level-up
- [ ] No duplicate options (can't see same weapon twice)
- [ ] New weapons only offered when hero has < 4 weapons
- [ ] New abilities only offered when hero has < 4 abilities
- [ ] Evolutions offered when weapon T4 AND paired ability T4 both equipped
- [ ] Evolution has highest selection weight (appears most often when eligible)
- [ ] Luck stat increases evolution appearance rate (verify with Luck 0 vs 10)
- [ ] Selection applies immediately (weapon fires on resume, ability effect active)
- [ ] Evolution animation plays (1.5s) before gameplay resumes
- [ ] Game is fully paused during selection (no movement, spawning, or damage)
- [ ] Pool respects unlock state (only unlocked weapons/abilities appear)
- [ ] Starting pool: 4 weapons + 8 abilities (before any unlocks)
- [ ] Weight parameters loaded from config (not hardcoded)
- [ ] Edge case: fewer than 3 candidates → present what's available
