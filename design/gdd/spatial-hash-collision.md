# Spatial Hash / Collision System

> **Status**: In Design
> **Priority**: MVP | **Layer**: Core
> **Last Updated**: 2026-03-23
> **Files**: `src/core/spatial-hash.ts`, `src/systems/collision-system.ts`

## Overview

The Spatial Hash / Collision system is the physics backbone of Generational Wealth.
It divides the game world into a grid of cells, assigns every collidable entity to
the cell(s) it occupies, and enables O(1) lookups of "what's near this position."
Every interaction in the game — weapons hitting enemies, enemies hitting the player,
pickups being collected, projectiles colliding — flows through this system. At peak
density (80 concurrent enemies, 150 projectiles, 100 pickups), the system must
resolve all collisions within ~2ms per frame.

## Player Fantasy

Invisible infrastructure. The player's experience of collision is: weapons hit
what they visually touch, enemies damage on contact, pickups are collected when
walked near. No phantom hits, no missed collisions, no visible desync between
sprites and hitboxes.

## Detailed Design

### Core Rules

1. The spatial hash is a **uniform grid** overlaid on the world. Each cell is
   `CELL_SIZE x CELL_SIZE` world units. Entities register in every cell their
   bounding shape overlaps.
2. Collision checks are **broadphase only** for most interactions. The grid lookup
   returns candidate pairs; a simple shape overlap test (circle-circle or
   circle-rectangle) serves as narrowphase. No complex polygon intersection.
3. The collision system runs in the **COLLISION phase** of the game loop (Phase 400),
   after all movement is complete for the frame.
4. Collision is checked per **collision layer pair**. Not everything collides with
   everything. The layer matrix defines valid pairs.

### Collision Shapes

Every collidable entity has one collision shape, defined relative to its foot
position (anchor point):

| Shape | Parameters | Used By |
|-------|-----------|---------|
| **Circle** | center (offset from foot), radius | Hero, enemies, pickups, projectiles, aura weapons |
| **Rectangle** | center (offset from foot), width, height | Obstacles, breakables |

Circle-circle checks: `distance(a, b) < a.radius + b.radius`
Circle-rectangle checks: nearest-point-on-rect distance < circle.radius

All shapes operate in **world space** (not screen/isometric space). Collision is
2D top-down even though rendering is isometric.

### Collision Layers

| Layer | Entities | Bit |
|-------|----------|-----|
| HERO | Player hero | 0x01 |
| ENEMY | All mob types (basic, fast, meaty, ranged, miniboss, boss) | 0x02 |
| PLAYER_PROJECTILE | Weapons' projectiles, arcs, zones | 0x04 |
| ENEMY_PROJECTILE | Ranged mob projectiles, boss spread shots | 0x08 |
| PICKUP | DNA gems, cash coins, food, boosters | 0x10 |
| OBSTACLE | Indestructible obstacles (buildings, trees, fences, etc.) | 0x20 |
| BREAKABLE | Destructible objects | 0x40 |
| COLLECTIBLE | Rare collectible items (20% per minute spawn) | 0x80 |

### Collision Matrix (What Checks Against What)

| | HERO | ENEMY | P_PROJ | E_PROJ | PICKUP | OBSTACLE | BREAKABLE | COLLECTIBLE |
|---|---|---|---|---|---|---|---|---|
| **HERO** | — | **YES** | — | **YES** | **YES** | **YES** | — | **YES** |
| **ENEMY** | **YES** | — | **YES** | — | — | **YES** | — | — |
| **P_PROJ** | — | **YES** | — | — | — | — | **YES** | — |
| **E_PROJ** | **YES** | — | — | — | — | **YES** | — | — |
| **PICKUP** | **YES** | — | — | — | — | — | — | — |
| **OBSTACLE** | **YES** | **YES** | — | **YES** | — | — | — | — |
| **BREAKABLE** | — | — | **YES** | — | — | — | — | — |
| **COLLECTIBLE** | **YES** | — | — | — | — | — | — | — |

**Key interactions:**
- HERO ↔ ENEMY: Contact damage (collision event → Damage System)
- HERO ↔ ENEMY_PROJECTILE: Projectile damage (collision event → Damage System)
- HERO ↔ PICKUP: Collection (collision event → Loot & Pickup System)
- HERO ↔ OBSTACLE: Movement blocking (solid collision → Hero stops)
- HERO ↔ COLLECTIBLE: Rare collectible pickup
- ENEMY ↔ PLAYER_PROJECTILE: Weapon hit (collision event → Damage System)
- ENEMY ↔ OBSTACLE: Movement blocking (pathfinding avoidance)
- PLAYER_PROJECTILE ↔ BREAKABLE: Breakable takes damage
- ENEMY_PROJECTILE ↔ OBSTACLE: Projectile destroyed on impact

**NOT checked (performance optimization):**
- ENEMY ↔ ENEMY: Enemies do not collide with each other (they can overlap — standard for bullet heaven)
- PICKUP ↔ anything except HERO: Pickups just sit there
- PLAYER_PROJECTILE ↔ ENEMY_PROJECTILE: Projectiles pass through each other
- PLAYER_PROJECTILE ↔ OBSTACLE: Player projectiles pass through obstacles (design choice — avoids frustration of shots being blocked)

### Spatial Hash Grid

#### Cell Size Selection

```
CELL_SIZE = max(largest_entity_radius * 2, typical_query_radius)
```

| Entity | Collision Radius |
|--------|-----------------|
| Hero | 0.4u |
| Basic/Fast enemy | 0.3u |
| Meaty enemy | 0.5u |
| Miniboss | 0.8u |
| Boss | 1.5u |
| Player projectile | 0.15u |
| Pickup (DNA, cash) | 0.25u |
| Aura weapon (Vinyl Hum T1) | 1.5u (grows with upgrades) |
| Aura weapon (max) | ~3.5u |

Largest regular query radius: ~3.5u (maxed aura weapon).
**Recommended CELL_SIZE: 4.0 world units.**

At 4u cells on a 200x200 tile map (each tile ~1u):
- Grid dimensions: 50x50 = 2,500 cells
- Memory: 2,500 cells * ~64 bytes (array pointer + count) = ~160KB
- Acceptable for the 512MB budget.

#### Insert / Remove

On entity movement:
1. Calculate which cells the entity's bounding shape overlaps
2. If the cell set changed from last frame, remove from old cells, add to new cells
3. If unchanged, skip (optimization for stationary entities)

**Optimization:** Most entities only occupy 1 cell (radius < CELL_SIZE/2). Only
large entities (boss, max aura) span multiple cells.

#### Query

```typescript
query(shape: CollisionShape, layers: number): Entity[]
```

1. Calculate which cells the query shape overlaps
2. For each cell, iterate its entity list
3. Filter by layer bitmask (`entity.layer & layers !== 0`)
4. Run narrowphase shape test (circle-circle or circle-rect)
5. Return all colliding entities

### Collision Resolution

The system **detects** collisions and emits events. It does NOT resolve physics
(no bounce, no push, no friction). Resolution is handled by the receiving system:

| Collision Pair | Event | Handler |
|---------------|-------|---------|
| Hero ↔ Enemy | `onHeroHit(enemy)` | Damage System: apply contact damage, start 0.5s invincibility |
| Hero ↔ Enemy Projectile | `onHeroHit(projectile)` | Damage System: apply projectile damage, destroy projectile |
| Enemy ↔ Player Projectile | `onEnemyHit(enemy, weapon)` | Damage System: apply weapon damage |
| Hero ↔ Pickup | `onPickupCollected(pickup)` | Loot & Pickup: apply XP/cash/heal, release to pool |
| Hero ↔ Collectible | `onCollectibleFound(item)` | Collectible System: add to library, release |
| Hero ↔ Obstacle | `onSolidCollision(obstacle)` | Hero System: stop movement, slide along edge |
| Enemy ↔ Obstacle | `onSolidCollision(obstacle)` | Enemy AI: pathfind around |
| Player Projectile ↔ Breakable | `onBreakableHit(breakable, weapon)` | Breakable System: reduce HP |
| Enemy Projectile ↔ Obstacle | `onProjectileBlocked(projectile)` | Projectile destroyed (returned to pool) |

### Solid Collision (Movement Blocking)

Obstacles block movement. When a moving entity (hero or enemy) would move into
an obstacle's bounding rect:

1. Calculate the penetration vector (overlap direction and depth)
2. Push the entity back along the penetration vector until no overlap
3. Allow **sliding**: if the entity is moving diagonally into a wall, they slide
   along the wall instead of stopping dead

```
penetration = calculatePenetration(entityCircle, obstacleRect)
entity.worldX -= penetration.x
entity.worldY -= penetration.y
```

Sliding is natural because the penetration pushback only affects the axis of
overlap. The entity retains movement on the non-blocked axis.

### Pickup Collection Range

Pickups are collected when the hero's **pickup range** overlaps the pickup's
position, not when the hero's collision circle touches it. Pickup range is an
attribute (base + meta upgrades + Side Hustle ability).

```
pickupQueryRadius = hero.pickupRange  // from Hero System
pickupsNearby = spatialHash.query(
    Circle(hero.worldX, hero.worldY, pickupQueryRadius),
    PICKUP_LAYER | COLLECTIBLE_LAYER
)
```

Pickups within range are **magneted** toward the hero (handled by Loot & Pickup
System's LATE_UPDATE logic). They're collected on actual circle-circle overlap.

### Weapon Hit Detection

Different weapon archetypes use different query shapes:

| Weapon Archetype | Query Shape | Notes |
|-----------------|-------------|-------|
| Proximity/Aura | Circle centered on hero | Radius = aura radius. Hits all enemies inside. |
| Projectile/Gun | Circle at projectile position | Small radius (0.15u). Checked per projectile. |
| Melee Front | Arc (circle sector) | Circle query, then filter by angle from hero facing direction. |
| Melee Sides | Two arcs (left + right) | Two arc queries. |
| Drop/Zone | Circle at zone position | Radius = zone radius. Hits all enemies inside each tick. |
| Orbital | Circle per orbiting disc | Small radius per disc, checked at disc position. |

**Arc filtering for melee:**
```
angle = atan2(enemy.y - hero.y, enemy.x - hero.x) - hero.facingAngle
if abs(normalizeAngle(angle)) < arcHalfWidth:
    // enemy is within the melee arc
```

### Invincibility Frames

After the hero takes contact damage, a 0.5s invincibility window prevents
re-triggering. The collision system skips the HERO ↔ ENEMY check while
`hero.invincible === true`. Visual: hero sprite flashes (alpha oscillation
between 0.3 and 1.0 at 10Hz).

### States and Transitions

The spatial hash is stateless — it reflects the current frame's entity positions.
It is rebuilt/updated every frame in the COLLISION phase.

During PAUSED state, the collision phase is skipped entirely (no queries run).

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **Game Loop** | Inbound | Runs in COLLISION phase |
| **Object Pool** | Inbound | Entities register on acquire, deregister on release |
| **Hero System** | Bidirectional | Hero position → grid; solid collision → movement block |
| **Enemy AI** | Bidirectional | Enemy positions → grid; solid collision → pathfinding |
| **Weapon System** | Inbound | Weapon shapes query grid for enemies |
| **Damage System** | Outbound | Collision events → damage application |
| **Loot & Pickup** | Outbound | Pickup proximity events → collection |
| **Breakable System** | Outbound | Projectile-breakable events → damage |
| **Collectible System** | Outbound | Hero-collectible events → collection |

## Formulas

### Grid Cell Calculation

```
cellX = floor(worldX / CELL_SIZE)
cellY = floor(worldY / CELL_SIZE)
cellIndex = cellY * GRID_WIDTH + cellX
```

### Circle-Circle Test

```
dx = a.x - b.x
dy = a.y - b.y
distSq = dx * dx + dy * dy
radiusSum = a.radius + b.radius
collision = distSq < radiusSum * radiusSum  // avoid sqrt
```

### Circle-Rectangle Test

```
closestX = clamp(circle.x, rect.left, rect.right)
closestY = clamp(circle.y, rect.top, rect.bottom)
dx = circle.x - closestX
dy = circle.y - closestY
distSq = dx * dx + dy * dy
collision = distSq < circle.radius * circle.radius
```

### Performance Budget

```
maxCollisionChecks = activePairs * averageEntitiesPerCell
```

At peak (80 enemies + 150 projectiles + 100 pickups + 20 obstacles = 350 entities):
- Average entities per cell: 350 / 2500 cells = 0.14 (very sparse)
- Per query: typically check 1-4 cells, each with 0-5 entities
- Total broadphase checks per frame: ~800 (all weapon queries + hero proximity)
- Total narrowphase tests per frame: ~200 (most broadphase candidates pass)
- Estimated time: ~0.5ms per frame

Well within the 2ms budget.

## Edge Cases

**Entity on cell boundary:** An entity whose shape overlaps a cell border is
registered in ALL overlapping cells. This ensures no missed collisions at
boundaries.

**Boss occupying multiple cells:** The boss (radius 1.5u, CELL_SIZE 4u) typically
occupies 1 cell. But at cell boundaries it may occupy up to 4. The grid handles
multi-cell registration.

**Maxed aura weapon covering many cells:** Vinyl Hum at max radius (~3.5u, with
Area Mult and Woodstock Spirit) covers a diameter of ~7u. This overlaps ~4 cells.
The query checks all 4 cells' enemy lists. At 80 enemies spread across 2500 cells,
each cell averages ~0.03 enemies. Even 4 cells = ~0.12 enemies per tick. Trivial.

**Enemy pile-up (no enemy-enemy collision):** Enemies can overlap each other
completely. This is standard for bullet heaven — it creates the "wall of enemies"
effect. If enemy-enemy collision were enabled, 80 enemies would generate 3,160
pair checks per frame, which is wasteful for no gameplay benefit.

**Projectile passing through enemy in one frame:** If a projectile moves faster
than an enemy's width in one frame, it could skip over the enemy. At max
projectile speed (~8 u/s with Stranger Danger T4) and dt = 0.016s: movement =
0.13u per frame. Enemy radius = 0.3u. No skip is possible. Even at 30fps
(0.033s dt): 0.26u < 0.3u. Safe.

For very fast projectiles (>15 u/s), implement **continuous collision** (raycast
from previous to current position). Flag in weapon config: `requiresContinuous: true`.

**Hero pushed into obstacle by knockback:** If a knockback ability pushes an enemy
into an obstacle, the enemy is stopped at the obstacle edge (solid collision
resolves after knockback movement).

**Collectible spawned inside obstacle:** The collectible spawn system must verify
spawn position is not inside an obstacle's bounding rect. If it is, offset to
nearest free position.

**Zero-radius entity:** Collision shapes with radius <= 0 are never queried and
never returned as collisions. This is a programming bug guard.

## Dependencies

### Upstream

| System | What it provides |
|--------|-----------------|
| Game Loop | Frame tick (COLLISION phase) |
| Object Pool | Entity lifecycle (register on acquire, deregister on release) |

### Downstream

| System | What it needs |
|--------|-------------|
| Damage System | Collision events for damage application |
| Hero System | Solid collision results for movement blocking |
| Enemy AI | Solid collision results for pathfinding |
| Weapon System | Query results for hit detection |
| Loot & Pickup | Proximity query for collection |
| Breakable System | Hit events for damage |
| Collectible System | Collection events |

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `CELL_SIZE` | 4.0u | 2.0-8.0u | Smaller = more cells, finer queries, more memory. Larger = fewer cells, coarser queries. Optimal is 2-4x largest common entity radius. |
| `HERO_INVINCIBILITY` | 0.5s | 0.2-1.0s | Contact damage cooldown. Shorter = more punishing. |
| `HERO_INVINCIBILITY_FLASH_RATE` | 10Hz | 5-20Hz | Alpha oscillation speed during invincibility. |
| Hero collision radius | 0.4u | 0.2-0.6u | Larger = easier to hit. Smaller = more forgiving. |
| Enemy collision radii | See table | ±30% | Affects how easily weapons hit enemies. |
| Pickup collection range | hero.pickupRange | See Hero stats | Magnet radius. |

## Acceptance Criteria

- [ ] Hero ↔ Enemy: contact damage triggers on overlap, not on near-miss
- [ ] Hero ↔ Enemy: 0.5s invincibility prevents rapid re-damage
- [ ] Hero ↔ Obstacle: hero stops and slides along walls (no pass-through)
- [ ] Enemy ↔ Obstacle: enemies navigate around obstacles (no pass-through)
- [ ] Player projectile ↔ Enemy: hits register when projectile visually touches enemy
- [ ] Player projectile ↔ Obstacle: projectiles pass through obstacles (by design)
- [ ] Enemy projectile ↔ Obstacle: enemy projectiles are destroyed on obstacle contact
- [ ] Enemy projectile ↔ Hero: damage and projectile destroyed
- [ ] Pickup collection: pickups collected when within hero.pickupRange
- [ ] Aura weapons: all enemies within aura radius take damage per tick
- [ ] Melee weapons: only enemies within the arc angle take damage
- [ ] Enemies do NOT collide with each other (overlap freely)
- [ ] No collision checks during PAUSED state
- [ ] Performance: collision phase completes in < 2ms with 350 entities
- [ ] No missed collisions at cell boundaries (multi-cell registration verified)
- [ ] No phantom hits on released/despawned entities
- [ ] Collectibles cannot spawn inside obstacles
- [ ] Visual: hero flashes during invincibility frames
