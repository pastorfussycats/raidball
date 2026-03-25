/**
 * Projectile Entity — poolable bullet fired by projectile weapons.
 *
 * Travels in a straight line, collides with enemies via spatial hash,
 * and despawns when it leaves the viewport or hits its pierce limit.
 *
 * @see design/gdd/weapon-system.md (PROJECTILE_GUN archetype)
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen } from '../core/isometric-renderer.js';
import {
  CollisionLayer,
  ShapeType,
  generateEntityId,
  type ISpatialEntity,
  type CollisionShape,
} from '../core/spatial-hash.js';
import type { IPoolable } from '../core/object-pool.js';

/** Projectile collision radius */
const PROJECTILE_RADIUS = 0.15;

/** Max travel distance before despawn (world units) */
const MAX_TRAVEL_DISTANCE = 20;

/**
 * Projectile entity — poolable, moves in a straight line.
 */
export class ProjectileEntity implements IPoolable, ISpatialEntity {
  active = false;

  worldX = 0;
  worldY = 0;

  /** Velocity in world units per second */
  velX = 0;
  velY = 0;

  /** Damage this projectile deals */
  damage = 5;

  /** How many enemies this projectile can pierce (0 = destroys on first hit) */
  pierceRemaining = 0;

  /** Track which enemies were already hit (prevent double-hit per pierce) */
  hitEnemies: Set<number> = new Set();

  /** Distance traveled (for despawn check) */
  private _distanceTraveled = 0;

  /** Boomerang behavior — returns to hero after reaching max distance */
  returning = false;
  private _isBoomerang = false;
  private _heroRefX = 0;
  private _heroRefY = 0;
  private _maxOutDistance = 8;

  // Spatial hash
  collisionShape: CollisionShape = {
    type: ShapeType.CIRCLE,
    offsetX: 0,
    offsetY: 0,
    radius: PROJECTILE_RADIUS,
  };
  collisionLayer = CollisionLayer.PLAYER_PROJECTILE;
  entityId: number;

  // Visuals
  private _container: Container;
  private _graphic: Graphics;

  constructor() {
    this.entityId = generateEntityId();
    this._container = new Container();
    this._container.label = 'projectile';

    this._graphic = new Graphics();
    // Elongated bullet shape with glow
    this._graphic.ellipse(0, -3, 2, 3.5);
    this._graphic.fill({ color: 0xffaa33 });
    this._graphic.ellipse(0, -3, 1, 2);
    this._graphic.fill({ color: 0xffdd88, alpha: 0.6 });
    this._container.addChild(this._graphic);
  }

  /** PixiJS display container */
  get displayContainer(): Container {
    return this._container;
  }

  /** Whether this projectile should be despawned */
  get shouldDespawn(): boolean {
    if (this._isBoomerang && this.returning) {
      // Despawn when boomerang returns close to hero
      const dx = this.worldX - this._heroRefX;
      const dy = this.worldY - this._heroRefY;
      return (dx * dx + dy * dy) < 1.0; // Within 1u of hero
    }
    if (this._isBoomerang) return false; // Don't despawn while outgoing
    return this._distanceTraveled >= MAX_TRAVEL_DISTANCE;
  }

  // --- IPoolable ---

  onSpawn(): void {
    this._container.visible = true;
    this._distanceTraveled = 0;
    this.hitEnemies.clear();
  }

  onDespawn(): void {
    this._container.visible = false;
  }

  reset(): void {
    this.worldX = 0;
    this.worldY = 0;
    this.velX = 0;
    this.velY = 0;
    this.damage = 5;
    this.pierceRemaining = 0;
    this._distanceTraveled = 0;
    this.hitEnemies.clear();
  }

  /**
   * Configure this projectile after acquiring from pool.
   */
  configure(
    x: number, y: number,
    dirX: number, dirY: number,
    speed: number,
    damage: number,
    pierce = 0,
    color = 0xffaa33,
    style: 'bullet' | 'burst' | 'tape' | 'heavy' | 'zone' = 'bullet',
    boomerang = false
  ): void {
    this.worldX = x;
    this.worldY = y;
    this.velX = dirX * speed;
    this.velY = dirY * speed;
    this.damage = damage;
    this.pierceRemaining = pierce;
    this._isBoomerang = boomerang;
    this.returning = false;
    this._heroRefX = x;
    this._heroRefY = y;

    const g = this._graphic;
    g.clear();

    switch (style) {
      case 'burst':
        // Small rapid pellets (Modem / Dial-Up style)
        g.circle(0, -3, 2);
        g.fill({ color });
        g.circle(0, -3, 1);
        g.fill({ color: 0xffffff, alpha: 0.4 });
        break;
      case 'tape':
        // Square cassette tape shape (Cassette Tape boomerang)
        g.rect(-3, -6, 6, 5);
        g.fill({ color });
        g.rect(-2, -5, 4, 3);
        g.fill({ color: 0x000000, alpha: 0.3 });
        break;
      case 'heavy':
        // Large heavy shot (Rotary Phone / Beeper)
        g.ellipse(0, -3, 3, 4);
        g.fill({ color });
        g.ellipse(0, -4, 1.5, 2);
        g.fill({ color: 0xffffff, alpha: 0.3 });
        break;
      case 'bullet':
      default:
        // Standard elongated bullet
        g.ellipse(0, -3, 2, 3.5);
        g.fill({ color });
        g.ellipse(0, -3, 1, 2);
        g.fill({ color: 0xffffff, alpha: 0.3 });
        break;
    }
  }

  /**
   * Update projectile position.
   */
  /**
   * Update position. Supports boomerang return behavior.
   * @param heroX - Current hero X (needed for boomerang return)
   * @param heroY - Current hero Y
   */
  update(dt: number, heroX = 0, heroY = 0): void {
    if (this._isBoomerang) {
      // Update hero reference for return targeting
      this._heroRefX = heroX;
      this._heroRefY = heroY;

      if (!this.returning && this._distanceTraveled >= this._maxOutDistance) {
        // Start returning — reset hit tracking so it can hit things on the way back
        this.returning = true;
        this.hitEnemies.clear();
      }

      if (this.returning) {
        // Curve toward hero's current position
        const tdx = heroX - this.worldX;
        const tdy = heroY - this.worldY;
        const dist = Math.sqrt(tdx * tdx + tdy * tdy);
        if (dist > 0.3) {
          const speed = Math.sqrt(this.velX * this.velX + this.velY * this.velY);
          this.velX = (tdx / dist) * speed * 1.2; // Slightly faster on return
          this.velY = (tdy / dist) * speed * 1.2;
        }
      }
    }

    const mdx = this.velX * dt;
    const mdy = this.velY * dt;
    this.worldX += mdx;
    this.worldY += mdy;
    this._distanceTraveled += Math.sqrt(mdx * mdx + mdy * mdy);
  }

  /**
   * Record a hit on an enemy. Returns true if projectile should be destroyed.
   */
  recordHit(enemyId: number): boolean {
    this.hitEnemies.add(enemyId);
    if (this.pierceRemaining > 0) {
      this.pierceRemaining--;
      return false; // Keep going
    }
    return true; // Destroy
  }

  /**
   * Update visual position.
   */
  updateVisual(): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);
  }
}
