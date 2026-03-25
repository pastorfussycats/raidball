# Object Pool

> **Status**: In Design
> **Priority**: MVP | **Layer**: Foundation
> **Last Updated**: 2026-03-23
> **Files**: `src/core/object-pool.ts`, `src/core/particle-pool.ts`

## Overview

The Object Pool is the memory management backbone of Generational Wealth. Bullet
heavens create and destroy thousands of entities per second — projectiles, enemies,
pickups, VFX particles. Without pooling, garbage collection spikes would destroy
the 60fps target. The pool pre-allocates entity instances, recycles them on
"death," and hands them out on "spawn" — zero runtime allocation during gameplay.

This system provides a generic `ObjectPool<T>` class and a specialized
`ParticlePool` backed by PixiJS `ParticleContainer` for mass-rendered sprites
(projectiles, DNA gems, cash drops).

## Player Fantasy

Invisible infrastructure. The player should never experience frame stutters from
garbage collection. 2,000+ sprites on screen should feel as smooth as 20. The
"wall of projectiles" fantasy that defines bullet heaven only works if pooling
is rock solid.

## Detailed Design

### Core Rules

1. **No runtime allocation during gameplay.** Every entity type is pre-allocated
   in pools during the loading phase. `new Entity()` never runs during a live frame.
2. **Every poolable entity implements `IPoolable`.** This interface defines the
   lifecycle hooks the pool calls.
3. **Pools grow if exhausted, but log a warning.** If a pool runs out of pre-allocated
   instances, it allocates a new batch (grow by 50%) and logs a dev warning. This
   should only happen during development — production pool sizes are tuned from
   playtesting data.
4. **Returned entities are fully reset.** The pool calls `reset()` on every entity
   before handing it out. No stale state leaks between uses.
5. **Pools are typed.** Each entity type has its own pool. No mixing.

### IPoolable Interface

```typescript
interface IPoolable {
    /** Called when taken from pool. Initialize with fresh state. */
    onSpawn(): void;

    /** Called when returned to pool. Clean up references, stop effects. */
    onDespawn(): void;

    /** Reset all state to default. Called before onSpawn. */
    reset(): void;

    /** Is this entity currently active (in use)? */
    active: boolean;
}
```

### Pool Lifecycle

```
PRE-ALLOCATE (loading) → IDLE (in pool) → SPAWN (in world) → DESPAWN (back to pool)
                                ↑                                      |
                                └──────────────────────────────────────┘
```

1. **Pre-allocate:** During scene load, create N instances and mark all as inactive.
   Store in a free list (array with index pointer for O(1) retrieval).
2. **Spawn (acquire):** Pop from free list. Call `reset()` then `onSpawn()`.
   Set `active = true`. Add to PixiJS scene graph (or ParticleContainer).
   Return reference to caller.
3. **Despawn (release):** Remove from scene graph. Call `onDespawn()`.
   Set `active = false`. Push back to free list.
4. **Grow (emergency):** If free list is empty, allocate `ceil(capacity * 0.5)` new
   instances. Log warning with pool name and new capacity. Add to free list.

### Pool Types

#### GenericPool<T extends IPoolable>

For complex entities with distinct behaviors: enemies, breakables, announcer
bubbles. These are individual `Sprite` or `Container` instances in the scene graph.

| Method | Description |
|--------|-------------|
| `acquire(): T` | Get an instance from the pool |
| `release(entity: T): void` | Return an instance to the pool |
| `releaseAll(): void` | Return all active instances (scene clear) |
| `activeCount: number` | How many are currently in use |
| `capacity: number` | Total allocated (active + free) |
| `forEach(fn: (entity: T) => void)` | Iterate only active entities |

#### ParticlePool

For mass-rendered homogeneous sprites: projectiles, DNA gems, cash coins, damage
numbers. Backed by PixiJS `ParticleContainer` for maximum batch rendering performance.

ParticleContainer constraints (PixiJS 8):
- All sprites share a single texture (or texture from same atlas)
- Limited per-sprite properties: position, scale, rotation, tint, alpha
- No children, no filters, no masks on individual sprites
- Supports thousands of sprites in a single draw call

| Method | Description |
|--------|-------------|
| `acquire(): ParticleSprite` | Get a sprite from the particle pool |
| `release(sprite: ParticleSprite): void` | Return sprite (hide, reset) |
| `releaseAll(): void` | Hide all active sprites |
| `activeCount: number` | Currently visible sprites |

ParticleSprite is a lightweight wrapper: position, velocity, lifetime, and
reference to the underlying PixiJS particle.

### Pre-Allocation Sizes (Initial Targets)

Based on balance-system.md peak concurrent entities (80 enemies) and weapon
fire rates:

| Pool | Entity Type | Initial Size | Expected Peak | Container |
|------|-------------|-------------|---------------|-----------|
| Enemies (Basic) | Enemy | 60 | ~50 | GenericPool |
| Enemies (Fast) | Enemy | 25 | ~20 | GenericPool |
| Enemies (Meaty) | Enemy | 20 | ~15 | GenericPool |
| Enemies (Ranged) | Enemy | 20 | ~15 | GenericPool |
| Enemies (Miniboss) | Enemy | 2 | 1 | GenericPool |
| Enemies (Boss) | Enemy | 1 | 1 | GenericPool |
| Projectiles (Player) | Projectile | 200 | ~150 | ParticlePool |
| Projectiles (Enemy) | Projectile | 50 | ~30 | ParticlePool |
| DNA Gems | Pickup | 150 | ~100 | ParticlePool |
| Cash Coins | Pickup | 100 | ~60 | ParticlePool |
| Food Drops | Pickup | 20 | ~10 | GenericPool |
| Booster Drops | Pickup | 10 | ~5 | GenericPool |
| Damage Numbers | VFX | 50 | ~30 | ParticlePool |
| Death VFX | VFX | 30 | ~20 | ParticlePool |

**Total pre-allocated: ~738 entities.** At ~200 bytes per lightweight sprite
reference, this is ~150KB of pool overhead. Negligible against the 512MB budget.

### States and Transitions

Entity lifecycle states (tracked by pool, not entity):

| State | In Pool? | In Scene? | Receives Updates? |
|-------|----------|-----------|-------------------|
| **FREE** | Yes (free list) | No | No |
| **ACTIVE** | Yes (active set) | Yes | Yes |

No intermediate states. Entities are either fully active or fully free.

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Wave Spawner** | Inbound | Calls `enemyPool.acquire()` to spawn mobs |
| **Weapon System** | Inbound | Calls `projectilePool.acquire()` to fire shots |
| **Enemy AI** | Inbound | Calls `projectilePool.acquire()` for ranged attacks |
| **Damage System** | Inbound | Calls `enemyPool.release()` on death, `vfxPool.acquire()` for numbers |
| **Loot & Pickup** | Inbound | Calls `pickupPool.acquire()` when enemies die |
| **Scene Manager** | Inbound | Calls `releaseAll()` on all pools during scene clear |
| **Isometric Renderer** | Outbound | Active entities are in the scene graph; ParticleContainers are render layers |
| **Spatial Hash** | Bidirectional | Active entities register in grid; released entities are removed |

## Formulas

### Pool Growth

```
newCapacity = currentCapacity + ceil(currentCapacity * GROWTH_FACTOR)
```

| Variable | Value |
|----------|-------|
| `GROWTH_FACTOR` | 0.5 (grow by 50%) |

Example: pool starts at 60, runs out → grows to 90 → runs out → grows to 135.

### Memory Estimate

```
poolMemory = sum(pool.capacity * entitySizeBytes) for all pools
```

Conservative estimate per entity type:
- GenericPool entity (Sprite + state): ~500 bytes
- ParticlePool sprite (position + velocity + lifetime): ~200 bytes

Total at initial allocation: (128 * 500) + (610 * 200) = 64,000 + 122,000 = ~186KB

## Edge Cases

**Pool exhaustion during boss fight:** The boss fight has regular spawns at 4.0/sec
plus boss projectiles. If pools run out, they grow and log. The system never refuses
a spawn — degraded performance is better than missing enemies.

**releaseAll during active iteration:** If `releaseAll()` is called while a system
is iterating active entities (e.g., forEach), the iteration must be safe. Implementation:
`forEach` iterates a snapshot or uses index-based iteration that handles removal.
Never use for-of on the active set if releases can occur during iteration.

**Double release:** Calling `release()` on an already-free entity is a no-op with
a dev warning. The pool checks `entity.active` before processing.

**Acquire immediately after release in same frame:** Valid. The entity's `reset()`
clears all state. The new `onSpawn()` initializes it fresh. No frame delay.

**ParticleContainer texture mismatch:** All sprites in a ParticlePool MUST use
textures from the same atlas. This is enforced at pool creation time. Attempting
to add a sprite with a different base texture throws a dev error.

**Scene transition while entities exist:** Scene Manager calls `releaseAll()` on
every pool before transitioning. Any entity references held by other systems become
invalid (active = false). Systems must null-check or use the pool's forEach.

## Dependencies

### Upstream

None. This is Foundation.

### Downstream

| System | Dependency Type |
|--------|----------------|
| Wave Spawner | Hard — needs enemy pools to spawn |
| Weapon System | Hard — needs projectile pool to fire |
| Loot & Pickup | Hard — needs pickup pools for drops |
| Enemy AI | Hard — needs projectile pool for ranged attacks |
| Isometric Renderer | Soft — ParticleContainers are render layers |
| Spatial Hash | Soft — entities register/deregister on acquire/release |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| Pool initial sizes | See table above | 50% - 200% of listed | Larger = more memory, fewer runtime grows. Smaller = less memory, risk of grows. |
| `GROWTH_FACTOR` | 0.5 | 0.25 - 1.0 | How aggressively pools grow when exhausted. |
| `WARN_ON_GROW` | true | true/false | Log warnings on runtime allocation (disable for release builds). |
| ParticleContainer max size | 2000 | 1000 - 5000 | PixiJS particle batch limit. Higher = more particles but more GPU memory. |

## Acceptance Criteria

- [ ] Zero `new` calls for entities during active gameplay (verified via profiler)
- [ ] Pre-allocation completes during loading screen, not during first frame
- [ ] `acquire()` returns a fully reset entity (no stale position, velocity, or state)
- [ ] `release()` removes entity from scene graph and spatial hash
- [ ] `releaseAll()` returns all active entities safely (no iteration crash)
- [ ] Double release is a no-op with dev warning
- [ ] Pool growth triggers dev warning with pool name and new capacity
- [ ] ParticlePool renders 200 projectiles in a single draw call (verified in RenderDoc or PixiJS devtools)
- [ ] forEach only iterates active entities, never free ones
- [ ] Memory usage stays under 512MB with all pools at max capacity
- [ ] 2,000 sprites on screen maintains 60fps (ParticleContainer benchmark)
- [ ] Scene clear (releaseAll on all pools) completes in < 1ms
