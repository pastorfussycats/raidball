# Isometric Renderer

> **Status**: In Design
> **Priority**: MVP | **Layer**: Core
> **Last Updated**: 2026-03-23
> **Files**: `src/core/isometric-renderer.ts`, `src/core/depth-sort.ts`,
>   `src/core/atmosphere.ts`, `src/core/parallax.ts`

## Overview

The Isometric Renderer transforms a flat 2D tile grid into a convincing pseudo-3D
world with depth, atmosphere, and visual layering. It handles tile rendering,
depth-sorted sprite ordering (so entities walk "behind" and "in front of" obstacles
naturally), parallax background layers for depth illusion, per-level atmospheric
effects (lighting, fog, color grading, ambient particles), and shadow/elevation cues
that give 2D sprites a grounded, three-dimensional presence. Every level must feel
like a distinct place you're physically inside — not a flat game board.

## Player Fantasy

The player should feel like they're looking down into a living miniature world at
a ~30-degree angle. Sprites feel planted on the ground, not floating. Walking behind
a building, the building occludes your hero naturally. Each level's atmosphere is
immediately distinct — the warm amber suburbs of Boomer feel nothing like the neon
void of Gen Z. The world has depth: distant background elements move slower than
foreground, ground tiles feel solid, and shadows anchor everything to the floor.

## Detailed Design

### Core Rules

1. The game uses **standard isometric projection** (2:1 diamond tiles). Tile width
   is 2x tile height. A 64x32 pixel base tile is the default unit.
2. The world is a 2D grid internally. The renderer projects grid coordinates to
   screen coordinates for display. All gameplay logic operates in world space;
   only the renderer knows about screen space.
3. **Every visible sprite is depth-sorted every frame.** Depth is determined by
   the entity's world Y position (+ a Z offset for elevated objects). Sprites
   further "back" (higher world Y or lower screen Y) render behind sprites
   further "forward."
4. The render pipeline has **7 distinct layers** rendered in order (back to front).
   No sprite crosses layers — layer assignment is fixed per entity type.
5. Each level defines an **atmosphere profile** that controls lighting, fog,
   ambient particles, color grading, and parallax backgrounds. Switching levels
   switches the entire visual mood.

### Isometric Projection

#### World-to-Screen Conversion

```
screenX = (worldX - worldY) * (TILE_WIDTH / 2)
screenY = (worldX + worldY) * (TILE_HEIGHT / 2)
```

#### Screen-to-World Conversion (for input, collision debug)

```
worldX = (screenX / (TILE_WIDTH / 2) + screenY / (TILE_HEIGHT / 2)) / 2
worldY = (screenY / (TILE_HEIGHT / 2) - screenX / (TILE_WIDTH / 2)) / 2
```

| Constant | Value | Notes |
|----------|-------|-------|
| `TILE_WIDTH` | 64px | Diamond tile width |
| `TILE_HEIGHT` | 32px | Diamond tile height (2:1 ratio) |
| `TILE_ELEVATION` | 16px | Visual height offset per elevation level |

### Render Layers (Back to Front)

| Layer | Z-Order | Contents | Container Type | Notes |
|-------|---------|----------|----------------|-------|
| 0 - **Sky/Background** | -300 | Parallax sky, distant scenery | Container | Moves slower than camera (parallax) |
| 1 - **Background Detail** | -200 | Parallax mid-ground (trees, buildings in distance) | Container | Secondary parallax layer |
| 2 - **Ground Tiles** | -100 | Floor tiles, roads, terrain | ParticleContainer or TilingSprite | Static per frame; only visible tiles rendered |
| 3 - **Ground Decals** | -50 | Shadows, ground cracks, puddles, floor details | Container | Rendered ON the ground plane |
| 4 - **Entities** | 0-999 | Heroes, enemies, obstacles, breakables, pickups, projectiles | Container (depth-sorted) | Y-sorted every frame. This is where the 3D illusion happens. |
| 5 - **Overhead** | 1000 | Tree canopies, overpass top (Gen X), ceiling elements | Container | Rendered OVER entities. Semi-transparent to not fully occlude. |
| 6 - **Atmospheric FX** | 1100 | Fog, light shafts, ambient particles, screen-space effects | Container | Post-entity overlay. Per-level atmosphere. |

### Depth Sorting (The 3D Illusion)

This is the critical system that makes 2D sprites feel three-dimensional.

#### Sort Key Formula

Every entity in Layer 4 (Entities) is sorted by a **depth key** every frame:

```
depthKey = (worldY * MAP_WIDTH + worldX) * DEPTH_PRECISION + zOffset
```

| Variable | Purpose |
|----------|---------|
| `worldY` | Primary sort axis. Higher Y = further from camera = rendered first (behind). |
| `worldX` | Secondary sort axis. Breaks ties for entities on the same Y row. |
| `MAP_WIDTH` | Ensures worldX never overflows into worldY's sort space. |
| `DEPTH_PRECISION` | Multiplier (1000) to leave room for zOffset sub-sorting. |
| `zOffset` | Per-entity vertical offset. Tall obstacles get a positive zOffset so they sort correctly against entities walking near their base. |

#### zOffset Rules

| Entity Type | zOffset | Why |
|-------------|---------|-----|
| Ground pickups (DNA, cash) | 0 | Flat on ground, sort purely by Y |
| Hero, enemies (walking) | 0 | Sort purely by Y (foot position) |
| Projectiles (low arc) | +5 | Slightly above ground entities |
| Obstacles (short — fences, barriers) | +10 | Sorts in front of entities at same Y |
| Obstacles (tall — buildings, trees) | +50 | Trunk sorts at base Y; top extends visually upward |
| Breakables | +5 | Slightly above ground level |
| Miniboss / Boss | +20 | Large sprites need offset to sort correctly |

#### Sort Position: Foot Anchor

All entity sprites are **anchored at their feet** (bottom-center of the sprite).
The sort uses the foot position's world Y, not the sprite center. This means:
- A tall building sprite's anchor is at its ground-level base
- A hero walking behind the building has a higher world Y (further from camera)
  and renders BEHIND the building
- A hero walking in front of the building has a lower world Y and renders IN FRONT

This foot-anchor approach is what creates the natural occlusion illusion.

#### Sort Frequency

Full depth sort runs every frame. With 80-200 entities in Layer 4, this is a
sort of ~200 elements per frame. Using a **partial insertion sort** (entities
rarely change relative order dramatically frame-to-frame), this is ~O(n) in
practice rather than O(n log n).

### Sprite Depth Cues (3D Feel for 2D Assets)

These techniques make flat 2D sprites feel grounded and three-dimensional:

#### 1. Drop Shadows

Every entity that "stands" on the ground gets a **drop shadow sprite** rendered
in Layer 3 (Ground Decals), directly beneath their feet.

| Entity | Shadow Type | Size | Opacity |
|--------|------------|------|---------|
| Hero | Elliptical | 1.2x sprite width | 30% black |
| Basic/Fast enemy | Elliptical | 1.0x sprite width | 25% black |
| Meaty enemy | Elliptical | 1.5x sprite width | 30% black |
| Miniboss | Elliptical | 2.0x sprite width | 35% black |
| Boss | Elliptical | 3.0x sprite width | 40% black |
| Obstacles | Baked into sprite (pre-rendered shadow in asset) | Varies | N/A |

Shadow position: slightly offset in the isometric "light direction" (upper-left
light source → shadow falls lower-right). Offset: `(+4px, +2px)` from foot position.

Shadows are critical. Without them, entities look like they're floating.

#### 2. Sprite Elevation Bobbing

Pickups (DNA gems, cash coins, food) bob up and down with a gentle sine wave to
indicate they're collectible items, not ground decor:

```
visualY = baseY + sin(time * BOB_SPEED) * BOB_AMPLITUDE
```

| Variable | Value |
|----------|-------|
| `BOB_SPEED` | 3.0 (oscillations per second) |
| `BOB_AMPLITUDE` | 3px |

The shadow stays fixed on the ground while the sprite bobs — this sells the
"floating above the ground" illusion.

#### 3. Scale-by-Depth (Subtle)

Entities very slightly scale based on their world Y position to enhance the
perspective illusion:

```
scale = BASE_SCALE + (worldY / MAP_HEIGHT) * DEPTH_SCALE_RANGE
```

| Variable | Value |
|----------|-------|
| `BASE_SCALE` | 0.95 |
| `DEPTH_SCALE_RANGE` | 0.10 |

Entities at the "top" (far from camera) are 0.95x scale. Entities at the "bottom"
(near camera) are 1.05x scale. This is SUBTLE — anything more than 10% range
looks wrong for isometric. Most players won't consciously notice, but it adds
subconscious depth.

#### 4. Sprite Squash on Land

When enemies spawn (falling in from off-screen) or when pickups drop from a
killed enemy, apply a brief **squash-and-stretch** on landing:

```
Frame 0 (airborne): scaleX = 0.9, scaleY = 1.1 (stretched vertically)
Frame 1 (impact):   scaleX = 1.2, scaleY = 0.8 (squashed)
Frame 2 (settle):   scaleX = 1.0, scaleY = 1.0 (normal)
Duration: 150ms total (50ms per keyframe)
```

This tiny animation makes entities feel like they have weight and impact.

### Atmosphere System (Per-Level Visual Identity)

Each level defines an **AtmosphereProfile** that completely transforms the
visual mood. The atmosphere system is what makes each generation's level feel
like a distinct world, not a re-skin.

#### AtmosphereProfile Structure

```typescript
interface IAtmosphereProfile {
    // Color grading
    ambientColor: number;       // Tint applied to all ground tiles
    entityTint: number;         // Subtle tint on entities (to match lighting)
    shadowColor: number;        // Drop shadow color (not always black)
    shadowOpacity: number;      // Drop shadow alpha

    // Fog / depth fade
    fogEnabled: boolean;
    fogColor: number;
    fogNearDistance: number;     // World units from camera center where fog starts
    fogFarDistance: number;      // World units where fog is at max density
    fogMaxOpacity: number;      // Never fully opaque (player must see)

    // Ambient particles
    particles: IParticleConfig[];  // Floating dust, leaves, data fragments, etc.

    // Lighting
    lightDirection: { x: number; y: number };  // For shadow offset
    lightIntensity: number;     // 0-1, affects shadow opacity and ambient brightness
    vignetteStrength: number;   // Screen-edge darkening (0 = none, 0.5 = heavy)

    // Parallax backgrounds
    parallaxLayers: IParallaxLayer[];

    // Screen effects
    chromaticAberration: number;  // 0 = none, used for Gen Z
    scanlineOpacity: number;      // 0 = none, subtle CRT effect option
}
```

#### Level Atmosphere Profiles

##### Boomer — "The Neighborhood"

| Property | Value | Effect |
|----------|-------|--------|
| Ambient Color | `0xFFF5E0` (warm cream) | Everything bathes in warm late-afternoon sunlight |
| Entity Tint | `0xFFFAF0` (very slight warm) | Entities feel part of the scene, not pasted on |
| Shadow Color | `0x8B7355` (warm brown) | Soft warm shadows, not harsh black |
| Shadow Opacity | 0.25 | Gentle, diffused afternoon light |
| Fog | Disabled | Clear suburban air |
| Particles | Golden dust motes (sparse, slow drift) | Lazy summer afternoon feeling |
| Light Direction | `(-0.5, 0.3)` (upper-left, low angle) | Long afternoon shadows |
| Light Intensity | 0.85 | Bright but soft |
| Vignette | 0.15 (subtle) | Slight warmth at edges |
| Parallax | Layer 0: soft blue sky with clouds. Layer 1: distant church steeple, water tower, treeline | Sense of a wider world beyond the neighborhood |
| Chromatic Aberration | 0 | Clean, wholesome |
| Scanlines | 0 | Not applicable |

##### Gen X — "The Strip Mall Wasteland"

| Property | Value | Effect |
|----------|-------|--------|
| Ambient Color | `0xD4C5B0` (faded concrete) | Desaturated, slightly melancholic |
| Entity Tint | `0xE8E0D8` (cool grey wash) | Everything looks slightly washed out |
| Shadow Color | `0x4A4A4A` (cool grey) | Hard, defined shadows |
| Shadow Opacity | 0.35 | Sharper afternoon shadows |
| Fog | Enabled, subtle | `fogColor: 0xC0B8A8`, near: 20u, far: 40u, maxOpacity: 0.15 |
| Particles | Dust and small paper scraps (medium drift, some rotation) | Abandoned lot feeling |
| Light Direction | `(-0.4, 0.5)` (lower angle, more overhead) | Late afternoon fading to dusk |
| Light Intensity | 0.70 | Dimmer, perpetual overcast feeling |
| Vignette | 0.25 (moderate) | Edges feel darker, enclosed |
| Parallax | Layer 0: grey-blue sky with power lines. Layer 1: distant highway, billboards, empty parking structures | Urban sprawl stretching to nowhere |
| Chromatic Aberration | 0 | Clean |
| Scanlines | 0.05 (barely visible) | Subtle retro TV feeling |

##### Millennial — "The Open Office"

| Property | Value | Effect |
|----------|-------|--------|
| Ambient Color | `0xFFF0E8` (millennial pink wash) | Warm but artificial |
| Entity Tint | `0xFFF5F0` (slight pink) | Everything in the Instagram filter |
| Shadow Color | `0x6B5B73` (cool purple-grey) | Designer shadows |
| Shadow Opacity | 0.20 | Soft diffused overhead lighting (like an office) |
| Fog | Disabled (but Edge Decay effect — see below) | Clean interior air |
| Particles | Floating post-it notes (yellow, pink, blue — slow rotation, sparse) | Office debris |
| Light Direction | `(0, 0.8)` (nearly overhead) | Fluorescent ceiling lighting |
| Light Intensity | 0.90 | Bright, almost too bright (fluorescent) |
| Vignette | 0.10 (minimal) | Open, spacious feeling in center |
| Parallax | Layer 0: off-white ceiling with track lighting (subtle). Layer 1: distant glass walls showing city skyline | Corporate utopia illusion |
| Chromatic Aberration | 0 | Clean |
| Scanlines | 0 | Clean |
| **Edge Decay** | Special: at map edges, ambient color shifts to `0xE0D8D0` (grey) and light intensity drops to 0.60 | The startup veneer wearing thin |

##### Gen Z — "The Infinite Feed"

| Property | Value | Effect |
|----------|-------|--------|
| Ambient Color | `0xE0D0FF` (electric purple wash) | Digital, unnatural |
| Entity Tint | `0xF0E8FF` (light purple) | Everything has a digital glow |
| Shadow Color | `0x200040` (deep purple) | Neon shadows |
| Shadow Opacity | 0.40 | Strong shadows from harsh neon lighting |
| Fog | Enabled, moderate | `fogColor: 0x100020`, near: 15u, far: 30u, maxOpacity: 0.25 |
| Particles | Floating emoji, notification dots, data fragments (fast drift, random direction, glowing) | Digital detritus |
| Light Direction | `(-0.3, 0.6)` (multiple light sources implied) | Neon from all angles |
| Light Intensity | 0.75 | Bright highlights, deep shadows (high contrast) |
| Vignette | 0.35 (heavy) | Screen feels enclosed, immersive |
| Parallax | Layer 0: deep void with scrolling code and distant data streams. Layer 1: floating holographic ads, ghostly profile pictures | The internet as a place |
| Chromatic Aberration | 0.003 (subtle RGB split) | Reality is slightly broken |
| Scanlines | 0.08 (visible) | Digital display feeling |
| **Void Glow** | Special: tiles near the void edge emit a subtle upward light (purple-cyan gradient) | The abyss illuminates |
| **Decomposition** | Special: at map edges, tiles gradually lose color saturation and geometry becomes simplified | Reaching the end of the content |

### Parallax Background System

Each level has 2 parallax background layers that create depth behind the gameplay
area:

```
layerOffset = cameraPosition * parallaxFactor
```

| Layer | Parallax Factor | Effect |
|-------|----------------|--------|
| Layer 0 (Sky) | 0.1 | Moves very slowly — feels very distant |
| Layer 1 (Mid-ground) | 0.3 | Moves slowly — distant objects like buildings, treelines |

Parallax layers tile horizontally and wrap seamlessly. They are rendered in
Layer 0 and Layer 1 of the render pipeline (behind everything).

### Tile Rendering Optimization

Large isometric maps (~200x200 tiles = 40,000 tiles) cannot all render every frame.

**Viewport culling:** Only tiles visible in the current camera viewport (plus a
1-tile border for smooth scrolling) are rendered. Calculation:

```
visibleTiles = camera.getVisibleWorldBounds()
    .expand(TILE_WIDTH, TILE_HEIGHT)  // 1-tile border
    .toTileRange()
```

Expected visible tiles per frame: ~300-500 (depending on zoom/resolution).

**Tile batching:** Ground tiles use a single texture atlas. All visible tiles are
rendered in one draw call via sprite batching (PixiJS handles this automatically
when sprites share a texture source).

**Tile layers:** Some tiles have multiple visual layers (e.g., road tile + crack
decal + shadow). These are separate sprites in Layers 2 and 3, sharing the same
atlas for batching.

### States and Transitions

The renderer itself is stateless — it renders whatever is in the scene graph. The
atmosphere transitions between levels are handled by the Scene Manager:

| Transition | Effect | Duration |
|------------|--------|----------|
| Level load | Fade from black → atmosphere fades in | 500ms |
| Level complete | Gameplay freezes → atmosphere desaturates → fade to white | 800ms |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Game Loop** | Inbound | Renders every frame (PixiJS auto-renders scene graph) |
| **Camera & Viewport** | Inbound | Camera position determines which tiles to render and parallax offset |
| **Object Pool** | Inbound | Entities added/removed from Entity layer on acquire/release |
| **All entity systems** | Inbound | Entities set their worldX/worldY; renderer projects to screen and sorts |
| **Scene Manager** | Inbound | Level change triggers atmosphere profile switch |
| **Config Loader** | Inbound | Atmosphere profiles loaded from config |

## Formulas

### Isometric Projection

```
screenX = (worldX - worldY) * (TILE_WIDTH / 2)
screenY = (worldX + worldY) * (TILE_HEIGHT / 2)
```

### Depth Sort Key

```
depthKey = (worldY * MAP_WIDTH + worldX) * 1000 + zOffset
```

### Scale-by-Depth

```
scale = 0.95 + (worldY / MAP_HEIGHT) * 0.10
```

Range: 0.95 (far) to 1.05 (near). Linear interpolation.

### Fog Opacity

```
distFromCamera = length(entityWorldPos - cameraWorldPos)
fogAlpha = clamp((distFromCamera - fogNearDistance) / (fogFarDistance - fogNearDistance), 0, fogMaxOpacity)
```

### Shadow Offset

```
shadowX = footX + lightDirection.x * SHADOW_OFFSET_SCALE
shadowY = footY + lightDirection.y * SHADOW_OFFSET_SCALE
```

| Variable | Value |
|----------|-------|
| `SHADOW_OFFSET_SCALE` | 6px |

### Pickup Bob

```
visualOffsetY = sin(elapsedTime * 3.0) * 3.0
```

### Squash-on-Land

```
t = clamp(timeSinceLand / 0.15, 0, 1)  // 150ms total
if t < 0.33:
    scaleX = lerp(0.9, 1.2, t / 0.33)
    scaleY = lerp(1.1, 0.8, t / 0.33)
elif t < 0.66:
    scaleX = lerp(1.2, 1.0, (t - 0.33) / 0.33)
    scaleY = lerp(0.8, 1.0, (t - 0.33) / 0.33)
else:
    scaleX = 1.0
    scaleY = 1.0
```

## Edge Cases

**Entities at same depth key:** When two entities have identical worldY and worldX
(overlapping), use entity ID as final tiebreaker. Deterministic sort prevents
Z-fighting flicker.

**Tall sprites clipping above viewport:** Sprites anchored at feet may extend
visually above the top of the screen. The viewport culling boundary must add
`MAX_SPRITE_HEIGHT` (128px) to the top edge to prevent pop-in.

**Parallax seam:** If parallax layers don't tile perfectly, a visible seam appears
when scrolling. All parallax textures must be seamlessly tileable horizontally.
Verify during asset import.

**Fog on player:** Fog should NEVER apply to the player hero or their weapons.
Fog only applies to the environment (tiles, distant obstacles) and distant enemies.
Nearby enemies (within fogNearDistance) are fully visible.

**Atmosphere during pause:** Atmospheric particles continue animating during pause
(they're in UI_UPDATE phase). This keeps the paused scene feeling alive rather
than frozen.

**Gen Z rotating billboards:** These obstacles change position over time. Their
depth key changes as they rotate. The depth sort handles this naturally since it
runs every frame.

**Performance with 2000 sprites:** ParticleContainer entities (projectiles, pickups)
are NOT individually depth-sorted — they render in their own layer (within Layer 4)
as a batch. Only GenericPool entities (enemies, hero, obstacles) are individually
sorted (~200 entities max). This keeps sort cost manageable.

**Chromatic aberration on low-end devices:** If `onPerformanceDegraded` fires,
disable chromatic aberration and scanlines immediately (they're shader effects
with GPU cost).

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Game Loop | Frame tick (rendering is automatic via PixiJS scene graph) |
| Object Pool | Entities added/removed from scene |

### Downstream

| System | What it needs |
|--------|-------------|
| Camera & Viewport | Needs render layers to exist for viewport culling |
| All entity systems | Need world-to-screen projection for positioning |
| HUD | Renders in a separate, non-isometric layer above everything |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `TILE_WIDTH` | 64px | 32-128px | Tile diamond width. Affects visual density. |
| `TILE_HEIGHT` | 32px | TILE_WIDTH/2 | Must maintain 2:1 ratio. |
| `DEPTH_SCALE_RANGE` | 0.10 | 0.0-0.15 | Subtle perspective scale. 0 = no depth scale. >0.15 looks distorted. |
| `SHADOW_OFFSET_SCALE` | 6px | 2-12px | How far shadows offset from feet. Larger = harsher light angle. |
| `BOB_SPEED` | 3.0/s | 1.0-5.0 | Pickup bob frequency. |
| `BOB_AMPLITUDE` | 3px | 1-6px | Pickup bob height. |
| `SQUASH_DURATION` | 150ms | 80-250ms | Land squash animation length. |
| `CULL_BORDER` | 1 tile | 0-2 tiles | Extra tiles rendered beyond viewport. More = smoother scroll, more draw. |
| All AtmosphereProfile values | Per-level | See profiles above | Each value independently tunable per level. |

## Acceptance Criteria

- [ ] Isometric projection: tiles render as 2:1 diamonds, no gaps or overlaps
- [ ] Depth sort: hero walks behind tall obstacle when above it, in front when below
- [ ] Depth sort: no Z-fighting flicker between overlapping entities
- [ ] Drop shadows: every walking entity has a shadow anchored to the ground
- [ ] Drop shadows: shadow stays fixed when pickup sprites bob
- [ ] Pickup bob: DNA/cash float with sine wave, shadow remains grounded
- [ ] Scale-by-depth: entities at top of screen are ~5% smaller than bottom (subtle)
- [ ] Squash-on-land: enemies spawn with visible squash animation on arrival
- [ ] Parallax: background layers move slower than camera (verified at both scroll extremes)
- [ ] Parallax: no visible seam when scrolling horizontally
- [ ] Viewport culling: only visible tiles render (verify with PixiJS devtools draw call count)
- [ ] Atmosphere — Boomer: warm amber tint, golden dust motes, warm brown shadows
- [ ] Atmosphere — Gen X: desaturated, grey shadows, paper scrap particles, subtle fog
- [ ] Atmosphere — Millennial: pink wash, overhead lighting, floating post-its, edge decay
- [ ] Atmosphere — Gen Z: purple wash, heavy vignette, chromatic aberration, void glow, emoji particles
- [ ] Each level feels visually distinct within 2 seconds of entering
- [ ] Fog does NOT apply to the player hero
- [ ] Atmospheric particles continue during pause
- [ ] Performance: 200 sorted entities + 500 visible tiles + atmosphere = stable 60fps
- [ ] Performance: chromatic aberration auto-disables on sustained frame drops
- [ ] All atmosphere values loaded from config (no hardcoded visual values)
