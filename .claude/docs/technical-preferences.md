# Technical Preferences

<!-- Populated by /setup-engine. Updated as the user makes decisions throughout development. -->
<!-- All agents reference this file for project-specific standards and conventions. -->

## Engine & Language

- **Engine**: PixiJS 8 (web-native 2D WebGL renderer)
- **Language**: TypeScript (strict mode)
- **Rendering**: PixiJS 8 WebGL2 with Canvas fallback
- **Physics**: Custom spatial hash grid (no physics engine — bullet heaven only needs broadphase collision)
- **Audio**: Howler.js
- **Build Tool**: Vite
- **Deployment**: Static site (Cloudflare Pages / itch.io / self-hosted)

## Naming Conventions

- **Classes**: PascalCase (e.g., `EnemySpawner`, `WeaponSystem`)
- **Variables/Functions**: camelCase (e.g., `moveSpeed`, `spawnEnemy()`)
- **Private Fields**: _camelCase (e.g., `_currentHealth`, `_poolSize`)
- **Events/Callbacks**: camelCase with `on` prefix (e.g., `onEnemyDeath`, `onLevelUp`)
- **Files**: kebab-case (e.g., `enemy-spawner.ts`, `weapon-system.ts`)
- **Directories**: kebab-case (e.g., `choice-matrix/`, `object-pool/`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_ENEMIES`, `FRAME_BUDGET_MS`)
- **Enums**: PascalCase name, UPPER_SNAKE_CASE members (e.g., `WeaponTier.EVOLVED`)
- **Interfaces/Types**: PascalCase with `I` prefix for interfaces (e.g., `IPoolable`, `WeaponConfig`)

## Performance Budgets

- **Target Framerate**: 60fps
- **Frame Budget**: 16.6ms
- **Draw Calls**: < 50 (aggressive sprite batching via shared texture atlases)
- **Memory Ceiling**: 512MB (WebGL browser constraint)
- **Entity Ceiling**: 2,000+ active sprites at peak (validated via ParticleContainer)
- **Build Size**: < 10MB total (code + assets, gzipped)
- **Initial Load**: < 3 seconds to gameplay on broadband
- **Hot Reload**: < 2 seconds (Vite HMR)

## Testing

- **Framework**: Vitest (pairs with Vite, same transform pipeline)
- **Minimum Coverage**: 80% on core systems (pooling, collision, upgrade/evolution logic, choice matrix)
- **Required Tests**: Balance formulas, weapon evolution pairings, choice matrix weighting, object pool lifecycle, spatial hash accuracy

## Forbidden Patterns

- No `document.createElement` for game rendering (all rendering through PixiJS)
- No unbounded arrays for entities (always use object pools)
- No `setTimeout` / `setInterval` for game timing (use game loop delta time)
- No synchronous asset loading (all assets loaded async before gameplay)
- No `any` type in TypeScript (use `unknown` + type guards when type is uncertain)
- No direct DOM manipulation during gameplay (PixiJS manages the canvas)
- No hardcoded gameplay values (all tuning values in JSON config files)
- No singleton pattern for game systems (use dependency injection)

## Allowed Libraries / Addons

- **PixiJS 8** — 2D WebGL renderer (core rendering)
- **Howler.js** — Web Audio abstraction (sound effects, music)
- **Vite** — Build tooling and dev server (development)
- **Vitest** — Unit testing framework (testing)
- **TypeScript** — Language (strict mode enabled)

> Additional libraries require an Architecture Decision Record before adoption.

## Architecture Decisions Log

- ADR-001: PixiJS + TypeScript over Unity WebGL — Web-native stack chosen for performance ceiling, build size, iteration speed, and mobile browser compatibility. See concept brief discussion.
