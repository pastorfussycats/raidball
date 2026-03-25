# Scene Manager

> **Status**: In Design
> **Priority**: MVP | **Layer**: Foundation
> **Last Updated**: 2026-03-23
> **File**: `src/core/scene-manager.ts`

## Overview

The Scene Manager owns the game's macro state: what screen the player is on, how
transitions between screens work, and the pause/settings overlay system. It is the
top-level state machine that tells every other system "what mode are we in."
All screens (main menu, hero select, gameplay, pause, settings, results, upgrade
center, generational library, achievements) are scenes managed by this system.

## Player Fantasy

Smooth, snappy transitions between screens. Pause feels instant — no loading, no
delay. Settings changes apply immediately. The player always knows where they are
and can always get back to where they want to be. The menu hub feels like a home
base you return to between runs.

## Detailed Design

### Core Rules

1. Only ONE scene is active at a time. Scenes are not stacked (except overlays).
2. **Overlays** (pause menu, settings, Choice Matrix) render on top of the active
   scene without destroying it. The underlying scene remains in memory but paused.
3. Scene transitions follow a strict lifecycle: `exit current → transition effect →
   enter new`. No two scenes are both active simultaneously.
4. The Scene Manager tells the Game Loop to start/stop/pause and tells the Input
   System which context to use (GAMEPLAY / UI / DISABLED).

### Scene Registry

| Scene ID | Type | Description | Input Context |
|----------|------|-------------|---------------|
| `LOADING` | Screen | Asset loading + config loading. Progress bar. | DISABLED |
| `MAIN_MENU` | Screen | Title screen. Play button, options. | UI |
| `HERO_SELECT` | Screen | Hero picker with cash display. Start run. | UI |
| `UPGRADE_CENTER` | Screen | Meta progression shop. Spend cash. | UI |
| `GEN_LIBRARY` | Screen | Collectible showcase by generation. | UI |
| `ACHIEVEMENTS` | Screen | Achievement tracker. | UI |
| `GAMEPLAY` | Screen | The actual run. 15-minute level. | GAMEPLAY |
| `RESULTS` | Screen | Run summary: cash earned, XP, stats. Win/lose. | UI |
| `PAUSE` | Overlay | Pause menu over gameplay. Resume, settings, quit. | UI |
| `SETTINGS` | Overlay | Audio, controls, display options. Over any screen. | UI |
| `CHOICE_MATRIX` | Overlay | Level-up selection. 3 cards. Over gameplay. | UI |

### Scene Lifecycle

Every scene implements this interface:

```typescript
interface IScene {
    /** Called once when scene is first created (preload assets, build UI). */
    onCreate(): Promise<void>;

    /** Called every time the scene becomes active. Reset transient state. */
    onEnter(data?: unknown): void;

    /** Called every frame while active (only for GAMEPLAY scene). */
    onUpdate(dt: number): void;

    /** Called when leaving this scene. Clean up, stop sounds. */
    onExit(): void;

    /** Called once when scene is destroyed (release all resources). */
    onDestroy(): void;
}
```

### Transition Flow

```
SceneManager.goto('HERO_SELECT', { fromMenu: true })
  1. currentScene.onExit()
  2. Input context → DISABLED (prevent input during transition)
  3. Transition effect plays (fade, slide, or cut)
  4. Old scene's PixiJS containers removed from stage
  5. New scene's PixiJS containers added to stage
  6. newScene.onEnter(data)
  7. Input context → scene's designated context
  8. Transition effect completes
```

### Overlay Flow

Overlays do NOT trigger `onExit` on the underlying scene. Instead:

```
SceneManager.pushOverlay('PAUSE')
  1. Game Loop → PAUSED
  2. Input context → UI
  3. Overlay container added ON TOP of gameplay scene
  4. overlay.onEnter()

SceneManager.popOverlay()
  1. overlay.onExit()
  2. Overlay container removed
  3. Input context → GAMEPLAY
  4. Game Loop → RUNNING
```

Overlays can stack: GAMEPLAY → PAUSE → SETTINGS. Popping SETTINGS returns to PAUSE.
Popping PAUSE returns to GAMEPLAY.

### Pause System

Pause is an overlay scene triggered by:
- Player presses Escape / pause button
- Choice Matrix level-up triggers (auto-pause)
- Browser tab loses focus (optional — configurable)

**Pause Menu Options:**

| Option | Action |
|--------|--------|
| Resume | Pop PAUSE overlay → RUNNING |
| Settings | Push SETTINGS overlay on top of PAUSE |
| Quit Run | Confirm dialog → goto RESULTS (cash lost, run failed) |

**Pause behavior:**
- Game Loop state → PAUSED (only UI_UPDATE phase runs)
- All enemy/projectile/weapon timers freeze
- `elapsedTime` stops incrementing
- Audio: gameplay music fades to 50% volume, UI sounds remain full
- Announcer host does NOT trigger during pause
- Visual: gameplay scene dims (dark overlay at 40% opacity)

### Settings System

Settings is an overlay accessible from Pause Menu or Main Menu.

**Settings Categories:**

| Category | Options |
|----------|---------|
| **Audio** | Master volume (0-100), Music volume (0-100), SFX volume (0-100), Mute all toggle |
| **Display** | Fullscreen toggle, Screen shake intensity (Off/Low/High), Damage numbers (On/Off), Performance mode (reduces particles) |
| **Controls** | Show virtual joystick (Auto/Always/Never), Joystick side (Left/Right), Joystick size (Small/Medium/Large) |
| **Accessibility** | Colorblind mode (Off/Deuteranopia/Protanopia/Tritanopia), HUD scale (75%-150%), Flash reduction (On/Off) |

**Settings persistence:** All settings are saved to localStorage immediately on
change. They persist across sessions. Settings are NOT part of the save system
(they're device-local, not progression data).

**Settings application:** Changes apply immediately (no "apply" button). Volume
changes are heard in real-time. Fullscreen toggles instantly. The player sees the
effect of every change as they make it.

### Main Menu Hub Flow

The main menu hub provides navigation to all between-run screens:

```
MAIN_MENU
  ├── HERO_SELECT (→ GAMEPLAY on "Start Run")
  ├── UPGRADE_CENTER (meta progression)
  ├── GEN_LIBRARY (collectibles)
  ├── ACHIEVEMENTS
  └── SETTINGS (overlay)
```

**Hero Select screen** displays:
- All unlocked heroes with stat previews
- Starting weapon for each hero
- **Total cash earned (lifetime)** — large, prominent display
- **Current cash balance** — spendable amount
- "Start Run" button (→ level select or auto-level based on progression)

**Navigation:** All hub screens have a "Back" button returning to MAIN_MENU.
Cancel input (Escape / B button) also navigates back.

### Post-Run Flow

```
GAMEPLAY (run ends)
  → RESULTS (show run summary)
    → Cash earned this run
    → Enemies killed, damage dealt
    → Weapons used, evolutions achieved
    → New collectibles found
    → "Continue" button
  → MAIN_MENU (or UPGRADE_CENTER if cash was earned)
```

**On death:** Results screen shows "Run Failed" — no cash banked. Stats still shown.
**On victory:** Results screen shows "Run Complete" — cash banked. Stats + celebration.

### States and Transitions

Full state diagram:

```
LOADING → MAIN_MENU → HERO_SELECT → GAMEPLAY → RESULTS → MAIN_MENU
                    → UPGRADE_CENTER → MAIN_MENU
                    → GEN_LIBRARY → MAIN_MENU
                    → ACHIEVEMENTS → MAIN_MENU

GAMEPLAY → (overlay) PAUSE → Resume → GAMEPLAY
                           → Settings → (overlay) SETTINGS → Back → PAUSE
                           → Quit → RESULTS

GAMEPLAY → (overlay) CHOICE_MATRIX → Selection → GAMEPLAY
```

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Game Loop** | Outbound | Calls `start()`, `stop()`, `pause()`, `resume()` |
| **Input System** | Outbound | Sets input context (GAMEPLAY / UI / DISABLED) |
| **Audio Manager** | Outbound | Triggers music changes on scene transitions; volume duck on pause |
| **Object Pool** | Outbound | Calls `releaseAll()` on all pools when leaving GAMEPLAY |
| **Save System** | Bidirectional | Reads settings from localStorage; writes settings on change; triggers save on run completion |
| **Meta Progression** | Outbound | Passes earned cash to meta system on run completion |
| **Config Loader** | Inbound | Waits for config LOADED before transitioning from LOADING |
| **Choice Matrix** | Inbound | Choice Matrix requests overlay push; Scene Manager pauses game |
| **HUD** | Outbound | Tells HUD to show/hide based on scene |

## Formulas

### Transition Timing

```
transitionDuration = FADE_DURATION * 2  (fade out + fade in)
```

| Variable | Value |
|----------|-------|
| `FADE_DURATION` | 300ms (each direction) |
| Total transition | 600ms |
| Overlay appear | 200ms (faster — urgency) |
| Overlay dismiss | 150ms |

### Pause Dim Overlay

```
dimOpacity = 0.4  (40% black overlay)
musicVolume = currentVolume * 0.5  (duck to 50%)
```

## Edge Cases

**Pause during scene transition:** Ignored. Pause is only valid when in GAMEPLAY
scene and no transition is active.

**Choice Matrix during pause:** Not possible. Choice Matrix triggers from XP level-up,
which only happens during RUNNING state. If somehow both trigger on the same frame,
Choice Matrix takes priority (it's a gameplay event; pause is deferred to next frame).

**Quit during Choice Matrix:** Not directly possible. The player must make a choice
first (or it could be auto-dismissed with "no selection" — design decision for
Choice Matrix GDD).

**Rapid scene switching:** Scene transitions are non-interruptible. A `goto()` call
during an active transition is queued and executes after the current transition
completes. Queue depth: 1 (latest wins, earlier queued transitions are dropped).

**Browser back button:** Does not navigate scenes. The game handles all navigation
internally. `window.onbeforeunload` warns if a run is in progress.

**Mobile app switching:** Treated as tab focus loss. If `PAUSE_ON_FOCUS_LOSS` is
enabled (default: true), the game auto-pauses. On return, the pause overlay is
shown.

**Settings changed during gameplay:** All settings apply immediately. Audio volume
changes are smooth (200ms fade). Fullscreen toggle is instant. Damage numbers
toggle takes effect on the next damage event. Performance mode takes effect on the
next frame.

**First-time player:** No save data exists. LOADING → MAIN_MENU with all defaults.
No upgrade center or library content. Hero Select shows only Earl (starting hero).

## Dependencies

### Upstream

None. This is Foundation. (Uses PixiJS `Application.stage` for scene container
management.)

### Downstream

| System | Dependency Type |
|--------|----------------|
| Game Loop | Hard — Scene Manager controls loop state |
| Input System | Hard — Scene Manager sets input context |
| All UI scenes | Hard — Scene Manager hosts their lifecycle |
| Audio Manager | Soft — Scene Manager triggers music transitions |
| Save System | Soft — Scene Manager triggers save on run completion |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `FADE_DURATION` | 300ms | 150 - 500ms | Scene transition fade speed. Shorter = snappier. Longer = smoother. |
| `OVERLAY_APPEAR_DURATION` | 200ms | 100 - 400ms | How fast overlays slide/fade in. |
| `OVERLAY_DISMISS_DURATION` | 150ms | 100 - 300ms | How fast overlays slide/fade out. |
| `PAUSE_DIM_OPACITY` | 0.4 | 0.2 - 0.7 | How dark the gameplay dims when paused. |
| `PAUSE_MUSIC_DUCK` | 0.5 | 0.0 - 0.8 | Music volume multiplier during pause. |
| `PAUSE_ON_FOCUS_LOSS` | true | true/false | Auto-pause when browser tab loses focus. |
| `TRANSITION_QUEUE_DEPTH` | 1 | 1 (don't change) | Only queue one pending transition. |

## Acceptance Criteria

- [ ] LOADING scene shows progress and transitions to MAIN_MENU when config + assets ready
- [ ] Main Menu hub navigates to all 4 destinations (Hero Select, Upgrade Center, Library, Achievements)
- [ ] Hero Select shows unlocked heroes with total cash display prominently
- [ ] Start Run transitions from Hero Select → GAMEPLAY with correct hero loaded
- [ ] Pause overlay appears instantly on Escape press during gameplay
- [ ] Pause freezes all gameplay (enemies, projectiles, timers stop)
- [ ] Resume returns gameplay to exact pre-pause state
- [ ] Settings overlay stacks on top of Pause (GAMEPLAY → PAUSE → SETTINGS)
- [ ] Settings changes apply immediately (audio volume, fullscreen, etc.)
- [ ] Settings persist across browser sessions via localStorage
- [ ] Quit from pause transitions to RESULTS with "Run Failed" and zero cash banked
- [ ] Victory transitions to RESULTS with cash banked and celebration
- [ ] RESULTS → MAIN_MENU navigation works
- [ ] Choice Matrix overlay pauses gameplay and resumes on selection
- [ ] Scene transitions prevent input during fade (no accidental double-navigation)
- [ ] Tab focus loss auto-pauses (when enabled)
- [ ] Browser back button does not break scene state
- [ ] Object pools are cleared on scene exit (no leaked entities)
- [ ] Accessibility: colorblind mode, HUD scale, and flash reduction all functional
