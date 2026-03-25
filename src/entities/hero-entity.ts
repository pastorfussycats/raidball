/**
 * Hero Entity — player character with movement, collision, combat stats,
 * and rendering. WASD input drives world-space movement, collision with
 * obstacles produces wall-slide, and the sprite is depth-sorted.
 *
 * @see design/gdd/hero-system.md
 */
import { Container, Graphics } from 'pixi.js';
import {
  worldToScreen,
} from '../core/isometric-renderer.js';
import { CharacterSprite, AnimState, angleToFacing } from '../core/sprite-animator.js';
import {
  SpatialHash,
  CollisionLayer,
  ShapeType,
  type ISpatialEntity,
  type CollisionShape,
  generateEntityId,
} from '../core/spatial-hash.js';
import type { IInputState } from '../core/input-system.js';
import type { IAtmosphereProfile } from '../core/atmosphere.js';

/** Hero collision radius in world units */
const HERO_COLLISION_RADIUS = 0.4;

/** Hero base movement speed in world units per second */
const HERO_MOVE_SPEED = 3.5;

/** Shadow offset scale in pixels */
const SHADOW_OFFSET_SCALE = 6;

/** Invincibility duration in seconds after taking damage */
const INVINCIBILITY_DURATION = 0.5;

/** Invincibility flash rate (Hz) */
const INVINCIBILITY_FLASH_RATE = 10;

/**
 * Hero entity — movement, collision, combat stats, depth-sorted rendering.
 */
export class HeroEntity implements ISpatialEntity {
  /** World position */
  worldX: number;
  worldY: number;

  /** Facing direction in radians (0 = right) */
  facingAngle = 0;

  /** Spatial hash properties */
  collisionShape: CollisionShape = {
    type: ShapeType.CIRCLE,
    offsetX: 0,
    offsetY: 0,
    radius: HERO_COLLISION_RADIUS,
  };
  collisionLayer = CollisionLayer.HERO;
  active = true;
  entityId: number;

  /** Movement speed (world units per second) */
  moveSpeed = HERO_MOVE_SPEED;

  // --- Combat stats ---
  maxHP = 120;
  currentHP = 120;
  armor = 1;
  damageMult = 1.0;
  areaMult = 1.0;
  cdr = 0;
  pickupRange = 1.5;
  hpRegen = 0.5;

  // --- Invincibility ---
  invincible = false;
  private _invincibilityTimer = 0;

  /** Whether the hero is alive */
  get alive(): boolean {
    return this.currentHP > 0;
  }

  /** PixiJS display */
  private _container: Container;
  private _charSprite: CharacterSprite;

  constructor(startX: number, startY: number) {
    this.worldX = startX;
    this.worldY = startY;
    this.entityId = generateEntityId();

    this._container = new Container();
    this._container.label = 'hero';

    // Animated character sprite — blue body, light skin head
    this._charSprite = new CharacterSprite({
      bodyColor: 0x3366aa,
      headColor: 0xeebb88,
      bodyWidth: 14,
      bodyHeight: 18,
      headRadius: 8,
    });
    this._container.addChild(this._charSprite.container);
  }

  /** PixiJS display container */
  get displayContainer(): Container {
    return this._container;
  }

  /**
   * Set hero visual appearance (call when hero is selected).
   * Rebuilds the character sprite with new colors and dimensions.
   */
  setAppearance(bodyColor: number, headColor: number, bodyWidth = 14, bodyHeight = 18, headRadius = 8, heroId = 'earl'): void {
    this._container.removeChild(this._charSprite.container);
    this._charSprite = new CharacterSprite({
      bodyColor,
      headColor,
      bodyWidth,
      bodyHeight,
      headRadius,
      style: heroId,
    });
    this._container.addChild(this._charSprite.container);
  }

  /**
   * Update hero position from input and tick combat timers.
   */
  update(input: IInputState, dt: number): void {
    // HP regen
    if (this.currentHP < this.maxHP) {
      this.currentHP = Math.min(this.maxHP, this.currentHP + this.hpRegen * dt);
    }

    // Invincibility timer
    if (this._invincibilityTimer > 0) {
      this._invincibilityTimer -= dt;
      if (this._invincibilityTimer <= 0) {
        this.invincible = false;
        this._charSprite.container.alpha = 1;
      } else {
        // Flash effect
        const flash = Math.sin(this._invincibilityTimer * INVINCIBILITY_FLASH_RATE * Math.PI * 2);
        this._charSprite.container.alpha = flash > 0 ? 1.0 : 0.3;
        this._charSprite.state = AnimState.HIT;
      }
    }

    if (!input.isMoving) {
      if (!this.invincible) {
        this._charSprite.state = AnimState.IDLE;
      }
      this._charSprite.update(dt);
      return;
    }

    const dir = input.moveDirection;

    // Rotate screen-space input into isometric world space.
    // Screen UP (0,-1) should move hero visually upward, which means
    // both worldX and worldY decrease equally in isometric projection.
    //
    // Transform: worldDir = rotate(screenDir, -45°)
    //   worldDirX =  screenDirX + screenDirY
    //   worldDirY = -screenDirX + screenDirY
    const rawX = dir.x + dir.y;
    const rawY = -dir.x + dir.y;

    // Re-normalize so diagonal movement isn't faster
    const mag = Math.sqrt(rawX * rawX + rawY * rawY);
    const worldDirX = mag > 0 ? rawX / mag : 0;
    const worldDirY = mag > 0 ? rawY / mag : 0;

    // Update facing angle (in screen space for weapon aiming)
    this.facingAngle = Math.atan2(dir.y, dir.x);

    // Move in world space
    const velocityX = worldDirX * this.moveSpeed * dt;
    const velocityY = worldDirY * this.moveSpeed * dt;

    this.worldX += velocityX;
    this.worldY += velocityY;

    // Update animated sprite facing + walk state
    this._charSprite.facing = angleToFacing(this.facingAngle);
    this._charSprite.state = AnimState.WALK;
    this._charSprite.update(dt);
  }

  /**
   * Take damage. Returns actual damage dealt.
   */
  takeDamage(amount: number): number {
    if (this.invincible || !this.alive) return 0;

    const effective = Math.max(amount - this.armor, 1);
    this.currentHP -= effective;

    // Start invincibility
    this.invincible = true;
    this._invincibilityTimer = INVINCIBILITY_DURATION;

    return effective;
  }

  /**
   * Resolve solid collisions with obstacles.
   * Pushes hero out of obstacles and enables wall-sliding.
   */
  resolveCollisions(spatialHash: SpatialHash): void {
    const results = spatialHash.query(
      this.worldX,
      this.worldY,
      this.collisionShape,
      CollisionLayer.OBSTACLE,
      this
    );

    for (const result of results) {
      this.worldX += result.penetrationX;
      this.worldY += result.penetrationY;
    }
  }

  /**
   * Clamp hero position to map bounds.
   */
  clampToMap(minX: number, minY: number, maxX: number, maxY: number): void {
    this.worldX = Math.max(minX + HERO_COLLISION_RADIUS, Math.min(this.worldX, maxX - HERO_COLLISION_RADIUS));
    this.worldY = Math.max(minY + HERO_COLLISION_RADIUS, Math.min(this.worldY, maxY - HERO_COLLISION_RADIUS));
  }

  /**
   * Update the visual position from world coordinates.
   */
  updateVisual(_atmosphereProfile?: IAtmosphereProfile): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);
  }

  /**
   * Set shadow appearance from atmosphere profile.
   */
  setShadowStyle(color: number, opacity: number): void {
    this._charSprite.setShadow(color, opacity);
  }
}
