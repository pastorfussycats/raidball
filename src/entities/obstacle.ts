/**
 * Obstacle Entity — static collidable objects in the level.
 *
 * Obstacles block hero and enemy movement. They are registered
 * in the spatial hash and depth-sorted in the entity layer.
 *
 * Box rendering uses proper isometric projection of each 3D corner
 * through the world-to-screen transform, so boxes of any world
 * dimensions look correct in the isometric view.
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen, TILE_WIDTH, TILE_HEIGHT } from '../core/isometric-renderer.js';
import {
  CollisionLayer,
  ShapeType,
  generateEntityId,
  type ISpatialEntity,
  type CollisionShape,
} from '../core/spatial-hash.js';

/**
 * Project a local world-space offset to screen-space offset.
 * This is the isometric projection for a delta, not an absolute position.
 */
function projectOffset(dwx: number, dwy: number): { x: number; y: number } {
  return {
    x: (dwx - dwy) * (TILE_WIDTH / 2),
    y: (dwx + dwy) * (TILE_HEIGHT / 2),
  };
}

/**
 * Static obstacle entity with properly projected isometric box.
 */
export class Obstacle implements ISpatialEntity {
  worldX: number;
  worldY: number;
  collisionShape: CollisionShape;
  collisionLayer = CollisionLayer.OBSTACLE;
  active = true;
  entityId: number;

  private _container: Container;
  private _zOffset: number;

  /**
   * @param x - World X position (center of box base)
   * @param y - World Y position (center of box base)
   * @param width - Collision width in world units (along world X axis)
   * @param height - Collision height in world units (along world Y axis)
   * @param visualHeight - Visual height in pixels (how tall the box rises)
   * @param color - Base fill color
   * @param zOffset - Depth sort offset
   */
  constructor(
    x: number,
    y: number,
    width: number,
    height: number,
    visualHeight: number,
    color: number,
    zOffset = 10
  ) {
    this.worldX = x;
    this.worldY = y;
    this.entityId = generateEntityId();
    this._zOffset = zOffset;

    this.collisionShape = {
      type: ShapeType.RECTANGLE,
      offsetX: 0,
      offsetY: 0,
      width,
      height,
    };

    this._container = new Container();
    this._container.label = `obstacle-${this.entityId}`;

    const g = new Graphics();
    const hw = width / 2;
    const hh = height / 2;

    // Project the 4 corners of the box base from world-space offsets
    // to screen-space offsets (relative to the obstacle's screen position).
    //
    // World-space corners (relative to center):
    //   back  = (-hw, -hh)  — farthest from camera
    //   right = (+hw, -hh)  — right side
    //   front = (+hw, +hh)  — nearest to camera
    //   left  = (-hw, +hh)  — left side
    const back  = projectOffset(-hw, -hh);
    const right = projectOffset( hw, -hh);
    const front = projectOffset( hw,  hh);
    const left  = projectOffset(-hw,  hh);

    // Top face (same corners, shifted up by visualHeight)
    g.poly([
      { x: back.x,  y: back.y  - visualHeight },
      { x: right.x, y: right.y - visualHeight },
      { x: front.x, y: front.y - visualHeight },
      { x: left.x,  y: left.y  - visualHeight },
    ]);
    g.fill({ color, alpha: 0.9 });

    // Right face (right edge of box — connects top-right→top-front→bottom-front→bottom-right)
    g.poly([
      { x: right.x, y: right.y - visualHeight },
      { x: front.x, y: front.y - visualHeight },
      { x: front.x, y: front.y },
      { x: right.x, y: right.y },
    ]);
    g.fill({ color: darken(color, 0.7), alpha: 0.9 });

    // Left face (left edge of box — connects top-front→top-left→bottom-left→bottom-front)
    g.poly([
      { x: front.x, y: front.y - visualHeight },
      { x: left.x,  y: left.y  - visualHeight },
      { x: left.x,  y: left.y },
      { x: front.x, y: front.y },
    ]);
    g.fill({ color: darken(color, 0.5), alpha: 0.9 });

    this._container.addChild(g);

    // Position container at obstacle's screen position
    const screen = worldToScreen(x, y);
    this._container.position.set(screen.x, screen.y);
  }

  /** PixiJS display container */
  get displayContainer(): Container {
    return this._container;
  }

  /** Depth sort offset */
  get zOffset(): number {
    return this._zOffset;
  }
}

/** Darken a hex color by a factor (0–1) */
function darken(color: number, factor: number): number {
  const r = Math.floor(((color >> 16) & 0xff) * factor);
  const g = Math.floor(((color >> 8) & 0xff) * factor);
  const b = Math.floor((color & 0xff) * factor);
  return (r << 16) | (g << 8) | b;
}
