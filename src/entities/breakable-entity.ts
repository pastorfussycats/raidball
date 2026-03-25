/**
 * Breakable Entity — destructible objects that drop loot.
 *
 * Hit by player projectiles/weapons to destroy. Each breakable
 * type has an HP value and a loot table.
 *
 * @see design/gdd/level-environments.md (Breakables section)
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

/** Breakable type */
export enum BreakableType {
  MAILBOX = 'MAILBOX',
  FLAMINGO = 'FLAMINGO',
  GRILL = 'GRILL',
  SHED = 'SHED',
}

/** Breakable config */
export interface IBreakableConfig {
  readonly type: BreakableType;
  readonly maxHP: number;
  readonly goldMin: number;
  readonly goldMax: number;
  readonly foodChance: number;
  readonly boosterChance: number;
}

/** Breakable configs by type */
export const BREAKABLE_CONFIGS: Record<BreakableType, IBreakableConfig> = {
  [BreakableType.MAILBOX]: { type: BreakableType.MAILBOX, maxHP: 1, goldMin: 10, goldMax: 30, foodChance: 0, boosterChance: 0 },
  [BreakableType.FLAMINGO]: { type: BreakableType.FLAMINGO, maxHP: 1, goldMin: 10, goldMax: 20, foodChance: 0.15, boosterChance: 0 },
  [BreakableType.GRILL]: { type: BreakableType.GRILL, maxHP: 3, goldMin: 30, goldMax: 60, foodChance: 1.0, boosterChance: 0 },
  [BreakableType.SHED]: { type: BreakableType.SHED, maxHP: 5, goldMin: 50, goldMax: 100, foodChance: 0.3, boosterChance: 0.15 },
};

/** Colors for breakable types */
const BREAKABLE_COLORS: Record<BreakableType, { body: number; accent: number }> = {
  [BreakableType.MAILBOX]: { body: 0x4466aa, accent: 0xcccccc },
  [BreakableType.FLAMINGO]: { body: 0xff66aa, accent: 0xff88cc },
  [BreakableType.GRILL]: { body: 0x333333, accent: 0xff6633 },
  [BreakableType.SHED]: { body: 0x8b6b3a, accent: 0x664422 },
};

/**
 * Breakable entity — destructible environment object.
 */
export class BreakableEntity implements ISpatialEntity {
  worldX: number;
  worldY: number;
  active = true;
  entityId: number;

  breakableType: BreakableType;
  currentHP: number;
  maxHP: number;
  config: IBreakableConfig;

  collisionShape: CollisionShape;
  collisionLayer = CollisionLayer.BREAKABLE;

  private _container: Container;
  private _bodyGraphic: Graphics;
  private _zOffset: number;

  constructor(
    type: BreakableType,
    x: number,
    y: number,
  ) {
    this.worldX = x;
    this.worldY = y;
    this.entityId = generateEntityId();
    this.breakableType = type;
    this.config = BREAKABLE_CONFIGS[type];
    this.maxHP = this.config.maxHP;
    this.currentHP = this.maxHP;

    // Size based on type
    const sizes: Record<BreakableType, { w: number; h: number; vh: number; z: number }> = {
      [BreakableType.MAILBOX]: { w: 0.3, h: 0.3, vh: 12, z: 5 },
      [BreakableType.FLAMINGO]: { w: 0.2, h: 0.2, vh: 14, z: 5 },
      [BreakableType.GRILL]: { w: 0.5, h: 0.5, vh: 10, z: 5 },
      [BreakableType.SHED]: { w: 1.2, h: 1.0, vh: 24, z: 10 },
    };
    const size = sizes[type];
    this._zOffset = size.z;

    this.collisionShape = {
      type: ShapeType.RECTANGLE,
      offsetX: 0,
      offsetY: 0,
      width: size.w,
      height: size.h,
    };

    this._container = new Container();
    this._container.label = `breakable-${type}`;

    this._bodyGraphic = new Graphics();
    this._drawBreakable(type, size.w, size.h, size.vh);
    this._container.addChild(this._bodyGraphic);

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

  /** Whether this breakable is destroyed */
  get destroyed(): boolean {
    return this.currentHP <= 0;
  }

  /**
   * Take damage. Returns true if destroyed.
   */
  takeDamage(amount: number): boolean {
    if (this.currentHP <= 0) return true;
    this.currentHP -= amount;

    // Visual shake on hit
    this._container.position.x += (Math.random() - 0.5) * 3;

    if (this.currentHP <= 0) {
      return true;
    }
    return false;
  }

  /** Draw the breakable visual based on type */
  private _drawBreakable(type: BreakableType, w: number, h: number, vh: number): void {
    const g = this._bodyGraphic;
    const colors = BREAKABLE_COLORS[type];
    const hw = (w * TILE_WIDTH) / 2;
    const hh = (h * TILE_HEIGHT) / 2;

    switch (type) {
      case BreakableType.MAILBOX: {
        // Small box on a post
        g.rect(-3, -vh - 4, 6, 6);
        g.fill({ color: colors.body });
        g.rect(-1, -vh + 2, 2, vh - 2);
        g.fill({ color: colors.accent });
        // Shadow
        g.ellipse(0, 0, 4, 2);
        g.fill({ color: 0x000000, alpha: 0.15 });
        break;
      }
      case BreakableType.FLAMINGO: {
        // Pink flamingo shape — tall thin on stick legs
        g.circle(0, -vh, 4);
        g.fill({ color: colors.body });
        // Neck
        g.moveTo(0, -vh + 4);
        g.lineTo(-1, -4);
        g.stroke({ color: colors.body, width: 2 });
        // Legs
        g.moveTo(-1, -4);
        g.lineTo(-2, 0);
        g.stroke({ color: 0x222222, width: 1 });
        g.moveTo(-1, -4);
        g.lineTo(1, 0);
        g.stroke({ color: 0x222222, width: 1 });
        // Shadow
        g.ellipse(0, 0, 3, 1.5);
        g.fill({ color: 0x000000, alpha: 0.12 });
        break;
      }
      case BreakableType.GRILL: {
        // Iso box grill with glow
        const projHW = hw * 0.8;
        const projHH = hh * 0.8;
        // Top (grill surface)
        g.ellipse(0, -vh, projHW + 2, projHH + 1);
        g.fill({ color: colors.accent, alpha: 0.6 });
        // Body (cylinder-ish)
        g.ellipse(0, -vh, projHW, projHH);
        g.fill({ color: colors.body });
        g.rect(-projHW, -vh, projHW * 2, vh);
        g.fill({ color: colors.body });
        // Legs
        g.moveTo(-projHW + 2, 0);
        g.lineTo(-projHW + 1, -2);
        g.stroke({ color: 0x444444, width: 1.5 });
        g.moveTo(projHW - 2, 0);
        g.lineTo(projHW - 1, -2);
        g.stroke({ color: 0x444444, width: 1.5 });
        // Shadow
        g.ellipse(0, 1, projHW + 3, projHH + 1.5);
        g.fill({ color: 0x000000, alpha: 0.15 });
        break;
      }
      case BreakableType.SHED: {
        // Isometric mini building
        const sHW = hw * 0.7;
        const sHH = hh * 0.7;
        // Front face
        g.rect(-sHW, -vh, sHW * 2, vh);
        g.fill({ color: colors.body });
        // Roof (triangle on top)
        g.poly([
          { x: -sHW - 2, y: -vh },
          { x: 0, y: -vh - 8 },
          { x: sHW + 2, y: -vh },
        ]);
        g.fill({ color: colors.accent });
        // Side face (darker)
        g.poly([
          { x: sHW, y: -vh },
          { x: sHW + sHH, y: -vh + sHH },
          { x: sHW + sHH, y: sHH },
          { x: sHW, y: 0 },
        ]);
        g.fill({ color: darken(colors.body, 0.65) });
        // Door
        g.rect(-2, -8, 4, 8);
        g.fill({ color: darken(colors.body, 0.4) });
        // Shadow
        g.ellipse(2, 2, sHW + 4, sHH + 2);
        g.fill({ color: 0x000000, alpha: 0.15 });
        break;
      }
    }
  }
}

/** Darken a hex color */
function darken(color: number, factor: number): number {
  const r = Math.floor(((color >> 16) & 0xff) * factor);
  const g = Math.floor(((color >> 8) & 0xff) * factor);
  const b = Math.floor((color & 0xff) * factor);
  return (r << 16) | (g << 8) | b;
}
