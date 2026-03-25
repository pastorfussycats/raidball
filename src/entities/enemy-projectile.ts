/**
 * Enemy Projectile — fired by ranged enemies toward the hero.
 *
 * Poolable. Travels in a straight line, damages hero on contact,
 * destroyed by obstacles.
 *
 * @see design/gdd/enemy-ai-system.md (RANGED behavior)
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

/** Enemy projectile speed */
const ENEMY_PROJ_SPEED = 4.0;

/** Max travel distance before despawn */
const MAX_TRAVEL = 15;

/**
 * Enemy projectile entity.
 */
export class EnemyProjectile implements IPoolable, ISpatialEntity {
  active = false;

  worldX = 0;
  worldY = 0;
  velX = 0;
  velY = 0;
  damage = 4;

  private _distanceTraveled = 0;

  collisionShape: CollisionShape = {
    type: ShapeType.CIRCLE,
    offsetX: 0,
    offsetY: 0,
    radius: 0.12,
  };
  collisionLayer = CollisionLayer.ENEMY_PROJECTILE;
  entityId: number;

  private _container: Container;
  private _graphic: Graphics;

  constructor() {
    this.entityId = generateEntityId();
    this._container = new Container();
    this._container.label = 'enemy-proj';

    this._graphic = new Graphics();
    this._graphic.circle(0, -3, 2.5);
    this._graphic.fill({ color: 0xff4488 });
    this._container.addChild(this._graphic);
  }

  get displayContainer(): Container {
    return this._container;
  }

  get shouldDespawn(): boolean {
    return this._distanceTraveled >= MAX_TRAVEL;
  }

  onSpawn(): void {
    this._container.visible = true;
    this._distanceTraveled = 0;
  }

  onDespawn(): void {
    this._container.visible = false;
  }

  reset(): void {
    this.worldX = 0;
    this.worldY = 0;
    this.velX = 0;
    this.velY = 0;
    this.damage = 4;
    this._distanceTraveled = 0;
  }

  /**
   * Configure this enemy projectile.
   */
  configure(x: number, y: number, targetX: number, targetY: number, damage: number): void {
    this.worldX = x;
    this.worldY = y;
    this.damage = damage;

    const dx = targetX - x;
    const dy = targetY - y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 0) {
      this.velX = (dx / dist) * ENEMY_PROJ_SPEED;
      this.velY = (dy / dist) * ENEMY_PROJ_SPEED;
    }
  }

  update(dt: number): void {
    const mx = this.velX * dt;
    const my = this.velY * dt;
    this.worldX += mx;
    this.worldY += my;
    this._distanceTraveled += Math.sqrt(mx * mx + my * my);
  }

  updateVisual(): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);
  }
}
