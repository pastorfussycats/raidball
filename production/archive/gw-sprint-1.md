# Sprint 1 — Project Scaffold + Foundation + Core

## Sprint Goal

Stand up the project from zero and build the engine foundation: a hero walking on
an isometric tile grid with camera follow, object pooling benchmarked at 2000 sprites,
and spatial hash collision working. By the end of this sprint, we have a running
PixiJS 8 app with the core infrastructure that every gameplay system will build on.

## Milestone

Milestone 1: MVP Playable (Sprint 1 of 3)

## Tasks

### Must Have (Critical Path)

| ID | Task | Description | Source GDD | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|--------------|---------------------|
| S1-01 | **Project scaffold** | Initialize npm project, install PixiJS 8 + TypeScript + Vite + Vitest. Create directory structure from CLAUDE.md. Configure tsconfig (strict), vite.config, index.html with canvas. | technical-preferences.md | None | `npm run dev` serves a blank PixiJS canvas at localhost. `npm run build` produces dist/. `npm test` runs Vitest. |
| S1-02 | **Game Loop & Ticker** | Implement game loop wrapping PixiJS Ticker. 8-phase update pipeline. Delta time in seconds, clamped to 100ms. RUNNING/PAUSED/STOPPED states. Elapsed time tracking (excludes paused). | game-loop-ticker.md | S1-01 | Game loop runs at 60fps. dt is in seconds. Pause stops elapsed time. Resume clamps first-frame dt. |
| S1-03 | **Config Loader** | JSON config loader with parallel fetch, TypeScript interfaces, validation, deep freeze. Create initial hero and mob config JSON files with placeholder values from balance-system.md. | config-loader.md | S1-01 | Config loads before game init. Values are frozen. Invalid JSON logs warning + uses fallback. |
| S1-04 | **Input System** | Keyboard input (WASD + arrows) producing normalized movement vector. Single-frame press buffer for pause (Escape). Input contexts (GAMEPLAY/UI/DISABLED). | input-system.md | S1-02 | WASD moves, diagonal is normalized, Escape triggers pause flag, lost focus releases keys. |
| S1-05 | **Object Pool** | Generic ObjectPool\<T\> with IPoolable interface. ParticlePool backed by PixiJS ParticleContainer. Pre-allocation, acquire/release, grow-on-exhaust with warning. | object-pool.md | S1-01 | Zero runtime allocation during gameplay. Pool grow logs warning. releaseAll works safely. |
| S1-06 | **Object Pool benchmark** | Stress test: spawn 2000 sprites via ParticleContainer. Measure fps, draw calls, memory. Validate performance budget (60fps, <50 draw calls). | object-pool.md | S1-05 | 2000 ParticleContainer sprites render at 60fps in Chrome. Draw call count verified. |
| S1-07 | **Isometric Renderer** | Tile rendering with 64x32 diamond tiles. World-to-screen / screen-to-world projection. 7-layer render pipeline. Depth sorting by foot-anchor Y position. Viewport culling (only visible tiles rendered). | isometric-renderer.md | S1-02, S1-05 | Tiles render as diamonds. Depth sort correct (entity behind obstacle when above it, in front when below). Only visible tiles drawn. |
| S1-08 | **Isometric tilemap** | Create a placeholder Boomer level tilemap (simple grid of ground tiles, 100x100). Place 10-15 placeholder obstacle sprites. Test depth sorting with a movable sprite. | isometric-renderer.md, level-environments.md | S1-07 | Walking test sprite sorts correctly against obstacles. Tile gaps/overlaps = zero. |
| S1-09 | **Camera & Viewport** | Smooth follow (lerp 0.08), look-ahead in movement direction, viewport bounds clamping. Viewport culling rectangle provided to renderer. | camera-viewport.md | S1-07 | Camera follows smoothly, look-ahead shifts in movement direction, camera stops at map edge. |
| S1-10 | **Spatial Hash** | Uniform grid (4u cells). Insert/remove entities. Circle-circle and circle-rect collision tests. Collision layer bitmask matrix. | spatial-hash-collision.md | S1-02, S1-05 | Query returns correct colliders. Layer matrix filters correctly. Circle-rect test works. |
| S1-11 | **Spatial Hash benchmark** | Stress test: 200 moving entities + 50 static obstacles. Measure collision resolution time per frame. Target: < 2ms. | spatial-hash-collision.md | S1-10 | 250 entities resolve collisions in < 2ms per frame at 60fps. |
| S1-12 | **Scene Manager (basic)** | State machine with LOADING → GAMEPLAY scenes. Overlay support stub (for future pause/Choice Matrix). Scene lifecycle (onCreate, onEnter, onExit). | scene-manager.md | S1-02 | Scene transitions work. LOADING → GAMEPLAY on config ready. |
| S1-13 | **Hero entity (movement only)** | Hero entity with position, movement from input, facing direction, collision with obstacles (solid collision + wall slide). Sprite renders with depth sort. Drop shadow. | hero-system.md | S1-04, S1-07, S1-10 | Hero moves via WASD, stops at obstacles, slides along walls, depth sorts against obstacles, has drop shadow. |
| S1-14 | **Atmosphere system (basic)** | Implement AtmosphereProfile for Boomer level: ambient tint, drop shadow color/opacity, parallax background (1 layer — sky). | isometric-renderer.md | S1-07 | Boomer level has warm amber tint, warm brown shadows, parallax sky moves slower than camera. |

### Should Have

| ID | Task | Description | Source GDD | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|--------------|---------------------|
| S1-15 | **Screen shake** | Camera screen shake with 3 presets (light/medium/heavy). Exponential decay. Respects settings (Off/Low/High). | camera-viewport.md | S1-09 | Triggering shake produces visible screen displacement that decays. Off setting disables it. |
| S1-16 | **Pickup bob animation** | Implement sine-wave bob for pickup sprites. Shadow stays grounded while sprite bobs. | isometric-renderer.md | S1-07 | Test pickup sprite bobs up/down. Shadow remains fixed on ground plane. |
| S1-17 | **Squash-on-land animation** | 150ms squash-stretch when entities "land" (for future enemy spawns). | isometric-renderer.md | S1-07 | Test sprite shows squash-stretch on spawn. Timing matches spec (50ms per keyframe). |
| S1-18 | **Touch input (virtual joystick)** | Virtual joystick appears on touch in lower-left quadrant. Dead zone. Normalized output. | input-system.md | S1-04 | Touch produces same moveDirection format as keyboard. Dead zone prevents drift. |
| S1-19 | **Dev tools: FPS counter + entity count** | On-screen debug overlay showing current FPS, entity count, draw calls, collision time. Toggle with backtick key. | — | S1-02 | Debug overlay shows accurate real-time metrics. Toggle on/off. |

### Nice to Have

| ID | Task | Description | Source GDD | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|--------------|---------------------|
| S1-20 | **Scale-by-depth** | Subtle 0.95-1.05x scale based on world Y position. | isometric-renderer.md | S1-07 | Entities at top of screen ~5% smaller than bottom. Subtle but verifiable. |
| S1-21 | **Hot reload config** | Vite HMR integration for JSON config files. Change a value, see it update without restart. | config-loader.md | S1-03 | Change a config value, game updates without page reload. |
| S1-22 | **Parallax layer 2** | Add second parallax layer (mid-ground: distant trees/buildings for Boomer level). | isometric-renderer.md | S1-14 | Two parallax layers at different speeds create depth illusion. |

## Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| PixiJS 8 ParticleContainer can't hit 2000 sprites at 60fps on target browsers | Low | Critical | S1-06 benchmark validates this early. If fails, fall back to regular sprite batching with fewer entities, adjust entity cap. |
| Isometric depth sort has visual artifacts with overlapping tall sprites | Medium | High | S1-08 tests this explicitly. If foot-anchor sort isn't sufficient, add manual zOffset per obstacle type. |
| Spatial hash cell size of 4u is wrong for our entity density | Low | Medium | S1-11 benchmark tests this. If performance is bad, resize cells. Config-driven. |
| Touch input feels bad on mobile | Medium | Low | S1-18 is Should Have. Can iterate in later sprints. Desktop-first for now. |

## Dependencies on External Factors

- Node.js and npm installed on dev machine
- PixiJS 8 available on npm (stable release)
- Modern browser for testing (Chrome recommended)

## Definition of Done for Sprint 1

- [ ] `npm run dev` launches the game with a hero walking on an isometric tilemap
- [ ] Camera smoothly follows the hero with look-ahead
- [ ] Hero collides with obstacles and slides along walls
- [ ] Drop shadows render on all entities
- [ ] Boomer atmosphere: warm amber tint, parallax sky
- [ ] Object Pool benchmark: 2000 sprites at 60fps confirmed
- [ ] Spatial Hash benchmark: 250 entities, collisions < 2ms/frame confirmed
- [ ] All gameplay values loaded from JSON config (zero hardcoded values)
- [ ] All Must Have tasks completed and passing acceptance criteria
- [ ] Code follows naming conventions from technical-preferences.md
- [ ] No `any` types, no `setTimeout` for game timing, no singletons
