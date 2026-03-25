/**
 * Isometric Renderer — transforms 2D grid to pseudo-3D world.
 *
 * Handles tile rendering, depth-sorted sprite ordering, and
 * world↔screen coordinate projection. Diamond tiles with 2:1 ratio.
 *
 * @see design/gdd/isometric-renderer.md
 */
import { Container, Sprite, Graphics, Texture } from 'pixi.js';

/** Tile dimensions in pixels (2:1 diamond ratio) */
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

/** Depth sort precision multiplier */
const DEPTH_PRECISION = 1000;

/**
 * Convert world coordinates to screen (isometric) coordinates.
 */
export function worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
  return {
    x: (worldX - worldY) * (TILE_WIDTH / 2),
    y: (worldX + worldY) * (TILE_HEIGHT / 2),
  };
}

/**
 * Convert screen coordinates to world coordinates.
 */
export function screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;
  return {
    x: (screenX / halfW + screenY / halfH) / 2,
    y: (screenY / halfH - screenX / halfW) / 2,
  };
}

/**
 * Calculate depth sort key for an entity.
 * Higher worldY = further back = lower sort key = rendered first.
 */
export function depthKey(worldX: number, worldY: number, mapWidth: number, zOffset = 0): number {
  return (worldY * mapWidth + worldX) * DEPTH_PRECISION + zOffset;
}

/**
 * Render layer indices (back to front).
 */
export enum RenderLayer {
  SKY = 0,
  BACKGROUND_DETAIL = 1,
  GROUND_TILES = 2,
  GROUND_DECALS = 3,
  ENTITIES = 4,
  OVERHEAD = 5,
  ATMOSPHERIC_FX = 6,
}

/** Tile type for the tilemap */
export enum TileType {
  EMPTY = 0,
  GROUND = 1,
  ROAD = 2,
  PARKING = 3,     // Grey concrete parking lot
  WHITE_FLOOR = 4, // White/cream indoor floor
  CARPET = 5,      // Tan carpet (office)
  VOID = 6,        // Dark digital void (Gen Z)
}

/**
 * Isometric Tilemap — renders a grid of diamond tiles with viewport culling.
 */
export class IsometricTilemap {
  private _mapWidth: number;
  private _mapHeight: number;
  private _tiles: TileType[];
  private _container: Container;
  private _tileSprites: Map<number, Graphics> = new Map();

  constructor(mapWidth: number, mapHeight: number) {
    this._mapWidth = mapWidth;
    this._mapHeight = mapHeight;
    this._tiles = new Array(mapWidth * mapHeight).fill(TileType.GROUND);
    this._container = new Container();
    this._container.label = 'tilemap';
  }

  /** Map width in tiles */
  get mapWidth(): number {
    return this._mapWidth;
  }

  /** Map height in tiles */
  get mapHeight(): number {
    return this._mapHeight;
  }

  /** PixiJS container for the tilemap */
  get container(): Container {
    return this._container;
  }

  /** Set a tile at the given coordinates */
  setTile(x: number, y: number, type: TileType): void {
    if (x < 0 || x >= this._mapWidth || y < 0 || y >= this._mapHeight) return;
    this._tiles[y * this._mapWidth + x] = type;
  }

  /** Get a tile at the given coordinates */
  getTile(x: number, y: number): TileType {
    if (x < 0 || x >= this._mapWidth || y < 0 || y >= this._mapHeight) return TileType.EMPTY;
    return this._tiles[y * this._mapWidth + x] ?? TileType.EMPTY;
  }

  /**
   * Render only tiles visible in the viewport.
   *
   * @param viewLeft - Left edge of viewport in world X
   * @param viewTop - Top edge of viewport in world Y
   * @param viewRight - Right edge of viewport in world X
   * @param viewBottom - Bottom edge of viewport in world Y
   */
  renderViewport(
    viewLeft: number,
    viewTop: number,
    viewRight: number,
    viewBottom: number
  ): void {
    // Add 1-tile border for smooth scrolling
    const minX = Math.max(0, Math.floor(viewLeft) - 1);
    const minY = Math.max(0, Math.floor(viewTop) - 1);
    const maxX = Math.min(this._mapWidth - 1, Math.ceil(viewRight) + 1);
    const maxY = Math.min(this._mapHeight - 1, Math.ceil(viewBottom) + 1);

    // Track which tiles we need this frame
    const neededTiles = new Set<number>();

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tileType = this._tiles[y * this._mapWidth + x] ?? TileType.EMPTY;
        if (tileType === TileType.EMPTY) continue;

        const key = y * this._mapWidth + x;
        neededTiles.add(key);

        if (!this._tileSprites.has(key)) {
          const screen = worldToScreen(x, y);
          const g = new Graphics();
          this._drawDiamond(g, tileType);
          g.position.set(screen.x, screen.y);
          this._container.addChild(g);
          this._tileSprites.set(key, g);
        }
      }
    }

    // Remove tiles no longer visible
    for (const [key, sprite] of this._tileSprites) {
      if (!neededTiles.has(key)) {
        this._container.removeChild(sprite);
        sprite.destroy();
        this._tileSprites.delete(key);
      }
    }
  }

  /** Draw a diamond tile shape with subtle color variation */
  private _drawDiamond(g: Graphics, tileType: TileType): void {
    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;

    // Subtle random variation for organic feel
    const variation = (Math.random() - 0.5) * 0.06;

    let fillColor: number;
    let strokeColor: number;
    let strokeAlpha: number;

    switch (tileType) {
      case TileType.ROAD:
        fillColor = this._varyColor(0x7a7a6a, variation * 0.5);
        strokeColor = 0x5a5a4a;
        strokeAlpha = 0.15;
        break;
      case TileType.PARKING:
        fillColor = this._varyColor(0x888880, variation * 0.3);
        strokeColor = 0x666660;
        strokeAlpha = 0.12;
        break;
      case TileType.WHITE_FLOOR:
        // Strip mall: dark gray/charcoal tiled walkway
        fillColor = this._varyColor(0x3a3a38, variation * 0.2);
        strokeColor = 0x2a2a28;
        strokeAlpha = 0.15;
        break;
      case TileType.CARPET:
        // Open office: dark corporate gray carpet
        fillColor = this._varyColor(0x404048, variation * 0.3);
        strokeColor = 0x353540;
        strokeAlpha = 0.1;
        break;
      case TileType.VOID:
        fillColor = this._varyColor(0x1a1030, variation * 0.5);
        strokeColor = 0x2a1848;
        strokeAlpha = 0.2;
        break;
      case TileType.GROUND:
      default:
        fillColor = this._varyColor(0x5a8a2e, variation);
        strokeColor = 0x4a7520;
        strokeAlpha = 0.1;
        break;
    }

    // Base tile diamond
    g.poly([
      { x: 0, y: -hh },
      { x: hw, y: 0 },
      { x: 0, y: hh },
      { x: -hw, y: 0 },
    ]);
    g.fill({ color: fillColor, alpha: 1 });
    g.stroke({ color: strokeColor, width: 1, alpha: strokeAlpha });

    // Tile-specific details
    if (tileType === TileType.GROUND) {
      // Random grass tufts for organic feel
      if (Math.random() < 0.3) {
        const gx = (Math.random() - 0.5) * hw * 0.6;
        const gy = (Math.random() - 0.5) * hh * 0.6;
        g.circle(gx, gy, 1);
        g.fill({ color: this._varyColor(0x4a7a22, Math.random() * 0.1), alpha: 0.3 });
      }
    } else if (tileType === TileType.ROAD) {
      if (Math.random() < 0.25) {
        g.rect(-2, -1, 4, 2);
        g.fill({ color: 0xaaaa88, alpha: 0.15 });
      }
    } else if (tileType === TileType.PARKING) {
      // Parking space lines
      if (Math.random() < 0.3) {
        g.rect(-hw * 0.3, -1, hw * 0.6, 1);
        g.fill({ color: 0xffffee, alpha: 0.12 });
      }
    } else if (tileType === TileType.WHITE_FLOOR) {
      // Strip mall floor — dark tile joints
      if (Math.random() < 0.15) {
        g.moveTo(-hw * 0.4, 0);
        g.lineTo(hw * 0.4, 0);
        g.stroke({ color: 0x222222, width: 0.5, alpha: 0.25 });
      }
    } else if (tileType === TileType.CARPET) {
      // Dark office carpet texture flecks
      if (Math.random() < 0.2) {
        g.circle((Math.random() - 0.5) * hw * 0.5, (Math.random() - 0.5) * hh * 0.5, 0.5);
        g.fill({ color: 0x4a4a55, alpha: 0.2 });
      }
    } else if (tileType === TileType.VOID) {
      // Digital void — glowing pixel dots
      if (Math.random() < 0.15) {
        const vx = (Math.random() - 0.5) * hw * 0.7;
        const vy = (Math.random() - 0.5) * hh * 0.7;
        g.circle(vx, vy, 0.8);
        g.fill({ color: Math.random() < 0.5 ? 0x6644aa : 0x4488cc, alpha: 0.3 });
      }
    }
  }

  /** Apply subtle color variation for organic tile feel */
  private _varyColor(base: number, variation: number): number {
    const r = Math.max(0, Math.min(255, ((base >> 16) & 0xff) + Math.floor(variation * 255)));
    const gc = Math.max(0, Math.min(255, ((base >> 8) & 0xff) + Math.floor(variation * 255)));
    const b = Math.max(0, Math.min(255, (base & 0xff) + Math.floor(variation * 255)));
    return (r << 16) | (gc << 8) | b;
  }
}

/**
 * Depth-sorted entity layer — sorts children by Y position every frame.
 */
export class EntityLayer {
  private _container: Container;
  private _mapWidth: number;

  constructor(mapWidth: number) {
    this._container = new Container();
    this._container.label = 'entities';
    this._container.sortableChildren = true;
    this._mapWidth = mapWidth;
  }

  /** PixiJS container */
  get container(): Container {
    return this._container;
  }

  /**
   * Update the sort key for an entity's sprite.
   */
  updateDepth(sprite: Container, worldX: number, worldY: number, zOffset = 0): void {
    sprite.zIndex = depthKey(worldX, worldY, this._mapWidth, zOffset);
  }

  /**
   * Sort all children by depth key. Call once per frame.
   */
  sort(): void {
    this._container.sortChildren();
  }
}
