# Input System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Foundation
> **Last Updated**: 2026-03-23
> **File**: `src/core/input-system.ts`

## Overview

The Input System captures and normalizes player input from keyboard, touch, and
gamepad into a unified movement vector and action commands. It buffers input so
gameplay systems read a clean, frame-consistent snapshot rather than raw events.
All hero movement, menu navigation, and pause triggering flow through this system.

## Player Fantasy

Invisible infrastructure. The player should feel responsive, precise control over
their hero's movement. Touch players and keyboard players should have equivalent
control fidelity. Input should never feel laggy, eaten, or inconsistent.

## Detailed Design

### Core Rules

1. The Input System reads raw browser events (keydown/keyup, touchstart/touchmove/
   touchend, gamepadconnected) and produces a normalized **input state** snapshot
   each frame.
2. The input state is read-only to all other systems. No system modifies it.
3. Input is processed in the INPUT phase of the game loop (Phase 0, first every frame).
4. The system supports 3 input methods simultaneously. If multiple are active,
   the most recently used one takes priority.

### Input State Structure

```typescript
interface IInputState {
    // Movement
    moveDirection: { x: number; y: number };  // normalized -1 to 1
    isMoving: boolean;

    // Actions
    pausePressed: boolean;    // single-frame flag (true on press frame only)
    confirmPressed: boolean;  // for UI selection (Enter/Space/Tap)
    cancelPressed: boolean;   // for UI back (Escape)

    // Meta
    activeMethod: InputMethod; // KEYBOARD | TOUCH | GAMEPAD
}
```

### Keyboard Input

| Key(s) | Action | Notes |
|--------|--------|-------|
| W / ArrowUp | Move up-left (isometric) | Held = continuous |
| S / ArrowDown | Move down-right (isometric) | Held = continuous |
| A / ArrowLeft | Move left-down (isometric) | Held = continuous |
| D / ArrowRight | Move right-up (isometric) | Held = continuous |
| Escape | Pause toggle | Single press (not held) |
| Enter / Space | Confirm (UI) | Single press |
| Escape (in menu) | Cancel / Back | Single press |

**Diagonal movement:** When two directional keys are held simultaneously (e.g., W+D),
the movement vector is the normalized sum. Diagonal movement is NOT faster than
cardinal movement — the vector is always normalized to magnitude 1.0 (or 0.0 if
no keys held).

**Isometric mapping:** The input system outputs movement in **screen space** (up/down/
left/right). The Hero System converts screen-space direction to isometric world-space
movement. The input system does NOT know about isometric coordinates.

### Touch Input (Mobile / Tablet)

**Virtual joystick** — appears on first touch anywhere in the lower-left quadrant
of the screen.

1. Touch start: anchor point set at touch position. Joystick base appears.
2. Touch move: thumb position relative to anchor produces direction vector.
   Distance from anchor (clamped to max radius) produces magnitude (0-1).
3. Touch end: joystick disappears. Movement stops.

| Touch Zone | Action |
|------------|--------|
| Lower-left quadrant | Virtual joystick (movement) |
| Tap anywhere else | Confirm (UI only — no gameplay tap actions) |
| Pause button (HUD) | Pause toggle (dedicated touch target in HUD) |

**Dead zone:** 15% of joystick radius. Touch within dead zone = no movement.
Prevents drift from imprecise finger placement.

### Gamepad Input

Standard Gamepad API mapping:

| Input | Action |
|-------|--------|
| Left stick | Movement (analog, normalized) |
| Start / Options | Pause |
| A / Cross | Confirm |
| B / Circle | Cancel |

Dead zone: 20% on analog sticks.

### Input Buffering

Certain single-press actions (pause, confirm, cancel) use a **press buffer**:
- On keydown/touchstart, the flag is set to `true`
- At the end of the INPUT phase, flags are exposed to other systems
- At the START of the next INPUT phase, all single-press flags are reset to `false`
- This guarantees every press is seen for exactly one frame, regardless of frame rate

### States and Transitions

| State | Active Input | When |
|-------|-------------|------|
| **GAMEPLAY** | Movement + Pause | During a run |
| **UI** | Confirm + Cancel + Navigation | Menus, Choice Matrix, pause screen |
| **DISABLED** | None | Scene transitions, cinematics |

The Scene Manager tells the Input System which state to be in. In GAMEPLAY state,
movement is processed. In UI state, movement may drive menu cursor but does not
move the hero. In DISABLED state, all input is swallowed.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Hero System** | Outbound | Reads `moveDirection` and `isMoving` every frame |
| **Scene Manager** | Inbound | Sets input context (GAMEPLAY / UI / DISABLED) |
| **Choice Matrix UI** | Outbound | Reads `confirmPressed` for option selection |
| **Menu System** | Outbound | Reads `confirmPressed`, `cancelPressed`, `moveDirection` for navigation |
| **HUD** | Outbound | Pause button touch target triggers `pausePressed` |
| **Game Loop** | Registered | Runs in INPUT phase (priority 0) |

## Formulas

### Movement Vector Normalization

```
raw = { x: rightKey - leftKey, y: downKey - upKey }
magnitude = sqrt(raw.x^2 + raw.y^2)
if magnitude > 0:
    moveDirection = { x: raw.x / magnitude, y: raw.y / magnitude }
else:
    moveDirection = { x: 0, y: 0 }
```

### Touch Joystick

```
offset = touchPosition - anchorPosition
distance = min(length(offset), MAX_JOYSTICK_RADIUS)
if distance < DEAD_ZONE_RADIUS:
    moveDirection = { x: 0, y: 0 }
else:
    moveDirection = normalize(offset) * ((distance - DEAD_ZONE_RADIUS) / (MAX_JOYSTICK_RADIUS - DEAD_ZONE_RADIUS))
```

| Variable | Value |
|----------|-------|
| `MAX_JOYSTICK_RADIUS` | 64px |
| `DEAD_ZONE_RADIUS` | 10px (15% of 64) |
| `GAMEPAD_DEAD_ZONE` | 0.20 |

## Edge Cases

**Keyboard focus lost:** If the browser window loses focus (alt-tab), all held keys
are released. On regain, the key state is clean — no "stuck keys."

**Multiple touch points:** Only the first touch in the joystick zone controls
movement. Additional touches are ignored for movement but may trigger UI taps.

**Gamepad disconnected mid-game:** Falls back to keyboard. If keyboard was never
used, movement stops until reconnection or keyboard press.

**Rapid pause toggling:** Pause flag is single-frame, so rapid pressing toggles
pause/resume correctly. The Scene Manager owns the actual state transition and can
debounce if needed (minimum 200ms between toggles).

**Touch on desktop:** If a desktop user has a touchscreen, both keyboard and touch
are active. The `activeMethod` tracks which was used last for UI hints (show
"Press Enter" vs "Tap to continue").

**No input method available:** Game requires at least keyboard. Touch and gamepad
are optional enhancements.

## Dependencies

### Upstream

None. This is Foundation.

### Downstream

| System | Dependency Type |
|--------|----------------|
| Hero System | Hard — reads moveDirection every frame |
| Scene Manager | Soft — sets input context |
| All UI systems | Soft — reads confirm/cancel for navigation |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `JOYSTICK_MAX_RADIUS` | 64px | 48 - 96px | Larger = more travel before full speed. Smaller = twitchier. |
| `JOYSTICK_DEAD_ZONE` | 15% | 10 - 25% | Larger = more dead space. Prevents drift but reduces responsiveness. |
| `GAMEPAD_DEAD_ZONE` | 20% | 10 - 30% | Same concept for analog sticks. |
| `PAUSE_DEBOUNCE` | 200ms | 100 - 500ms | Minimum time between pause toggles. |

## Acceptance Criteria

- [ ] WASD and Arrow keys produce correct movement vectors
- [ ] Diagonal movement is normalized (magnitude = 1.0, not 1.414)
- [ ] Virtual joystick appears on touch in lower-left quadrant
- [ ] Joystick dead zone prevents micro-drift
- [ ] Pause key/button toggles pause state (single press, not held)
- [ ] Input buffering: every press is seen for exactly one frame
- [ ] Lost browser focus releases all held keys (no stuck movement)
- [ ] Keyboard + touch + gamepad all produce identical moveDirection format
- [ ] Input is disabled during scene transitions
- [ ] No input processing occurs when game loop is STOPPED
- [ ] Touch targets do not overlap (joystick zone vs tap zone vs pause button)
- [ ] Gamepad disconnect falls back to keyboard gracefully
