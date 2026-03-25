# Game Loop & Ticker

> **Status**: In Design
> **Priority**: MVP | **Layer**: Foundation
> **Last Updated**: 2026-03-23
> **File**: `src/core/game-loop.ts`

## Overview

The Game Loop & Ticker is the heartbeat of Generational Wealth. It wraps PixiJS 8's
`Ticker` to drive all per-frame updates: movement, weapon firing, collision checks,
spawning, and rendering. It provides delta time to all systems, enforces the 16.6ms
frame budget, supports pause/resume (for Choice Matrix, menus), and exposes a
prioritized update pipeline so systems execute in the correct order every frame.

## Player Fantasy

Invisible infrastructure. The player never interacts with this system directly.
Success means the game feels smooth at 60fps with 2,000+ sprites on screen,
pausing feels instant and clean, and no system ever "skips" or "stutters" because
of update order issues.

## Detailed Design

### Core Rules

1. The game loop wraps `Application.ticker` from PixiJS 8.
2. The ticker runs at the display's refresh rate (typically 60fps). Frame delta is
   provided by PixiJS as `ticker.deltaMS` (milliseconds) and `ticker.deltaTime`
   (frame-based, 1.0 = 60fps).
3. All systems receive `deltaTime` in **seconds** (not milliseconds, not frames).
   Conversion: `dt = ticker.deltaMS / 1000`.
4. Delta time is **clamped** to a maximum of 100ms (0.1s). If a frame takes longer
   (tab was backgrounded, heavy GC), the game slows down rather than teleporting
   entities. This prevents "death on resume" where enemies pile up during a lag spike.
5. The game loop maintains an **update pipeline** — an ordered list of update phases.
   Systems register into a phase; all systems in one phase complete before the next
   phase begins.

### Update Pipeline (Phase Order)

Every frame executes these phases in order:

| Phase | Priority | Systems | Purpose |
|-------|----------|---------|---------|
| **INPUT** | 0 | Input System | Read and buffer player input |
| **PRE_UPDATE** | 100 | Wave Spawner, Config hot-reload (dev only) | Spawn new entities, prepare frame |
| **UPDATE** | 200 | Hero, Enemy AI, Weapon, Ability, Projectile movement | Core gameplay logic |
| **LATE_UPDATE** | 300 | Loot & Pickup (magnet pull), Breakable damage check | Systems that react to UPDATE results |
| **COLLISION** | 400 | Spatial Hash queries, damage application | Broadphase + narrowphase, apply hits |
| **POST_COLLISION** | 500 | XP & Level (check level-up), Evolution check, Death processing | React to collision results |
| **UI_UPDATE** | 600 | HUD, Minimap, Announcer Host, Loot Drop VFX | Update visual feedback |
| **RENDER** | 700 | PixiJS handles this automatically via scene graph | Draw everything |

Systems register with a phase and a callback:
```
gameLoop.register(UpdatePhase.UPDATE, weaponSystem.update);
gameLoop.register(UpdatePhase.COLLISION, spatialHash.resolve);
```

Multiple systems in the same phase execute in registration order (first registered,
first called). This is deterministic.

### States and Transitions

The game loop has 3 states:

| State | Ticker | Updates | When |
|-------|--------|---------|------|
| **RUNNING** | Active | All phases execute | Normal gameplay |
| **PAUSED** | Active (reduced) | Only UI_UPDATE phase executes | Choice Matrix open, pause menu, announcer |
| **STOPPED** | Inactive | Nothing executes | Main menu, loading, between scenes |

Transitions:

| From | To | Trigger | Effect |
|------|-----|---------|--------|
| STOPPED → RUNNING | Scene enters gameplay | Full pipeline starts |
| RUNNING → PAUSED | Choice Matrix triggered, pause button | Gameplay freezes; UI still updates |
| PAUSED → RUNNING | Choice made, unpause | Gameplay resumes from exact state |
| RUNNING → STOPPED | Player death, boss defeated, quit | Pipeline stops; scene transition begins |
| PAUSED → STOPPED | Quit from pause menu | Pipeline stops |

**On pause:** All phases except UI_UPDATE are skipped. `deltaTime` passed to
UI_UPDATE continues to be real time (for animations in the Choice Matrix UI).
Entities freeze in place. No new spawns, no damage, no movement.

**On resume:** First frame after resume uses a clamped `deltaTime` (max 0.016s)
to prevent a "catch-up" spike.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **All gameplay systems** | Outbound | Provides `dt: number` (seconds) via update callback |
| **Scene Manager** | Inbound | Scene Manager calls `start()`, `stop()`, `pause()`, `resume()` |
| **Choice Matrix** | Inbound | Calls `pause()` when opened, `resume()` when closed |
| **Wave Spawner** | Outbound | Reads `elapsedTime: number` (total seconds since run start, paused time excluded) |
| **HUD** | Outbound | Reads `elapsedTime` for the timer display |
| **PixiJS Application** | Wraps | Owns `app.ticker`. No other system should access `app.ticker` directly. |

### Elapsed Time Tracking

The game loop tracks `elapsedTime` — total seconds since the run started, **excluding
paused time**. This is the authoritative game clock that Wave Spawner and the HUD
timer read from.

```
elapsedTime += dt  // only when state === RUNNING
```

The current minute is derived as: `currentMinute = Math.floor(elapsedTime / 60) + 1`

This is the value Wave Spawner uses to determine spawn rates, mob scaling, and
miniboss/boss triggers (minute 5, 10, 15).

## Formulas

### Delta Time

```
dt = min(ticker.deltaMS / 1000, MAX_DELTA)
```

| Variable | Definition | Value |
|----------|-----------|-------|
| `ticker.deltaMS` | PixiJS raw frame time in ms | Varies (16.6 at 60fps) |
| `MAX_DELTA` | Clamp ceiling to prevent teleportation | 0.1 (100ms) |
| `dt` | Final delta in seconds passed to all systems | 0.0 - 0.1 |

### Elapsed Time

```
if (state === RUNNING) {
    elapsedTime += dt
}
currentMinute = floor(elapsedTime / 60) + 1
```

| Variable | Definition | Range |
|----------|-----------|-------|
| `elapsedTime` | Total gameplay seconds (paused time excluded) | 0.0 - 900.0 (15 min) |
| `currentMinute` | Current game minute for wave/scaling lookups | 1 - 15 |

### Frame Budget

```
frameBudget = 16.6ms
systemBudget = frameBudget - renderTime
```

Target: all system updates complete within ~8ms, leaving ~8ms for PixiJS rendering.
If `performance.now()` delta exceeds 16.6ms consistently, the performance profiler
(dev tool) flags which phase is over budget.

## Edge Cases

**Tab backgrounded (browser):** When the browser tab loses focus, `requestAnimationFrame`
stops or throttles. On return, PixiJS may report a large `deltaMS` (e.g., 5000ms).
The MAX_DELTA clamp (100ms) prevents this from causing a 5-second update spike.
The game simply runs one slow frame and resumes normally. `elapsedTime` does NOT
jump — the run timer pauses effectively when the tab is hidden.

**Mobile browser throttling:** Some mobile browsers throttle to 30fps when battery
is low. All systems using `dt` scale correctly. The game plays at half speed
visually but remains mechanically accurate.

**Zero delta:** If PixiJS reports `deltaMS = 0` (same-frame callback), skip the
update entirely. Return without calling any phase.

**Pause during boss attack telegraph:** If pause is triggered during a boss's 0.6s
telegraph windup, the telegraph freezes. On resume, the telegraph resumes from where
it was (the boss attack timer tracks elapsed, not wall clock).

**Multiple pause/resume in same frame:** Only the final state matters. If `pause()`
and `resume()` are both called before the next tick, the loop stays in whatever
state was set last.

**Performance degradation:** If 10 consecutive frames exceed 33ms (below 30fps),
the game loop emits an `onPerformanceDegraded` event. Systems can respond by
reducing particle counts, disabling non-essential VFX, etc. This is the adaptive
quality hook.

## Dependencies

### Upstream (this system depends on)

None. This is the foundation.

### Downstream (these systems depend on this)

| System | What it needs | Interface |
|--------|-------------|-----------|
| Isometric Renderer | Frame tick to render | Registers in RENDER phase (auto via PixiJS) |
| Camera & Viewport | dt for smooth follow | Registers in UI_UPDATE phase |
| Spatial Hash | Frame tick to resolve collisions | Registers in COLLISION phase |
| Wave Spawner | dt, elapsedTime, currentMinute | Registers in PRE_UPDATE phase |
| Hero System | dt for movement | Registers in UPDATE phase |
| Enemy AI | dt for movement/attack timers | Registers in UPDATE phase |
| Weapon System | dt for cooldowns and firing | Registers in UPDATE phase |
| Ability System | dt for timed effects | Registers in UPDATE phase |
| HUD | elapsedTime for timer display | Registers in UI_UPDATE phase |
| Audio Manager | Pause/resume events for music | Listens to state change events |
| All other gameplay systems | dt | Register in appropriate phase |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `MAX_DELTA` | 0.1s | 0.05 - 0.2s | Lower = smoother recovery from lag, more slowdown. Higher = faster catch-up, risk of teleportation. |
| `PERF_DEGRADE_THRESHOLD` | 33ms | 25 - 50ms | Frame time above which triggers performance warning. |
| `PERF_DEGRADE_FRAMES` | 10 | 5 - 30 | Consecutive bad frames before `onPerformanceDegraded` fires. |
| `RESUME_DELTA_CLAMP` | 0.016s | 0.008 - 0.033s | Max dt on first frame after resume. Prevents catch-up spike. |

## Acceptance Criteria

- [ ] Game runs at 60fps with empty scene (baseline)
- [ ] `dt` is always in seconds and never exceeds MAX_DELTA
- [ ] `elapsedTime` stops incrementing when paused
- [ ] `elapsedTime` resumes from exact value when unpaused (no time skip)
- [ ] `currentMinute` transitions from 1→2 at exactly 60s of gameplay
- [ ] All update phases execute in the defined order every frame
- [ ] Pause freezes all gameplay phases; UI_UPDATE continues
- [ ] Resume does not cause a frame spike (first-frame dt is clamped)
- [ ] Tab backgrounding does not cause entity teleportation
- [ ] `onPerformanceDegraded` fires after sustained frame drops
- [ ] No system accesses `app.ticker` directly — all go through game loop
- [ ] Zero-delta frames are skipped entirely
- [ ] Performance: all system updates complete within 8ms budget (measured)
