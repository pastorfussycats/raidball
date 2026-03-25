/**
 * Flock Entity — wave of tiny 1-HP creatures that fly across the screen.
 *
 * Behavior:
 * - Spawns as a group (8-20 creatures) from one screen edge
 * - Flies in a loose formation toward/past the hero area
 * - Each creature has 1 HP — one hit from any weapon kills it
 * - Drops DNA on death (great for farming XP)
 * - If they pass through and exit the other side, they're gone
 * - Contact damage to hero (small per creature, but adds up in a swarm)
 *
 * Themed per level:
 * - Suburb: flock of crows
 * - Strip Mall: pack of rats
 * - Office: swarm of flies/mosquitoes
 * - Infinite Feed: burst of notification pings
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

/** Flock creature visual themes */
export type FlockTheme = 'crows' | 'rats' | 'flies' | 'pings';

/** Colors per theme */
const FLOCK_COLORS: Record<FlockTheme, number> = {
  crows: 0x222222,
  rats: 0x887766,
  flies: 0x445544,
  pings: 0x8866cc,
};

/** Sizes per theme — enlarged for visibility */
const FLOCK_SIZES: Record<FlockTheme, number> = {
  crows: 7,
  rats: 6,
  flies: 5,
  pings: 6,
};

/**
 * Single flock creature — poolable, 1 HP, fast-moving.
 */
export class FlockCreature implements IPoolable, ISpatialEntity {
  active = false;

  worldX = 0;
  worldY = 0;
  velX = 0;
  velY = 0;

  /** Always 1 HP */
  hp = 1;

  /** XP value when killed */
  xpValue = 1;

  /** Contact damage (small) */
  contactDamage = 3;

  /** Distance traveled — despawn after crossing the map */
  private _distanceTraveled = 0;
  private _maxDistance = 0;

  collisionShape: CollisionShape = {
    type: ShapeType.CIRCLE,
    offsetX: 0,
    offsetY: 0,
    radius: 0.3,
  };
  collisionLayer = CollisionLayer.ENEMY;
  entityId: number;

  private _container: Container;
  private _graphic: Graphics;
  private _wobbleTimer = 0;

  constructor() {
    this.entityId = generateEntityId();
    this._container = new Container();
    this._container.label = 'flock';

    this._graphic = new Graphics();
    this._graphic.circle(0, -3, 3);
    this._graphic.fill({ color: 0x222222 });
    this._container.addChild(this._graphic);
  }

  get displayContainer(): Container {
    return this._container;
  }

  get shouldDespawn(): boolean {
    return this._distanceTraveled >= this._maxDistance;
  }

  // --- IPoolable ---

  onSpawn(): void {
    this._container.visible = true;
    this._distanceTraveled = 0;
    this.hp = 1;
  }

  onDespawn(): void {
    this._container.visible = false;
  }

  reset(): void {
    this.worldX = 0;
    this.worldY = 0;
    this.velX = 0;
    this.velY = 0;
    this._distanceTraveled = 0;
    this.hp = 1;
    this._wobbleTimer = Math.random() * 10;
  }

  /**
   * Configure a flock creature.
   */
  configure(
    x: number, y: number,
    dirX: number, dirY: number,
    speed: number,
    maxDistance: number,
    theme: FlockTheme
  ): void {
    this.worldX = x;
    this.worldY = y;
    this.velX = dirX * speed;
    this.velY = dirY * speed;
    this._maxDistance = maxDistance;
    this._wobbleTimer = Math.random() * 10;

    // Draw themed creature
    const color = FLOCK_COLORS[theme];
    const size = FLOCK_SIZES[theme];
    this._graphic.clear();

    switch (theme) {
      case 'crows':
        // V-shaped bird
        this._graphic.moveTo(-size, -3);
        this._graphic.lineTo(0, -5);
        this._graphic.lineTo(size, -3);
        this._graphic.stroke({ color, width: 1.5 });
        this._graphic.circle(0, -4, 1.5);
        this._graphic.fill({ color });
        break;
      case 'rats':
        // Small oval body with tail
        this._graphic.ellipse(0, -3, size, size * 0.6);
        this._graphic.fill({ color });
        this._graphic.moveTo(size, -3);
        this._graphic.lineTo(size + 3, -1);
        this._graphic.stroke({ color, width: 0.8 });
        break;
      case 'flies':
        // Tiny dot with wings
        this._graphic.circle(0, -3, size * 0.6);
        this._graphic.fill({ color });
        this._graphic.ellipse(-1.5, -4, 1.5, 0.8);
        this._graphic.fill({ color: 0x88aa88, alpha: 0.4 });
        this._graphic.ellipse(1.5, -4, 1.5, 0.8);
        this._graphic.fill({ color: 0x88aa88, alpha: 0.4 });
        break;
      case 'pings':
        // Glowing notification dot
        this._graphic.circle(0, -3, size);
        this._graphic.fill({ color, alpha: 0.8 });
        this._graphic.circle(0, -3, size + 1);
        this._graphic.stroke({ color, width: 1, alpha: 0.3 });
        break;
    }
  }

  /**
   * Update movement + wobble.
   */
  update(dt: number): void {
    this._wobbleTimer += dt * 5;

    // Add slight wobble perpendicular to movement direction
    const wobbleX = Math.sin(this._wobbleTimer) * 0.3;
    const wobbleY = Math.cos(this._wobbleTimer) * 0.15;

    this.worldX += (this.velX + wobbleX) * dt;
    this.worldY += (this.velY + wobbleY) * dt;
    this._distanceTraveled += Math.sqrt(this.velX * this.velX + this.velY * this.velY) * dt;
  }

  /**
   * Take damage — always dies in 1 hit.
   */
  takeDamage(): boolean {
    this.hp = 0;
    return true; // Always killed
  }

  /** Update visual */
  updateVisual(): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);
  }
}
