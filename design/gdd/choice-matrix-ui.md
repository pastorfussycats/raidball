# Choice Matrix UI

> **Status**: In Design
> **Priority**: MVP | **Layer**: UI
> **Last Updated**: 2026-03-23
> **File**: `src/ui/choice-matrix-ui.ts`

## Overview

The Choice Matrix UI is the full-screen overlay that appears on every level-up,
presenting 3 upgrade options as cards. The player selects one to shape their build.
This is the most frequently seen UI in the game (13-18 times per run) and must be
fast to read, satisfying to interact with, and quick to dismiss. The UI pauses
gameplay and provides a brief moment of strategic calm amidst the chaos.

## Player Fantasy

A dramatic pause in the action. Three cards slam onto the screen. Each one is a
possible future for your build. You read them, weigh the options, pick one — and
slam back into the fight with a new power. The whole interaction should take 3-10
seconds of real time. It should never feel tedious or slow.

## Detailed Design

### Core Rules

1. The overlay appears when the Choice Matrix system generates 3 options.
2. Gameplay is fully paused behind the overlay (40% dim).
3. The player selects one card via click/tap or keyboard/gamepad navigation.
4. Selection applies the upgrade and dismisses the overlay.
5. If multiple level-ups are queued, the overlay re-appears immediately for each.

### Card Layout

Three cards arranged horizontally, centered on screen:

```
┌─────────────────────────────────────────────────┐
│                   LEVEL UP!                      │
│                                                  │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐     │
│   │  [ICON]  │  │  [ICON]  │  │  [ICON]  │     │
│   │          │  │          │  │          │     │
│   │  NAME    │  │  NAME    │  │  NAME    │     │
│   │  TYPE    │  │  TYPE    │  │  TYPE    │     │
│   │          │  │          │  │          │     │
│   │ STATS    │  │ STATS    │  │ STATS    │     │
│   │ PREVIEW  │  │ PREVIEW  │  │ PREVIEW  │     │
│   │          │  │          │  │          │     │
│   │ [GEN]    │  │ [GEN]    │  │ [GEN]    │     │
│   └──────────┘  └──────────┘  └──────────┘     │
│                                                  │
│              [1]        [2]        [3]           │
└─────────────────────────────────────────────────┘
```

### Card Content

Each card displays:

| Field | Content | Visual |
|-------|---------|--------|
| **Icon** | Weapon/ability sprite | Large, centered at top of card |
| **Name** | Item name (e.g., "Vinyl Hum") | Bold text below icon |
| **Type tag** | "NEW WEAPON" / "UPGRADE T2→T3" / "NEW ABILITY" / "EVOLUTION" | Colored tag |
| **Description** | 1-2 sentence effect description | Body text |
| **Stats preview** | Key stat change ("+15% damage" or "Radius +30%") | Highlighted stat text |
| **Generation badge** | Boomer / Gen X / Millennial / Gen Z | Small icon in corner |
| **Tier pips** | Current tier shown + what this upgrade adds | Dot indicators |

### Card Types and Borders

| Option Type | Border Color | Tag Text | Tag Color |
|-------------|-------------|----------|-----------|
| New Weapon | Blue | "NEW WEAPON" | Blue |
| Weapon Upgrade | Cyan | "UPGRADE T[N]→T[N+1]" | Cyan |
| New Ability | Green | "NEW ABILITY" | Green |
| Ability Upgrade | Lime | "UPGRADE T[N]→T[N+1]" | Lime |
| Evolution | Gold (animated glow) | "★ EVOLUTION ★" | Gold |

Evolution cards are visually distinct: gold animated border, particle effect,
larger presence. The player should immediately recognize an evolution offer.

### Interaction

#### Keyboard / Gamepad

- Left/Right arrow or A/D: move selection highlight between cards
- Enter / Space / A button: confirm selection
- Default selection: middle card (card 2) is highlighted by default
- Number keys 1/2/3: direct select card by position

#### Touch / Mouse

- Tap/click any card to select it
- No hover state needed (mobile-first, no hover on touch)
- Cards have generous touch targets (entire card area)

### Animation Sequence

**Appear (300ms total):**
1. Screen dims to 40% black (200ms fade)
2. "LEVEL UP!" text drops from above (bounce ease, 200ms)
3. Three cards slide up from below, staggered (left first, then center, then right,
   50ms apart, each 200ms slide+bounce)

**Select (250ms total):**
1. Selected card pulses (scale 1.0 → 1.1 → 1.0, 150ms)
2. Unselected cards fade and slide downward (150ms)
3. Selected card moves to center and flashes (100ms)
4. All cards dismiss (slide down, 150ms)
5. Dim overlay fades out (150ms)

**Evolution select (1.5s total — special):**
1. Selected evolution card expands to fill center screen
2. Weapon and ability icons merge animation (500ms)
3. Flash of light + screen shake (200ms)
4. Evolved weapon name and icon appear (500ms)
5. Card dismisses (300ms)
6. Announcer reacts

### Evolution Card Special Content

Evolution cards show additional info:

```
┌──────────────────────┐
│    ★ EVOLUTION ★     │
│                      │
│  [WEAPON] + [ABILITY]│
│      ↓               │
│  [EVOLVED WEAPON]    │
│                      │
│  "Endless Groove"    │
│                      │
│  Aura becomes vortex │
│  pulling enemies in  │
│  while damaging them │
│                      │
│  [BOOMER + GEN Z]    │
└──────────────────────┘
```

Shows both source items merging into the evolution result.

### Queued Level-Ups

If 2+ level-ups trigger at once:
1. First Choice Matrix appears normally
2. After selection, a brief flash (200ms) indicates another level-up
3. Second Choice Matrix appears immediately
4. Repeat until queue is empty
5. Gameplay resumes after last selection

Between queued selections, a small counter appears: `2/3 remaining` to show
the player how many more selections they have.

### States and Transitions

| State | Description |
|-------|-------------|
| **HIDDEN** | No overlay. Normal gameplay. |
| **APPEARING** | Animation playing. Cards sliding in. No interaction. |
| **SELECTING** | Cards visible. Waiting for player input. |
| **SELECTED** | Selection made. Apply animation playing. |
| **EVOLUTION_ANIM** | Special evolution cinematic playing. |
| **DISMISSING** | Cards sliding out. Preparing to resume. |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Choice Matrix (logic)** | Inbound | Receives 3 generated options to display |
| **Scene Manager** | Outbound | Requests pause on appear, resume on dismiss |
| **Input System** | Inbound | Reads UI context input (confirm, navigate) |
| **Hero System** | Indirect | Selection triggers weapon/ability changes |
| **Announcer Host** | Outbound | Evolution selection triggers announcement |
| **Audio Manager** | Outbound | Card appear SFX, selection SFX, evolution fanfare |

## Formulas

### Card Stagger Timing

```
card[0].delay = 0ms
card[1].delay = 50ms
card[2].delay = 100ms
card[i].slideDuration = 200ms
card[i].easing = bounceOut
```

### Total Interaction Time

```
bestCase = 300ms (appear) + 0ms (instant pick) + 250ms (dismiss) = 550ms
typicalCase = 300ms + 3000ms (reading) + 250ms = 3550ms
evolutionCase = 300ms + 3000ms + 1500ms (evolution anim) = 4800ms
```

### Card Positioning

```
cardWidth = screenWidth * 0.22
cardHeight = cardWidth * 1.5
cardGap = screenWidth * 0.03
totalWidth = cardWidth * 3 + cardGap * 2
startX = (screenWidth - totalWidth) / 2
card[i].x = startX + i * (cardWidth + cardGap)
card[i].y = screenHeight * 0.2
```

## Edge Cases

**Rapid level-up during card animation:** If a level-up triggers during the
appear animation (shouldn't happen since game is paused), it's queued. Processed
after current selection.

**Player selects during appear animation:** Input is blocked during APPEARING
state. Selection only accepted in SELECTING state.

**Screen resize during overlay:** Card positions recalculate on resize event.
Cards reposition smoothly (not jarring).

**Only 1 or 2 options available:** Cards center appropriately. 2 cards: side by
side, centered. 1 card: single card, centered. Rare edge case (very early game
with minimal pool).

**Controller disconnected during selection:** Falls back to keyboard. If no input
method available, overlay waits indefinitely (game is paused, no rush).

**Touch on the dim background (not a card):** No effect. Only card touches register.

**Evolution card with very long description:** Text truncates with ellipsis after
3 lines. Full description shown in a tooltip on hover (desktop) or press-and-hold
(mobile). For MVP: just truncate.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Choice Matrix (logic) | 3 option objects with type, name, description, stats |
| Input System | UI navigation and selection |
| Scene Manager | Pause/resume lifecycle |

### Downstream

| System | What it needs |
|--------|-------------|
| Choice Matrix (logic) | Selected option index |
| Audio Manager | SFX triggers |
| Announcer Host | Evolution trigger |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `APPEAR_DURATION` | 300ms | 150-500ms | How fast cards appear |
| `SELECT_DURATION` | 250ms | 150-400ms | How fast selection animates |
| `EVOLUTION_ANIM_DURATION` | 1500ms | 800-2500ms | Evolution cinematic length |
| `CARD_STAGGER` | 50ms | 0-100ms | Delay between card appearances |
| `DIM_OPACITY` | 0.4 | 0.2-0.6 | Background darkness |
| Card width | 22% screen | 18-28% | Card size relative to screen |

## Acceptance Criteria

- [ ] 3 cards appear with staggered bounce animation
- [ ] Each card displays: icon, name, type tag, description, stats, generation badge
- [ ] Evolution cards have gold animated border and distinct visual
- [ ] Keyboard selection: left/right navigates, enter confirms
- [ ] Touch selection: tap card to select
- [ ] Number keys 1/2/3 provide direct selection
- [ ] Selected card pulses and unselected cards dismiss
- [ ] Evolution selection triggers special 1.5s animation
- [ ] Queued level-ups chain correctly (each gets its own selection)
- [ ] Queue counter shows "2/3 remaining" for multi-level-ups
- [ ] Input blocked during appear/dismiss animations
- [ ] Background dims to 40% during overlay
- [ ] Cards reposition correctly on screen resize
- [ ] Total interaction time: ~3-5 seconds for typical selection
- [ ] Appear → select → dismiss feels snappy and satisfying
