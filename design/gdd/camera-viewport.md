# Camera & Viewport

> **Status**: In Design
> **Priority**: MVP | **Layer**: Core
> **Last Updated**: 2026-03-23
> **File**: `src/core/camera.ts`

## Overview

The Camera & Viewport system controls what the player sees. It smoothly follows
the hero across large isometric maps, handles viewport culling (telling the renderer
which tiles and entities are visible), provides screen shake for impact feedback,
and manages the viewport bounds so the camera never shows empty space beyond the
map edge. On large maps designed to feel "almost endless," the camera is the
player's window into the world.

## Player Fantasy

The camera should feel like an invisible eye hovering above the action. Movement
is buttery smooth — no jerking, no snapping. When the hero changes direction, the
camera glides to follow with a slight elastic lag that feels natural. Screen shake
on big hits makes impacts feel visceral. The player never thinks about the camera;
they just see the world.

## Detailed Design

### Core Rules

1. The camera tracks the hero's world position with **smooth interpolation** (lerp).
   It never snaps to position.
2. The camera defines the **visible world rectangle**. Only entities and tiles
   within this rectangle (plus a margin) are rendered.
3. The camera operates in **world space**. It converts its world position to screen
   offset, which PixiJS uses to position the scene container.
4. Camera update runs in the **UI_UPDATE** phase of the game loop (after entity
   movement, so the hero's new position is final).

### Smooth Follow

```
camera.worldX += (hero.worldX - camera.worldX) * FOLLOW_SPEED * dt * 60
camera.worldY += (hero.worldY - camera.worldY) * FOLLOW_SPEED * dt * 60
```

The `* 60` normalizes the lerp factor against 60fps. At lower framerates, the
camera still converges at the same real-time rate.

| Parameter | Value | Effect |
|-----------|-------|--------|
| `FOLLOW_SPEED` | 0.08 | Smooth, slightly elastic feel. Camera trails hero by ~3 frames at full speed. |

At `FOLLOW_SPEED = 0.08`, the camera reaches 90% of the hero's position in
~0.5 seconds. This creates a subtle "drift" when the hero changes direction
quickly, which feels natural for an overhead view.

### Look-Ahead

When the hero moves, the camera shifts slightly in the movement direction so the
player can see more of what's ahead:

```
lookAheadX = hero.moveDirection.x * LOOK_AHEAD_DISTANCE
lookAheadY = hero.moveDirection.y * LOOK_AHEAD_DISTANCE
targetX = hero.worldX + lookAheadX
targetY = hero.worldY + lookAheadY
```

| Parameter | Value |
|-----------|-------|
| `LOOK_AHEAD_DISTANCE` | 2.5 world units |
| `LOOK_AHEAD_SPEED` | 0.04 (slower than follow — eases in/out) |

When the hero stops moving, look-ahead gently returns to zero over ~1 second.

### Viewport Bounds

The camera is **clamped** to the map bounds. It cannot scroll beyond the map edge.

```
camera.worldX = clamp(camera.worldX, minX + halfViewWidth, maxX - halfViewWidth)
camera.worldY = clamp(camera.worldY, minY + halfViewHeight, maxY - halfViewHeight)
```

Where `halfViewWidth` and `halfViewHeight` are half the viewport size in world units.

For maps designed to feel "endless" (Boomer, Gen X), the bounds are generous —
the map is much larger than the player will traverse, so they rarely hit the edge.
For Gen Z with the void, bounds stop at the void edge (no camera past the abyss).

### Viewport Culling Rectangle

Each frame, the camera provides a **visible world bounds** rectangle to the
Isometric Renderer:

```
visibleBounds = {
    x: camera.worldX - halfViewWidth - CULL_MARGIN,
    y: camera.worldY - halfViewHeight - CULL_MARGIN,
    width: viewWidth + CULL_MARGIN * 2,
    height: viewHeight + CULL_MARGIN * 2
}
```

| Parameter | Value |
|-----------|-------|
| `CULL_MARGIN` | 3 world units (buffer for smooth scroll + tall sprites) |

Entities outside `visibleBounds` are NOT rendered (their sprites are hidden/removed
from the scene graph). Tiles outside the bounds are not drawn. This is the primary
performance optimization for large maps.

### Screen Shake

Screen shake provides kinesthetic feedback for impacts: boss hits, evolution
triggers, miniboss arrival.

```
shakeOffsetX = random(-shakeIntensity, shakeIntensity)
shakeOffsetY = random(-shakeIntensity, shakeIntensity)
shakeIntensity *= SHAKE_DECAY  // exponential decay per frame
```

| Parameter | Value |
|-----------|-------|
| `SHAKE_DECAY` | 0.85 per frame (fast falloff) |
| Shake intensity presets: | |
| — Light (enemy hit) | 2px, 100ms |
| — Medium (miniboss spawn) | 5px, 200ms |
| — Heavy (boss slam, evolution) | 10px, 350ms |

**Settings integration:** Screen shake intensity is modified by the Display
settings (Off / Low / High):
- Off: shake is disabled entirely
- Low: shake intensity * 0.3
- High: shake intensity * 1.0 (default)

### Viewport Size

The viewport size in world units determines how much of the map the player sees.
This must be tuned for the genre — bullet heavens need enough visible space to
see incoming enemies and plan movement, but not so much that the world feels tiny.

```
viewWidthWorld = screenWidthPx / (TILE_WIDTH / 2)
viewHeightWorld = screenHeightPx / (TILE_HEIGHT / 2)
```

At 1920x1080 resolution with 64x32 tiles:
- viewWidthWorld = 1920 / 32 = 60 tiles wide
- viewHeightWorld = 1080 / 16 = 67.5 tiles tall

This is intentional — the player sees a large area, consistent with bullet heaven
conventions where spatial awareness is critical.

### States and Transitions

| State | Behavior |
|-------|----------|
| **FOLLOW** | Normal gameplay. Camera follows hero with smooth lerp + look-ahead. |
| **LOCKED** | Camera position fixed. Used during boss intro sequences, cutscenes. |
| **TRANSITIONING** | Camera panning from one point to another (smooth). Used when boss spawns to briefly show boss location then return to hero. |

| Transition | Trigger | Duration |
|------------|---------|----------|
| FOLLOW → LOCKED | Boss spawn (brief "look at boss" moment) | Instant |
| LOCKED → TRANSITIONING → FOLLOW | Return to hero after boss reveal | 1.5s pan |
| FOLLOW → FOLLOW | Normal gameplay | Continuous |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Hero System** | Inbound | Reads hero.worldX, hero.worldY, hero.moveDirection |
| **Game Loop** | Inbound | Updates in UI_UPDATE phase |
| **Isometric Renderer** | Outbound | Provides visibleBounds for culling; provides camera offset for scene positioning |
| **Input System** | Indirect | Hero movement → camera follows |
| **Wave Spawner** | Inbound | Boss spawn event triggers LOCKED → pan → FOLLOW |
| **Damage System** | Inbound | Hit events trigger screen shake |
| **Scene Manager** | Inbound | Settings changes (shake intensity) |

## Formulas

### Smooth Follow (frame-rate independent)

```
t = 1 - pow(1 - FOLLOW_SPEED, dt * 60)
camera.x += (target.x - camera.x) * t
camera.y += (target.y - camera.y) * t
```

This formulation makes the lerp frame-rate independent. At 30fps, the camera
converges at the same real-time rate as at 60fps.

### Screen Shake Decay

```
shakeIntensity(frame) = initialIntensity * pow(SHAKE_DECAY, framesElapsed)
```

At `SHAKE_DECAY = 0.85`:
- Frame 0: 100% intensity
- Frame 5: 44% intensity
- Frame 10: 20% intensity
- Frame 15: 9% intensity (barely visible)
- Frame 20: 4% (effectively done)

A "Heavy" shake (10px) is below 1px after ~14 frames (~230ms at 60fps).

### World-to-Screen Offset

```
sceneContainer.x = screenCenterX - isoProjectX(camera.worldX, camera.worldY) + shakeOffsetX
sceneContainer.y = screenCenterY - isoProjectY(camera.worldX, camera.worldY) + shakeOffsetY
```

## Edge Cases

**Hero at map corner:** Camera clamps to bounds. The hero may not be centered on
screen in corners — this is correct. The alternative (centering hero and showing
void beyond the map) is worse.

**Rapid direction change:** Look-ahead smoothly transitions. If the hero reverses
direction instantly, the look-ahead target flips but the camera eases there over
~1 second. No jarring snap.

**Screen shake during pause:** Shake does NOT apply during pause. Any active shake
decays to zero on resume (no "stored up" shake).

**Browser window resize:** Viewport recalculates immediately on resize event.
Camera bounds re-clamp. Visible area adjusts. No frame skip.

**Very large maps (200x200 tiles):** With CULL_MARGIN of 3 units, the renderer
only processes ~500 tiles per frame regardless of total map size. Camera
performance is O(1) relative to map size.

**Boss reveal pan:** When the boss spawns at the edge of the map, the camera
briefly locks and pans to show the boss's entry point, then pans back to the hero.
During this pan, the player can still move (the hero isn't frozen, just the camera
is temporarily not following). This creates dramatic tension.

**Multiple shake sources:** If two shake events trigger on the same frame, they
do NOT stack. The larger intensity wins. This prevents a "vibration overload"
during dense combat moments.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Game Loop | dt for smooth follow calculation |
| Isometric Renderer | Render layers that camera positions |

### Downstream

| System | What it needs |
|--------|-------------|
| Isometric Renderer | visibleBounds for culling, scene offset for positioning |
| HUD / Minimap | Camera world position for minimap viewport indicator |
| Wave Spawner | Camera bounds for "spawn at viewport edge" logic |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `FOLLOW_SPEED` | 0.08 | 0.03-0.20 | Lower = more elastic drift. Higher = tighter follow. 1.0 = instant snap. |
| `LOOK_AHEAD_DISTANCE` | 2.5u | 0-5u | How far ahead the camera shifts. 0 = no look-ahead. |
| `LOOK_AHEAD_SPEED` | 0.04 | 0.02-0.10 | How fast look-ahead engages/disengages. |
| `CULL_MARGIN` | 3u | 1-5u | Larger = fewer pop-in artifacts, more rendered tiles. |
| `SHAKE_DECAY` | 0.85 | 0.75-0.95 | Lower = faster shake decay. Higher = longer shake. |
| `BOSS_REVEAL_PAN_DURATION` | 1.5s | 0.5-3.0s | How long boss reveal takes. |

## Acceptance Criteria

- [ ] Camera smoothly follows hero with no jerking or snapping
- [ ] Look-ahead shifts view in movement direction (verified by walking in each cardinal direction)
- [ ] Camera stops at map bounds (no void/empty space shown at edges)
- [ ] Viewport culling: tiles beyond visible bounds are not rendered (verify with draw call count)
- [ ] Screen shake triggers on boss slam, miniboss spawn, evolution
- [ ] Screen shake respects settings (Off/Low/High)
- [ ] Screen shake does NOT apply during pause
- [ ] Multiple simultaneous shakes use max intensity, not additive
- [ ] Boss reveal: camera pans to boss, pauses, pans back to hero
- [ ] Browser resize recalculates viewport immediately
- [ ] Camera follow is frame-rate independent (test at 30fps and 60fps — same convergence time)
- [ ] Performance: camera update < 0.1ms per frame
