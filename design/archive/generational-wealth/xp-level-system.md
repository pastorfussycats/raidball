# XP & Level System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Progression
> **Last Updated**: 2026-03-23
> **File**: `src/gameplay/xp-level-system.ts`

## Overview

The XP & Level System converts collected DNA into experience points, tracks the
XP bar toward level thresholds, and triggers the Choice Matrix on each level-up.
It is the bridge between combat (killing enemies) and progression (upgrading your
build). The XP curve is designed so the player levels up rapidly early (first
level-up in ~3 seconds) and gradually slows as the run progresses, targeting
13-16 total Choice Matrix selections per run.

## Player Fantasy

Constant, visible progression. The XP bar fills visibly with every pickup.
Level-ups come fast early — the player feels their build taking shape within the
first 2 minutes. Later level-ups feel earned as the bar takes longer to fill,
but each one matters more (evolution opportunity, key ability tier-up).

## Detailed Design

### Core Rules

1. DNA gems collected by the hero add XP to the current level's progress bar.
2. When XP reaches the threshold for the next level, the hero levels up.
3. Each level-up triggers exactly one Choice Matrix selection (pause + 3 options).
4. XP overflow rolls into the next level (no wasted XP).
5. There is no level cap. The XP curve continues scaling, but in practice players
   reach level 14-18 in a 15-minute run.
6. The Mixtape Mastery ability applies an XP multiplier to all XP gains.

### XP Threshold Formula

```
xpNeeded(level) = 20 + (level - 1) * 12 + floor((level - 1)^1.6 * 3)
```

| Level | XP Needed | Cumulative | Approx Minute Reached |
|-------|-----------|------------|----------------------|
| 1→2 | 20 | 20 | 0:03 (3 seconds) |
| 2→3 | 32 | 52 | 0:10 |
| 3→4 | 47 | 99 | 0:20 |
| 4→5 | 63 | 162 | 0:35 |
| 5→6 | 81 | 243 | 0:55 |
| 6→7 | 101 | 344 | 1:20 |
| 7→8 | 122 | 466 | 1:50 |
| 8→9 | 144 | 610 | 2:30 |
| 9→10 | 168 | 778 | 3:15 |
| 10→11 | 193 | 971 | 4:00 |
| 11→12 | 220 | 1,191 | 4:50 |
| 12→13 | 248 | 1,439 | 5:30 |
| 13→14 | 277 | 1,716 | 6:15 |
| 14→15 | 308 | 2,024 | 7:00 |
| 15→16 | 340 | 2,364 | 8:00 |
| 16→17 | 374 | 2,738 | 9:30 |

Note: times are approximate. Actual timing depends on kill efficiency and
XP scaling (mobs drop more XP at later minutes).

### XP Gain Processing

```
onDNACollected(xpValue):
    effectiveXP = floor(xpValue * mixtapeMasteryMult)
    currentXP += effectiveXP

    while currentXP >= xpToNextLevel:
        currentXP -= xpToNextLevel
        currentLevel += 1
        xpToNextLevel = calculateXPNeeded(currentLevel)
        emit('onLevelUp', { level: currentLevel })
        // Choice Matrix will listen and trigger
```

The `while` loop handles the edge case where a single large XP source (boss kill,
large DNA gem) pushes through multiple levels at once. Each level-up triggers its
own Choice Matrix selection sequentially.

### XP Bar Visual

The HUD displays:
- Current level number
- XP progress bar (fills left to right)
- XP text: `currentXP / xpToNextLevel`

Bar fill is **smoothed** — when XP is gained, the bar lerps toward the new fill
ratio over ~200ms rather than snapping. This creates a satisfying "fill" feel even
on small XP gains.

```
displayFill = lerp(displayFill, actualFill, 0.15)  // per frame
```

### Level-Up Event

When `onLevelUp` fires:

1. **XP bar flash** — bar briefly glows white/gold
2. **Level number increment** — number pulses (scale up briefly)
3. **Level-up sound** — chime/fanfare
4. **Choice Matrix triggered** — game pauses, overlay appears
5. After Choice Matrix selection: game resumes, XP bar shows progress toward
   next level

### Choice Matrix Selections per Run

Target: 13-16 selections in a successful 15-minute run.

- Without Mixtape Mastery: ~14 selections (level 15-16)
- With Mixtape Mastery T4 (1.5x XP): ~17-18 selections (level 18-19)

This gives the player enough selections to:
- Fill 4 weapon slots (4 selections for new weapons)
- Upgrade primary weapon to T3-T4 (2-3 selections)
- Acquire 2-3 abilities (2-3 selections)
- Upgrade 1-2 abilities (1-2 selections)
- Potentially trigger 1 evolution (requires specific choices)
- 3-5 selections remain for build diversification

### States and Transitions

| State | Description |
|-------|-------------|
| **ACCUMULATING** | Normal gameplay. XP gains add to bar. |
| **LEVELING_UP** | Level-up triggered. Waiting for Choice Matrix to complete. |

Multiple level-ups in rapid succession: each is queued. The Choice Matrix opens
once per level-up. If 3 level-ups trigger at once, the player makes 3 consecutive
Choice Matrix selections before gameplay resumes.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Loot & Pickup** | Inbound | DNA collection events with XP value |
| **Ability System** | Inbound | Mixtape Mastery XP multiplier |
| **Choice Matrix** | Outbound | onLevelUp event triggers Choice Matrix |
| **HUD** | Outbound | currentXP, xpToNextLevel, currentLevel for display |
| **Scene Manager** | Indirect | Level-up triggers pause (via Choice Matrix) |
| **Config Loader** | Inbound | XP curve parameters from config |
| **Game Loop** | Inbound | Updates in POST_COLLISION phase |

## Formulas

### XP Threshold

```
xpNeeded(L) = 20 + (L - 1) * 12 + floor((L - 1)^1.6 * 3)
```

| Variable | Value |
|----------|-------|
| Base XP | 20 (first level-up) |
| Linear growth | +12 per level |
| Polynomial growth | (L-1)^1.6 * 3 (accelerating curve) |
| Exponent | 1.6 |

### Effective XP Gain

```
effectiveXP = floor(baseXP * mixtapeMasteryMult)
```

Where `mixtapeMasteryMult` defaults to 1.0 (no ability) or 1.10-1.50 (T1-T4).

### XP Bar Fill Ratio

```
fillRatio = currentXP / xpToNextLevel  // 0.0 to 1.0
```

## Edge Cases

**Multi-level-up from single pickup:** Large DNA gem (boss: 800 XP) may push
through multiple levels at once. Each level-up is processed sequentially. The
Choice Matrix opens once per level, in order. No level-ups are skipped.

**Level-up during pause:** Not possible. XP is only gained during RUNNING state
(DNA collection requires movement through pickups). If somehow triggered, the
level-up is deferred to resume.

**XP overflow at very high levels:** The polynomial curve ensures XP requirements
grow without bound. At level 20: xpNeeded = 20 + 228 + 534 = 782 XP. At level
30: 20 + 348 + 1,331 = 1,699 XP. Reachable only with Mixtape Mastery T4 in
extremely efficient runs.

**Mixtape Mastery acquired mid-run:** The multiplier applies to all XP gained
AFTER acquisition. Previous XP is not retroactively multiplied. The current
progress bar is unaffected.

**Level-up at exact same frame as boss death:** Level-up triggers Choice Matrix
(game pauses). After selection, boss death sequence plays. Both events resolve
in correct order.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Loot & Pickup | DNA collection events with XP values |
| Ability System | Mixtape Mastery multiplier |
| Config Loader | XP curve parameters |

### Downstream

| System | What it needs |
|--------|-------------|
| Choice Matrix | onLevelUp event trigger |
| HUD | Level, XP bar progress |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| Base XP (level 1→2) | 20 | 10-30 | First level-up timing. Lower = faster. |
| Linear growth per level | 12 | 8-20 | How much each level's requirement increases linearly. |
| Polynomial exponent | 1.6 | 1.3-2.0 | Curve steepness. Higher = harder late levels. |
| Polynomial multiplier | 3 | 1-5 | Polynomial impact magnitude. |
| XP bar lerp speed | 0.15 | 0.05-0.30 | Visual fill smoothness. |

## Acceptance Criteria

- [ ] First level-up (1→2) requires exactly 20 XP
- [ ] Level 10 requires exactly 193 XP (verify formula)
- [ ] XP overflow rolls correctly into next level
- [ ] Multi-level-up triggers sequential Choice Matrix selections
- [ ] XP bar fills smoothly (lerped, not snapping)
- [ ] Level-up sound and visual feedback play on each level
- [ ] Mixtape Mastery correctly multiplies XP gains
- [ ] Player reaches approximately level 14-15 by minute 15 (no XP abilities)
- [ ] Player reaches approximately level 17-18 with Mixtape Mastery T4
- [ ] No XP gain during pause
- [ ] XP curve parameters loaded from config (not hardcoded)
