# HUD

> **Status**: In Design
> **Priority**: MVP | **Layer**: UI
> **Last Updated**: 2026-03-23
> **File**: `src/ui/hud.ts`

## Overview

The HUD (Heads-Up Display) is the always-visible gameplay interface that shows
the player everything they need: health, XP progress, equipped weapons and
abilities, the run timer, cash earned, and the announcer host portrait. It must
be readable at a glance during chaotic combat while staying unobtrusive enough
not to block the action. The HUD renders in a non-isometric screen-space layer
above all gameplay content.

## Player Fantasy

Information at a glance. The player should never have to stop and think "how much
HP do I have?" The HP bar, timer, and cash counter are always peripherally visible.
Weapon and ability icons tell the build story. The announcer host adds personality.
The HUD should feel like a clean, thematic cockpit for the chaos below.

## Detailed Design

### Core Rules

1. The HUD renders in screen space (fixed to viewport), NOT in world space.
2. All HUD elements update in the **UI_UPDATE** phase of the game loop.
3. The HUD is visible during GAMEPLAY state. Hidden during menus, loading.
4. During PAUSED state, the HUD remains visible but dims slightly (matches
   the gameplay dim overlay).
5. HUD scale is adjustable (75%-150%) via accessibility settings.

### Layout

```
┌─────────────────────────────────────────────────────────────┐
│ [♥ HP BAR────────]  [★ XP BAR────────] [LVL 12]            │
│                                                    [MINIMAP]│
│ [W1][W2][W3][W4]                                   [  ○  ] │
│ [A1][A2][A3][A4]                                   [     ] │
│                                                    [     ] │
│                                                             │
│                                                             │
│                                                             │
│                                                             │
│                                                             │
│                                                             │
│ [HOST]  "speech bubble text..."                             │
│ [PORT]                                   [$1,247]  [12:34] │
└─────────────────────────────────────────────────────────────┘
```

### HUD Elements

#### HP Bar (Top-Left)

- **Position:** Top-left corner, full width ~30% of screen
- **Visual:** Red bar that depletes left-to-right. Background dark red.
- **Text:** `currentHP / maxHP` displayed inside or below the bar
- **Behavior:**
  - Smooth fill lerp (200ms) when HP changes
  - Bar flashes red when below 30% (pulse at 2Hz)
  - Bar flashes bright red at below 10% (pulse at 4Hz)
  - Heal events flash the bar green briefly
  - Damage events flash the bar white briefly

#### XP Bar (Top-Left, below HP)

- **Position:** Below HP bar, same width
- **Visual:** Blue/cyan bar that fills left-to-right. Background dark blue.
- **Text:** `currentXP / xpToNextLevel`
- **Behavior:**
  - Smooth fill lerp (200ms) on XP gain
  - Flash gold on level-up (brief pulse)
  - Shows current level number in a badge: `LVL [N]`

#### Weapon Slots (Left Side)

- **Position:** Left side, below XP bar. Vertical stack of 4 slots.
- **Visual:** Square icon per weapon. Empty slots shown as dark outlined squares.
  - Icon shows the weapon sprite/symbol
  - Tier shown as small pips below the icon (1-4 dots, or T1-T4 label)
  - Evolved weapons have a gold border and glow
  - Active cooldown shown as a clockwise sweep overlay (dark → revealed as cooldown completes)
- **Behavior:**
  - New weapon acquisition: slot animates in (scale pop + glow)
  - Tier upgrade: icon pulses, pips update
  - Evolution: icon transforms with flash

#### Ability Slots (Left Side, below Weapons)

- **Position:** Below weapon slots. Vertical stack of 4 slots.
- **Visual:** Circular icon per ability. Empty slots shown as dark outlined circles.
  - Icon shows ability symbol
  - Tier shown as small pips or ring segments
  - On-kill abilities pulse when triggered
  - Timed abilities (TikTok Dance) show cooldown sweep
- **Behavior:**
  - Same acquisition/upgrade animations as weapons

#### Timer (Bottom-Right)

- **Position:** Bottom-right corner
- **Visual:** Large, clear `MM:SS` display. White text on semi-transparent dark background.
- **Behavior:**
  - Counts UP from 00:00 to 15:00
  - At minute 5 and 10: timer briefly flashes orange (miniboss warning correlate)
  - At minute 14:00: timer turns red (final minute warning)
  - At minute 15:00: timer text changes to "BOSS" in red, pulsing

#### Cash Counter (Bottom-Right, above Timer)

- **Position:** Above timer, bottom-right
- **Visual:** Cash icon + number. `$[amount]`. Large, prominent.
  - The cash display should be satisfying — it's the Generational Wealth identity
- **Behavior:**
  - Number increments with a **counting animation** (rapidly ticks up to new value
    over ~300ms, not instant snap)
  - Cash gain events flash the number green
  - Large gains (miniboss, boss) trigger a bigger flash + brief scale pulse
  - The `$` symbol is always visible — reinforces the wealth theme

#### Announcer Host Portrait (Bottom-Left)

- **Position:** Bottom-left corner
- **Visual:** Small character portrait (64x64 or 96x96 px). Speech bubble extends
  to the right when active.
- **Behavior:** See `announcer-hosts.md` for full specification.
  - Portrait appears on level start, animates when speaking
  - Speech bubble uses typewriter text effect
  - Bubble fades after 3-4 seconds
  - Priority system prevents spam (8s cooldown)

#### Minimap (Top-Right)

- **Position:** Top-right corner. Square or circular frame.
- **Visual:** Simplified top-down view of nearby area.
  - Player: white dot (always centered in minimap)
  - Regular enemies: red dots (only visible within minimap range)
  - Miniboss: large red dot with pulse
  - Boss: large red dot with distinct icon
  - Pickups/power-ups: not shown (too noisy)
  - Collectible: gold blinking dot with directional arrow from player dot
  - Obstacles: dark grey blocks (simplified)
  - Map fog: unexplored areas darker
- **Size:** ~15% of screen width
- **Range:** ~20 world units radius from player

#### Damage Numbers (Floating, World-Space)

- **Position:** Spawn at enemy hit position, float upward, fade out
- **Visual:**
  - Normal damage: white text, small, floats up 1u over 600ms
  - Critical damage: yellow text, 1.5x size, bounces upward, emphasis
  - Ability damage: blue text
  - Healing: green text with `+` prefix
- **Behavior:**
  - Spawned from ParticlePool (damage number pool)
  - Multiple numbers can stack (offset slightly to avoid overlap)
  - Fade out over final 200ms of lifetime
  - Numbers are in WORLD space (move with camera), not screen space

### Pause Overlay Interaction

When the game pauses:
1. HUD dims to match gameplay (40% dark overlay applies to HUD too)
2. Pause menu appears ON TOP of dimmed HUD
3. Weapon cooldown sweeps freeze
4. Timer freezes
5. Announcer host speech bubble remains if active (pauses typewriter)

### Responsive Layout

HUD positions are defined as **percentage offsets from screen edges**, not fixed
pixel positions. This ensures correct placement at any resolution:

| Element | Anchor | Offset |
|---------|--------|--------|
| HP Bar | top-left | (2%, 2%) |
| XP Bar | top-left | (2%, 6%) |
| Weapon Slots | left | (2%, 12%) |
| Ability Slots | left | (2%, below weapons) |
| Timer | bottom-right | (2%, 2%) |
| Cash Counter | bottom-right | (2%, 8%) |
| Announcer | bottom-left | (2%, 2%) |
| Minimap | top-right | (2%, 2%) |
| Level badge | top-left | (32%, 2%) adjacent to XP bar end |

### HUD Scale (Accessibility)

All HUD elements scale uniformly via the `HUD_SCALE` setting:

```
elementSize = baseSize * HUD_SCALE
elementOffset = baseOffset * HUD_SCALE
```

| Setting | HUD_SCALE |
|---------|-----------|
| 75% | 0.75 |
| 100% (default) | 1.00 |
| 125% | 1.25 |
| 150% | 1.50 |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Hero System** | Inbound | currentHP, maxHP, weapon/ability slots |
| **XP & Level** | Inbound | currentXP, xpToNextLevel, currentLevel |
| **Loot & Pickup** | Inbound | Cash total updates |
| **Game Loop** | Inbound | elapsedTime for timer; runs in UI_UPDATE phase |
| **Wave Spawner** | Inbound | currentMinute for timer color changes |
| **Announcer Host** | Contains | Host portrait and speech system embedded in HUD |
| **Camera** | Inbound | World position for minimap centering |
| **Enemy AI** | Inbound | Enemy positions for minimap dots |
| **Collectible System** | Inbound | Collectible position for minimap arrow |
| **Damage System** | Inbound | Damage events for floating numbers |
| **Scene Manager** | Inbound | Pause/resume for dim and freeze; settings for HUD scale |
| **Weapon System** | Inbound | Cooldown timers for sweep overlay |

## Formulas

### HP Bar Fill

```
fillRatio = currentHP / maxHP
displayFill = lerp(displayFill, fillRatio, 0.15)  // smoothed
```

### Cash Counting Animation

```
displayCash = lerp(displayCash, actualCash, 0.10)
if abs(displayCash - actualCash) < 1: displayCash = actualCash
```

### Damage Number Float

```
numberY = spawnY - (elapsedTime / FLOAT_DURATION) * FLOAT_DISTANCE
numberAlpha = elapsedTime > FLOAT_DURATION - 0.2
    ? lerp(1.0, 0.0, (elapsedTime - (FLOAT_DURATION - 0.2)) / 0.2)
    : 1.0
```

| Variable | Value |
|----------|-------|
| `FLOAT_DURATION` | 0.6s |
| `FLOAT_DISTANCE` | 1.0 world units upward |

### Minimap Scale

```
minimapScale = MINIMAP_PIXEL_SIZE / (MINIMAP_WORLD_RANGE * 2)
dotScreenX = (entity.worldX - hero.worldX) * minimapScale + minimapCenterX
dotScreenY = (entity.worldY - hero.worldY) * minimapScale + minimapCenterY
```

## Edge Cases

**HP bar at 0:** Bar is fully empty (dark red). Hero is dead. HUD remains visible
during death freeze (1.5s).

**Cash counter overflow display:** At very high cash values (10,000+), switch to
abbreviated format: `$10.2K`, `$1.5M`. Not reachable in normal play but guarded.

**Resolution below 720p:** HUD elements may overlap at very low resolutions.
Minimum supported: 1280x720. At lower resolutions, reduce minimap size and
hide ability tier pips.

**Colorblind mode:** HP bar uses pattern overlay (diagonal stripes when low)
in addition to color change. XP bar uses distinct shape from HP bar. Enemy
minimap dots use shapes in addition to color (triangle for miniboss, star for boss).

**Damage number spam:** At high attack speed with multiple weapons hitting many
enemies, dozens of damage numbers spawn per second. Cap at `MAX_DAMAGE_NUMBERS`
(30 visible simultaneously). Oldest numbers are removed early when cap is reached.

**Minimap during boss fight:** Boss dot is prominent. Regular enemy dots are smaller.
Boss position is always visible on minimap even if outside normal range.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Hero System | HP, stats, weapon/ability slots |
| XP & Level | Level, XP progress |
| Loot & Pickup | Cash total |
| Game Loop | Elapsed time, dt |
| Wave Spawner | Current minute |
| Camera | World position for minimap |
| Enemy AI | Enemy positions for minimap |
| Damage System | Damage events for numbers |
| Scene Manager | Pause state, settings |
| Weapon System | Cooldown timers |
| Announcer Host system | Speech events |
| Collectible System | Collectible positions |

### Downstream

None. The HUD is a leaf system (display only, no output).

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `HP_LOW_THRESHOLD` | 30% | 20-40% | When HP bar starts pulsing |
| `HP_CRITICAL_THRESHOLD` | 10% | 5-20% | When HP bar pulses fast |
| `DAMAGE_NUMBER_FLOAT_TIME` | 0.6s | 0.3-1.0s | How long numbers float |
| `DAMAGE_NUMBER_FLOAT_DIST` | 1.0u | 0.5-2.0u | How far numbers travel |
| `MAX_DAMAGE_NUMBERS` | 30 | 15-50 | Cap on simultaneous numbers |
| `CASH_COUNT_SPEED` | 0.10 lerp | 0.05-0.20 | Cash counter animation speed |
| `MINIMAP_RANGE` | 20u | 10-40u | How much area minimap shows |
| `MINIMAP_SIZE` | 15% screen width | 10-25% | Minimap display size |
| `HUD_SCALE` | 1.0 | 0.75-1.50 | Global HUD scale (accessibility) |

## Acceptance Criteria

- [ ] HP bar displays correctly and updates smoothly on damage/heal
- [ ] HP bar pulses at 30% and faster at 10%
- [ ] XP bar fills on DNA collection, flashes on level-up
- [ ] Level badge shows current level number
- [ ] Weapon slots show equipped weapons with tier pips
- [ ] Weapon cooldown sweep overlay animates correctly
- [ ] Ability slots show equipped abilities with tier indicators
- [ ] Timer counts from 00:00 to 15:00, turns red at 14:00, shows "BOSS" at 15:00
- [ ] Cash counter uses counting animation (tick-up, not snap)
- [ ] Minimap shows player (white), enemies (red), boss (large red), collectible (gold + arrow)
- [ ] Damage numbers spawn at hit position and float upward
- [ ] Critical damage numbers are yellow and larger
- [ ] Announcer portrait displays with speech bubbles
- [ ] HUD dims during pause
- [ ] HUD scale setting (75%-150%) adjusts all elements proportionally
- [ ] Colorblind mode adds patterns/shapes to color-dependent elements
- [ ] All elements positioned by % offset (responsive across resolutions)
- [ ] Damage number cap at 30 prevents performance issues
