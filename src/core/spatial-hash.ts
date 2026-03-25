/**
 * Spatial Hash — broadphase collision detection via uniform grid.
 *
 * Divides the world into a grid of cells for O(1) neighbor lookups.
 * Supports circle-circle and circle-rectangle collision tests with
 * layer bitmask filtering.
 *
 * @see design/gdd/spatial-hash-collision.md
 */

/** Default cell size in world units */
const DEFAULT_CELL_SIZE = 4.0;

/** Collision layers as bitmask values */
export enum CollisionLayer {
  HERO = 0x01,
  ENEMY = 0x02,
  PLAYER_PROJECTILE = 0x04,
  ENEMY_PROJECTILE = 0x08,
  PICKUP = 0x10,
  OBSTACLE = 0x20,
  BREAKABLE = 0x40,
  COLLECTIBLE = 0x80,
}

/** Collision shape types */
export enum ShapeType {
  CIRCLE = 'CIRCLE',
  RECTANGLE = 'RECTANGLE',
}

/** Circle collision shape */
export interface ICircleShape {
  readonly type: ShapeType.CIRCLE;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly radius: number;
}

/** Rectangle collision shape */
export interface IRectShape {
  readonly type: ShapeType.RECTANGLE;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
}

/** Union collision shape type */
export type CollisionShape = ICircleShape | IRectShape;

/** Entity that can be registered in the spatial hash */
export interface ISpatialEntity {
  /** World X position */
  worldX: number;
  /** World Y position */
  worldY: number;
  /** Collision shape relative to position */
  collisionShape: CollisionShape;
  /** Collision layer bitmask */
  collisionLayer: CollisionLayer;
  /** Whether this entity is currently active */
  active: boolean;
  /** Unique entity ID for deduplication */
  entityId: number;
}

/** Result of a collision query */
export interface ICollisionResult {
  readonly entity: ISpatialEntity;
  readonly penetrationX: number;
  readonly penetrationY: number;
}

/** Auto-incrementing entity ID counter */
let nextEntityId = 0;

/** Generate a unique entity ID */
export function generateEntityId(): number {
  return nextEntityId++;
}

/**
 * Spatial Hash Grid for broadphase collision detection.
 *
 * Entities register in every cell their shape overlaps.
 * Queries return candidate entities filtered by layer bitmask,
 * then narrowphase shape tests confirm collisions.
 */
export class SpatialHash {
  private _cellSize: number;
  private _inverseCellSize: number;
  private _cells: Map<number, ISpatialEntity[]> = new Map();
  private _entityCells: Map<number, number[]> = new Map();
  private _gridWidth: number;

  /**
   * @param worldWidth - World width in units (for grid width calculation)
   * @param cellSize - Cell size in world units
   */
  constructor(worldWidth: number, cellSize: number = DEFAULT_CELL_SIZE) {
    this._cellSize = cellSize;
    this._inverseCellSize = 1 / cellSize;
    this._gridWidth = Math.ceil(worldWidth / cellSize);
  }

  /** Cell size in world units */
  get cellSize(): number {
    return this._cellSize;
  }

  /** Clear all cells */
  clear(): void {
    this._cells.clear();
    this._entityCells.clear();
  }

  /**
   * Insert an entity into the grid.
   * Registers in all cells the entity's shape overlaps.
   */
  insert(entity: ISpatialEntity): void {
    if (!entity.active) return;

    const cellIndices = this._getCellsForEntity(entity);
    this._entityCells.set(entity.entityId, cellIndices);

    for (const cellIndex of cellIndices) {
      let cell = this._cells.get(cellIndex);
      if (!cell) {
        cell = [];
        this._cells.set(cellIndex, cell);
      }
      cell.push(entity);
    }
  }

  /**
   * Remove an entity from the grid.
   */
  remove(entity: ISpatialEntity): void {
    const cellIndices = this._entityCells.get(entity.entityId);
    if (!cellIndices) return;

    for (const cellIndex of cellIndices) {
      const cell = this._cells.get(cellIndex);
      if (cell) {
        const idx = cell.indexOf(entity);
        if (idx !== -1) {
          // Swap-remove for O(1)
          cell[idx] = cell[cell.length - 1]!;
          cell.pop();
        }
      }
    }

    this._entityCells.delete(entity.entityId);
  }

  /**
   * Query the grid for entities colliding with a shape.
   *
   * @param x - World X position of the query
   * @param y - World Y position of the query
   * @param shape - Collision shape to test
   * @param layerMask - Bitmask of layers to check against
   * @param exclude - Optional entity to exclude (e.g., self)
   * @returns Array of collision results with penetration vectors
   */
  query(
    x: number,
    y: number,
    shape: CollisionShape,
    layerMask: number,
    exclude?: ISpatialEntity
  ): ICollisionResult[] {
    const results: ICollisionResult[] = [];
    const checked = new Set<number>();

    const cellIndices = this._getCellsForShape(x, y, shape);

    for (const cellIndex of cellIndices) {
      const cell = this._cells.get(cellIndex);
      if (!cell) continue;

      for (const entity of cell) {
        // Skip if already checked, not active, or excluded
        if (checked.has(entity.entityId)) continue;
        if (!entity.active) continue;
        if (exclude && entity.entityId === exclude.entityId) continue;
        if ((entity.collisionLayer & layerMask) === 0) continue;

        checked.add(entity.entityId);

        // Narrowphase collision test
        const result = this._testCollision(x, y, shape, entity);
        if (result) {
          results.push(result);
        }
      }
    }

    return results;
  }

  /**
   * Rebuild the entire grid from a list of entities.
   * More efficient than individual insert/remove when all entities move.
   */
  rebuild(entities: ISpatialEntity[]): void {
    this.clear();
    for (const entity of entities) {
      if (entity.active) {
        this.insert(entity);
      }
    }
  }

  /** Get cell indices that an entity's shape overlaps */
  private _getCellsForEntity(entity: ISpatialEntity): number[] {
    return this._getCellsForShape(
      entity.worldX,
      entity.worldY,
      entity.collisionShape
    );
  }

  /** Get cell indices that a shape at a position overlaps */
  private _getCellsForShape(
    x: number,
    y: number,
    shape: CollisionShape
  ): number[] {
    let minX: number, minY: number, maxX: number, maxY: number;

    if (shape.type === ShapeType.CIRCLE) {
      const cx = x + shape.offsetX;
      const cy = y + shape.offsetY;
      minX = Math.floor((cx - shape.radius) * this._inverseCellSize);
      minY = Math.floor((cy - shape.radius) * this._inverseCellSize);
      maxX = Math.floor((cx + shape.radius) * this._inverseCellSize);
      maxY = Math.floor((cy + shape.radius) * this._inverseCellSize);
    } else {
      const cx = x + shape.offsetX;
      const cy = y + shape.offsetY;
      const hw = shape.width / 2;
      const hh = shape.height / 2;
      minX = Math.floor((cx - hw) * this._inverseCellSize);
      minY = Math.floor((cy - hh) * this._inverseCellSize);
      maxX = Math.floor((cx + hw) * this._inverseCellSize);
      maxY = Math.floor((cy + hh) * this._inverseCellSize);
    }

    const cells: number[] = [];
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        cells.push(cy * this._gridWidth + cx);
      }
    }
    return cells;
  }

  /** Narrowphase collision test between query shape and entity */
  private _testCollision(
    qx: number,
    qy: number,
    queryShape: CollisionShape,
    entity: ISpatialEntity
  ): ICollisionResult | null {
    const eShape = entity.collisionShape;

    if (queryShape.type === ShapeType.CIRCLE && eShape.type === ShapeType.CIRCLE) {
      return this._circleCircle(
        qx + queryShape.offsetX,
        qy + queryShape.offsetY,
        queryShape.radius,
        entity.worldX + eShape.offsetX,
        entity.worldY + eShape.offsetY,
        eShape.radius,
        entity
      );
    }

    if (queryShape.type === ShapeType.CIRCLE && eShape.type === ShapeType.RECTANGLE) {
      return this._circleRect(
        qx + queryShape.offsetX,
        qy + queryShape.offsetY,
        queryShape.radius,
        entity.worldX + eShape.offsetX,
        entity.worldY + eShape.offsetY,
        eShape.width,
        eShape.height,
        entity
      );
    }

    if (queryShape.type === ShapeType.RECTANGLE && eShape.type === ShapeType.CIRCLE) {
      const result = this._circleRect(
        entity.worldX + eShape.offsetX,
        entity.worldY + eShape.offsetY,
        eShape.radius,
        qx + queryShape.offsetX,
        qy + queryShape.offsetY,
        queryShape.width,
        queryShape.height,
        entity
      );
      // Reverse penetration direction
      if (result) {
        return {
          entity: result.entity,
          penetrationX: -result.penetrationX,
          penetrationY: -result.penetrationY,
        };
      }
      return null;
    }

    // rect-rect not needed for this game
    return null;
  }

  /** Circle-circle collision test (avoids sqrt) */
  private _circleCircle(
    ax: number,
    ay: number,
    ar: number,
    bx: number,
    by: number,
    br: number,
    entity: ISpatialEntity
  ): ICollisionResult | null {
    const dx = ax - bx;
    const dy = ay - by;
    const distSq = dx * dx + dy * dy;
    const radiusSum = ar + br;

    if (distSq >= radiusSum * radiusSum) return null;

    const dist = Math.sqrt(distSq);
    const penetration = radiusSum - dist;

    if (dist === 0) {
      // Overlapping exactly — push along arbitrary axis
      return { entity, penetrationX: penetration, penetrationY: 0 };
    }

    return {
      entity,
      penetrationX: (dx / dist) * penetration,
      penetrationY: (dy / dist) * penetration,
    };
  }

  /** Circle-rectangle collision test */
  private _circleRect(
    cx: number,
    cy: number,
    cr: number,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    entity: ISpatialEntity
  ): ICollisionResult | null {
    const hw = rw / 2;
    const hh = rh / 2;
    const left = rx - hw;
    const right = rx + hw;
    const top = ry - hh;
    const bottom = ry + hh;

    // Find closest point on rect to circle center
    const closestX = Math.max(left, Math.min(cx, right));
    const closestY = Math.max(top, Math.min(cy, bottom));

    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= cr * cr) return null;

    const dist = Math.sqrt(distSq);
    const penetration = cr - dist;

    if (dist === 0) {
      // Circle center is inside rect — push along shortest axis
      const overlapLeft = cx - left;
      const overlapRight = right - cx;
      const overlapTop = cy - top;
      const overlapBottom = bottom - cy;
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      if (minOverlap === overlapLeft) return { entity, penetrationX: -(overlapLeft + cr), penetrationY: 0 };
      if (minOverlap === overlapRight) return { entity, penetrationX: overlapRight + cr, penetrationY: 0 };
      if (minOverlap === overlapTop) return { entity, penetrationX: 0, penetrationY: -(overlapTop + cr) };
      return { entity, penetrationX: 0, penetrationY: overlapBottom + cr };
    }

    return {
      entity,
      penetrationX: (dx / dist) * penetration,
      penetrationY: (dy / dist) * penetration,
    };
  }
}
